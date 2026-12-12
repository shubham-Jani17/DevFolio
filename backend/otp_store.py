import json
import logging
import threading
import time
from typing import Optional

from config import settings

logger = logging.getLogger(__name__)

OTP_TTL_SECONDS = 300  # 5 minutes
MAX_OTP_ATTEMPTS = 5


class TemporaryOtpStore:
    """Temporary expiring OTP store backed by Redis (when REDIS_URL is set)
    with a thread-safe in-memory TTL dictionary fallback."""

    def __init__(self, redis_url: str = "") -> None:
        self._lock = threading.Lock()
        self._memory_otps: dict[str, dict] = {}
        self._memory_verified: dict[str, float] = {}
        self._redis = None

        if redis_url:
            try:
                import redis

                client = redis.from_url(redis_url, decode_responses=True)
                client.ping()
                self._redis = client
                logger.info("OTP store initialized with Redis backend.")
            except Exception as exc:
                logger.warning("Redis unavailable (%s); falling back to in-memory OTP store.", exc)
                self._redis = None

    @staticmethod
    def _otp_key(email: str) -> str:
        return f"devfolio:otp:{email.strip().lower()}"

    @staticmethod
    def _verified_key(email: str) -> str:
        return f"devfolio:otp_verified:{email.strip().lower()}"

    def _cleanup_expired_memory(self, now: float) -> None:
        expired_otps = [k for k, v in self._memory_otps.items() if now >= v["expires_at"]]
        for k in expired_otps:
            del self._memory_otps[k]
        expired_verified = [k for k, exp in self._memory_verified.items() if now >= exp]
        for k in expired_verified:
            del self._memory_verified[k]

    def set_otp(self, email: str, otp_code: str, ttl_seconds: int = OTP_TTL_SECONDS) -> None:
        key = self._otp_key(email)
        v_key = self._verified_key(email)
        now = time.time()
        payload = {
            "otp_code": otp_code,
            "attempts": 0,
            "expires_at": now + ttl_seconds,
        }

        if self._redis is not None:
            self._redis.delete(v_key)
            self._redis.setex(key, ttl_seconds, json.dumps(payload))
            return

        with self._lock:
            self._cleanup_expired_memory(now)
            self._memory_verified.pop(v_key, None)
            self._memory_otps[key] = payload

    def delete_otp(self, email: str) -> None:
        key = self._otp_key(email)
        if self._redis is not None:
            self._redis.delete(key)
            return
        with self._lock:
            self._memory_otps.pop(key, None)

    def verify_otp(self, email: str, otp_code: str) -> tuple[bool, Optional[str]]:
        """Verify OTP code. Deletes OTP immediately on success or max attempts.
        Returns (ok, error_message)."""
        key = self._otp_key(email)
        v_key = self._verified_key(email)
        now = time.time()
        cleaned = otp_code.strip()

        if self._redis is not None:
            raw = self._redis.get(key)
            if not raw:
                return False, "No active OTP request found or OTP has expired. Please resend OTP."
            try:
                record = json.loads(raw)
            except Exception:
                self._redis.delete(key)
                return False, "No active OTP request found. Please resend OTP."

            if now >= float(record.get("expires_at", 0)):
                self._redis.delete(key)
                return False, "OTP has expired. Please click Resend OTP."

            if cleaned == record.get("otp_code"):
                self._redis.delete(key)
                self._redis.setex(v_key, OTP_TTL_SECONDS, "1")
                return True, None

            attempts = int(record.get("attempts", 0)) + 1
            if attempts >= MAX_OTP_ATTEMPTS:
                self._redis.delete(key)
                return False, "Too many invalid OTP attempts. Please request a new OTP."

            remaining_ttl = max(1, int(float(record["expires_at"]) - now))
            record["attempts"] = attempts
            self._redis.setex(key, remaining_ttl, json.dumps(record))
            remaining_tries = MAX_OTP_ATTEMPTS - attempts
            return False, f"Invalid OTP. {remaining_tries} attempts remaining."

        with self._lock:
            self._cleanup_expired_memory(now)
            record = self._memory_otps.get(key)
            if not record:
                return False, "No active OTP request found or OTP has expired. Please resend OTP."

            if now >= record["expires_at"]:
                self._memory_otps.pop(key, None)
                return False, "OTP has expired. Please click Resend OTP."

            if cleaned == record["otp_code"]:
                self._memory_otps.pop(key, None)
                self._memory_verified[v_key] = now + OTP_TTL_SECONDS
                return True, None

            record["attempts"] += 1
            if record["attempts"] >= MAX_OTP_ATTEMPTS:
                self._memory_otps.pop(key, None)
                return False, "Too many invalid OTP attempts. Please request a new OTP."

            remaining_tries = MAX_OTP_ATTEMPTS - record["attempts"]
            return False, f"Invalid OTP. {remaining_tries} attempts remaining."

    def consume_verified_or_otp(self, email: str, otp_code: str = "") -> tuple[bool, Optional[str]]:
        """Allow password update if OTP was recently verified via /verify-otp OR
        if a valid unexpired otp_code is supplied directly. Consumes state on success."""
        v_key = self._verified_key(email)
        now = time.time()

        if self._redis is not None:
            if self._redis.get(v_key):
                self._redis.delete(v_key)
                return True, None
        else:
            with self._lock:
                self._cleanup_expired_memory(now)
                if v_key in self._memory_verified:
                    del self._memory_verified[v_key]
                    return True, None

        if otp_code.strip():
            ok, err = self.verify_otp(email, otp_code)
            if ok:
                # Consume the verified marker immediately as well
                if self._redis is not None:
                    self._redis.delete(v_key)
                else:
                    with self._lock:
                        self._memory_verified.pop(v_key, None)
                return True, None
            return False, err

        return False, "OTP verification is required and must be unexpired to change password."


otp_store = TemporaryOtpStore(redis_url=settings.REDIS_URL)
