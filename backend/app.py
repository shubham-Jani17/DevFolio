import os
import re
import uuid
import time
import base64
import hashlib
import secrets
import logging
from datetime import datetime, timedelta
from typing import Optional

import httpx
from cryptography.fernet import Fernet
from fastapi import FastAPI, Depends, HTTPException, Request, status, Body, Response, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel, EmailStr
from sqlalchemy import func, inspect, text
from sqlalchemy.orm import Session

from config import settings
from database import engine, Base, SessionLocal, get_db
import models
from otp_store import otp_store, OTP_TTL_SECONDS

logger = logging.getLogger(__name__)

MAX_VISITOR_IDS = 50000
OTP_EXPIRY_MINUTES = 5

APP_SERVER_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(APP_SERVER_DIR)
PUBLIC_DIR = os.path.join(BASE_DIR, "frontend", "public")
SERVER_PUBLIC_DIR = os.path.join(APP_SERVER_DIR, "public")

# Derive a 32-byte URL-safe base64 key from SESSION_SECRET
key_bytes = hashlib.sha256(settings.SESSION_SECRET.encode()).digest()
fernet_key = base64.urlsafe_b64encode(key_bytes)
cipher_suite = Fernet(fernet_key)


def encrypt_password(password: str) -> str:
    if not password:
        return ""
    return cipher_suite.encrypt(password.encode("utf-8")).decode("utf-8")


def decrypt_password(encrypted_password: str) -> str:
    if not encrypted_password:
        return ""
    try:
        return cipher_suite.decrypt(encrypted_password.encode("utf-8")).decode("utf-8")
    except Exception:
        # If decryption fails (e.g. legacy plain text), return as is for migration
        return encrypted_password


# --- PYDANTIC SCHEMAS ---
class AdminLogin(BaseModel):
    email: EmailStr
    password: str


class VerifyPasswordRequest(BaseModel):
    currentPassword: str


class SendOtpRequest(BaseModel):
    email: Optional[EmailStr] = None


class VerifyOtpRequest(BaseModel):
    email: Optional[EmailStr] = None
    otp: str


class CredentialsUpdateRequest(BaseModel):
    email: Optional[EmailStr] = None
    newPassword: Optional[str] = None
    otp: Optional[str] = None


class MessageCreate(BaseModel):
    name: str
    email: EmailStr
    subject: str = ""
    message: str


class MessageUpdate(BaseModel):
    read: Optional[bool] = None
    archived: Optional[bool] = None


# --- APP SETUP ---
app = FastAPI(title="DevFolio Portfolio API")

cors_origins_list = [
    origin.strip()
    for origin in settings.CORS_ORIGINS.split(",")
    if origin.strip()
]
for default_origin in [
    "http://localhost:5173",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "https://shubham-jani.vercel.app",
    "https://developer-portfolio-delta-amber.vercel.app",
]:
    if default_origin not in cors_origins_list:
        cors_origins_list.append(default_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins_list,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

login_attempts = {}


def get_client_ip(request: Request) -> str:
    x_forwarded_for = request.headers.get("X-Forwarded-For")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def is_secure_context(request: Request) -> bool:
    proto = request.headers.get("x-forwarded-proto", "")
    is_https = request.url.scheme == "https" or proto.lower() == "https"
    return is_https or settings.ENVIRONMENT.lower() == "production"


def check_admin(request: Request) -> str:
    """Validate the HttpOnly session cookie or Bearer token on every protected route."""
    session = request.cookies.get("admin_session")
    auth_header = request.headers.get("authorization", "")
    bearer_token = (
        auth_header[7:].strip()
        if auth_header.lower().startswith("bearer ")
        else ""
    )

    if (not session or session != settings.SESSION_SECRET) and (
        not bearer_token or bearer_token != settings.SESSION_SECRET
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. Please log in.",
        )
    return "admin"


def generate_id(prefix: str) -> str:
    return f"{prefix}-{str(uuid.uuid4())[:8]}"


def parse_iso_datetime(value: Optional[str]) -> datetime:
    if not value or not isinstance(value, str):
        return datetime.utcnow()
    try:
        cleaned = value.replace("Z", "+00:00")
        dt = datetime.fromisoformat(cleaned)
        return dt.replace(tzinfo=None)
    except Exception:
        return datetime.utcnow()


def send_otp_email(recipient_email: str, otp_code: str) -> None:
    """Send 6-digit OTP via Resend HTTPS API (port 443). Raises 502 on failure."""
    api_key = (settings.RESEND_API_KEY or "").strip()
    if not api_key:
        logger.error("RESEND_API_KEY is not configured; cannot send OTP email to %s", recipient_email)
        raise HTTPException(status_code=502, detail="Failed to send OTP email")

    from_email = (settings.FROM_EMAIL or "").strip() or "onboarding@resend.dev"
    payload = {
        "from": from_email,
        "to": [recipient_email],
        "subject": "DevFolio Admin Security Verification Code",
        "text": (
            f"Your DevFolio administrator verification code is: {otp_code}\n\n"
            f"This code expires in {OTP_EXPIRY_MINUTES} minutes. "
            "If you did not request this code, please ignore this email."
        ),
    }

    try:
        resp = httpx.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=10.0,
        )
        if resp.status_code >= 400:
            logger.error(
                "Resend API error (%s) sending OTP to %s: %s",
                resp.status_code,
                recipient_email,
                resp.text,
            )
            raise HTTPException(status_code=502, detail="Failed to send OTP email")
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Failed to send OTP email via Resend to %s: %s", recipient_email, exc)
        raise HTTPException(status_code=502, detail="Failed to send OTP email")


def decode_base64_file(data_url: str, max_size_mb: int, allowed_types_regex: str):
    match = re.match(allowed_types_regex, data_url, re.IGNORECASE | re.DOTALL)
    if not match:
        raise HTTPException(status_code=400, detail="Invalid file format or base64 data")
    file_type = match.group(1).lower()
    base64_data = match.group(2)

    try:
        file_bytes = base64.b64decode(base64_data)
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to decode base64 data")

    if len(file_bytes) > max_size_mb * 1024 * 1024:
        raise HTTPException(
            status_code=400, detail=f"File exceeds maximum size of {max_size_mb}MB"
        )
    return file_bytes, file_type


def save_file_safely(filename: str, file_bytes: bytes):
    os.makedirs(SERVER_PUBLIC_DIR, exist_ok=True)
    with open(os.path.join(SERVER_PUBLIC_DIR, filename), "wb") as f:
        f.write(file_bytes)
    try:
        os.makedirs(PUBLIC_DIR, exist_ok=True)
        with open(os.path.join(PUBLIC_DIR, filename), "wb") as f:
            f.write(file_bytes)
    except Exception:
        pass


# --- SERIALIZERS ---
def serialize_hero(record: models.HeroContent) -> dict:
    return {
        "name": record.name or "Shubham Jani",
        "titleLine1": record.title_line_1 or "software designer",
        "titleLine2": record.title_line_2 or "& developer.",
        "subtitle": record.subtitle or "",
        "ctaLabel": record.cta_label or "See My Works →",
        "ctaHref": record.cta_href or "#projects",
        "resumeLabel": record.resume_label or "",
        "resumeUrl": record.resume_url or "",
        "portraitSrc": record.portrait_src or "",
        "portraitAlt": record.portrait_alt or "",
        "socialLinks": record.social_links if isinstance(record.social_links, list) else [],
    }


def serialize_about(record: models.AboutContent) -> dict:
    return {
        "heading": record.heading or "About",
        "educationHeading": record.education_heading or "Academic Progression",
        "portraitSrc": record.portrait_src or "",
        "portraitAlt": record.portrait_alt or "",
        "bioParagraphs": record.bio_paragraphs if isinstance(record.bio_paragraphs, list) else [],
    }


def serialize_education(record: models.EducationRecord) -> dict:
    return {
        "id": record.id,
        "qualification": record.qualification or "",
        "institution": record.institution or "",
        "startDate": record.start_date or "",
        "endDate": record.end_date or "",
        "isCurrent": bool(record.is_current),
        "duration": record.duration or "",
        "visible": True if record.visible is None else bool(record.visible),
        "createdAt": record.created_at.isoformat() if record.created_at else None,
    }


def serialize_career(record: models.CareerRecord) -> dict:
    return {
        "id": record.id,
        "jobTitle": record.job_title or "",
        "companyName": record.company_name or "",
        "workMode": record.work_mode or "",
        "startDate": record.start_date or "",
        "endDate": record.end_date or "",
        "isPresent": bool(record.is_present),
        "duration": record.duration or "",
        "description": record.description or "",
        "techStack": record.tech_stack if isinstance(record.tech_stack, list) else [],
        "contributions": record.contributions if isinstance(record.contributions, list) else [],
        "visible": True if record.visible is None else bool(record.visible),
        "createdAt": record.created_at.isoformat() if record.created_at else None,
    }


def serialize_skills(records: list[models.Skill]) -> dict:
    result = {
        "tech": {"frontend": [], "backend": [], "tools": []},
        "automations": [],
    }
    for s in records:
        item = {
            "id": s.id,
            "name": s.name or "",
            "category": s.category or "frontend",
            "logoKey": s.logo_key or "",
            "logoSrc": s.logo_src or "",
            "visible": True if s.visible is None else bool(s.visible),
        }
        if s.category == "automations":
            result["automations"].append(item)
        elif s.category in result["tech"]:
            result["tech"][s.category].append(item)
        else:
            result["tech"]["tools"].append(item)
    return result


def serialize_project(record: models.Project) -> dict:
    return {
        "id": record.id,
        "title": record.title or "",
        "subtitle": record.subtitle or "",
        "category": record.category or "",
        "mainTech": record.main_tech or "",
        "description": record.description or "",
        "coverImage": record.cover_image or "",
        "coverAlt": record.cover_alt or "",
        "techStack": record.tech_stack if isinstance(record.tech_stack, list) else [],
        "features": record.features if isinstance(record.features, list) else [],
        "githubUrl": record.github_url or "",
        "liveUrl": record.live_url or "",
        "links": record.links if isinstance(record.links, list) else [],
        "visible": True if record.visible is None else bool(record.visible),
        "createdAt": record.created_at.isoformat() if record.created_at else None,
    }


def serialize_contact_settings(record: models.ContactSettings) -> dict:
    return {
        "eyebrow": record.eyebrow or "Get in Touch",
        "heading": record.heading or "Say hey.",
        "copyParagraphs": record.copy_paragraphs if isinstance(record.copy_paragraphs, list) else [],
        "email": record.email or "",
        "availability": record.availability or "",
        "location": record.location or "",
    }


def serialize_message(record: models.Message) -> dict:
    return {
        "id": record.id,
        "name": record.name or "",
        "email": record.email or "",
        "subject": record.subject or "",
        "message": record.message or "",
        "read": bool(record.read),
        "archived": bool(record.archived),
        "submittedAt": record.submitted_at.isoformat() if record.submitted_at else None,
    }


def serialize_portfolio_settings(record: models.PortfolioSettings) -> dict:
    return {
        "general": record.general if isinstance(record.general, dict) else {},
        "appearance": record.appearance if isinstance(record.appearance, dict) else {},
        "adminAppearance": record.admin_appearance if isinstance(record.admin_appearance, dict) else {},
        "layout": record.layout if isinstance(record.layout, dict) else {},
        "animations": record.animations if isinstance(record.animations, dict) else {},
        "seo": record.seo if isinstance(record.seo, dict) else {},
    }


# --- DEFAULT PORTFOLIO CONTENT ---
DEFAULT_HERO = {
    "name": "Shubham Jani",
    "title_line_1": "software designer",
    "title_line_2": "& developer.",
    "subtitle": (
        "Hi I'm Shubham Jani - A Software Designer & Developer turning real-world "
        "problems from concept to code into future-ready solutions."
    ),
    "cta_label": "See My Works →",
    "cta_href": "#projects",
    "resume_label": "",
    "resume_url": "",
    "portrait_src": "",
    "portrait_alt": "Developer working at a minimalist desk with laptop and pegboard",
    "social_links": [
        {
            "id": "linkedin",
            "label": "LinkedIn",
            "platform": "linkedin",
            "url": "https://www.linkedin.com",
            "visible": True,
        },
        {
            "id": "mail",
            "label": "Mail",
            "platform": "mail",
            "url": "#contact",
            "visible": True,
        },
        {
            "id": "github",
            "label": "GitHub",
            "platform": "github",
            "url": "https://github.com",
            "visible": True,
        },
    ],
}

DEFAULT_ABOUT = {
    "heading": "About",
    "education_heading": "Academic Progression",
    "portrait_src": "",
    "portrait_alt": "Shubham Jani working at a minimalist desk",
    "bio_paragraphs": [],
}

DEFAULT_CONTACT_SETTINGS = {
    "eyebrow": "Get in Touch",
    "heading": "Say hey.",
    "copy_paragraphs": [
        "Not sure where to start?",
        "Tell me about the product you're building, the challenge you're looking to solve, and your ideal timeline.",
        "I read every message personally and respond with clear, thoughtful next steps—thanks in advance for making it a good one.",
    ],
    "email": "",
    "availability": "",
    "location": "",
}

DEFAULT_PORTFOLIO_SETTINGS = {
    "general": {
        "siteTitle": "shubham-portfolio",
        "ownerName": "Shubham Jani",
        "footerText": "Shubham Jani",
    },
    "appearance": {
        "bg": "#f4f4f5",
        "surface": "#ffffff",
        "border": "#e4e4e7",
        "ink": "#1a1917",
        "accent": "#262e23",
        "fontFamily": "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    },
    "admin_appearance": {
        "compactMode": False,
        "accent": "#262e23",
    },
    "layout": {
        "sections": [
            {"id": "hero", "label": "Hero", "visible": True},
            {"id": "about", "label": "About & Academic", "visible": True},
            {"id": "career", "label": "Career", "visible": True},
            {"id": "projects", "label": "Projects", "visible": True},
            {"id": "skills", "label": "Skills & Workflows", "visible": True},
            {"id": "contact", "label": "Contact", "visible": True},
        ],
    },
    "animations": {
        "reducedMotion": "user",
    },
    "seo": {
        "metaTitle": "shubham-portfolio",
        "metaDescription": "",
        "faviconUrl": "",
    },
}


# --- SINGLETON HELPERS ---
def get_or_create_hero(db: Session) -> models.HeroContent:
    record = db.query(models.HeroContent).filter(models.HeroContent.id == 1).first()
    if not record:
        record = models.HeroContent(id=1, **DEFAULT_HERO)
        db.add(record)
        db.commit()
        db.refresh(record)
    return record


def get_or_create_about(db: Session) -> models.AboutContent:
    record = db.query(models.AboutContent).filter(models.AboutContent.id == 1).first()
    if not record:
        record = models.AboutContent(id=1, **DEFAULT_ABOUT)
        db.add(record)
        db.commit()
        db.refresh(record)
    return record


def get_or_create_contact_settings(db: Session) -> models.ContactSettings:
    record = db.query(models.ContactSettings).filter(models.ContactSettings.id == 1).first()
    if not record:
        record = models.ContactSettings(id=1, **DEFAULT_CONTACT_SETTINGS)
        db.add(record)
        db.commit()
        db.refresh(record)
    return record


def get_or_create_portfolio_settings(db: Session) -> models.PortfolioSettings:
    record = db.query(models.PortfolioSettings).filter(models.PortfolioSettings.id == 1).first()
    if not record:
        record = models.PortfolioSettings(id=1, **DEFAULT_PORTFOLIO_SETTINGS)
        db.add(record)
        db.commit()
        db.refresh(record)
    return record


# --- STARTUP EVENT ---
@app.on_event("startup")
def startup_event():
    os.makedirs("public", exist_ok=True)
    os.makedirs(SERVER_PUBLIC_DIR, exist_ok=True)

    if settings.ENVIRONMENT.lower() == "production":
        if (
            settings.SESSION_SECRET == "portfolio-admin-session-secret-2024"
            or len(settings.SESSION_SECRET) < 32
        ):
            raise RuntimeError(
                "SESSION_SECRET must be a unique, 32+ character production secret"
            )
        if not settings.ADMIN_EMAIL or not settings.ADMIN_PASSWORD:
            raise RuntimeError(
                "ADMIN_EMAIL and ADMIN_PASSWORD must be configured in production"
            )

    try:
        inspector = inspect(engine)
        if inspector.has_table("admin"):
            columns = [c["name"] for c in inspector.get_columns("admin")]
            if "email" not in columns:
                with engine.connect() as conn:
                    conn.execute(
                        text("ALTER TABLE admin ADD COLUMN email VARCHAR(100) UNIQUE DEFAULT NULL")
                    )
                    conn.commit()
    except Exception as inspect_err:
        print(f"Schema inspection notice: {inspect_err}")

    try:
        Base.metadata.create_all(bind=engine)
        print(">>> Database tables verified/created successfully.")
    except Exception as e:
        print(f"Error creating database tables on startup: {e}")

    db = None
    try:
        db = SessionLocal()
        if settings.ADMIN_EMAIL and settings.ADMIN_PASSWORD:
            admin = db.query(models.Admin).filter(models.Admin.username == "admin").first()
            if not admin:
                db_admin = models.Admin(
                    username="admin",
                    email=settings.ADMIN_EMAIL.strip(),
                    password=encrypt_password(settings.ADMIN_PASSWORD),
                )
                db.add(db_admin)
                db.commit()
                print(">>> Default admin account setup successfully with encrypted password.")
            else:
                if not admin.email:
                    admin.email = settings.ADMIN_EMAIL.strip()
                    db.commit()
                print(">>> Admin account verified in database.")

        # Seed singleton portfolio content tables if empty
        hero = db.query(models.HeroContent).first()
        if not hero:
            db.add(models.HeroContent(id=1, **DEFAULT_HERO))
        elif not hero.subtitle and not hero.social_links:
            for k, v in DEFAULT_HERO.items():
                setattr(hero, k, v)

        about = db.query(models.AboutContent).first()
        if not about:
            db.add(models.AboutContent(id=1, **DEFAULT_ABOUT))
        elif not about.portrait_alt and not about.bio_paragraphs:
            for k, v in DEFAULT_ABOUT.items():
                setattr(about, k, v)

        contact_cfg = db.query(models.ContactSettings).first()
        if not contact_cfg:
            db.add(models.ContactSettings(id=1, **DEFAULT_CONTACT_SETTINGS))
        elif not contact_cfg.copy_paragraphs and not contact_cfg.email and not contact_cfg.availability and not contact_cfg.location:
            for k, v in DEFAULT_CONTACT_SETTINGS.items():
                setattr(contact_cfg, k, v)

        portfolio_cfg = db.query(models.PortfolioSettings).first()
        if not portfolio_cfg:
            db.add(models.PortfolioSettings(id=1, **DEFAULT_PORTFOLIO_SETTINGS))
        elif not portfolio_cfg.general and not portfolio_cfg.appearance and not portfolio_cfg.layout:
            for k, v in DEFAULT_PORTFOLIO_SETTINGS.items():
                setattr(portfolio_cfg, k, v)

        db.commit()
    except Exception as e:
        print(f"Error during startup seeding: {e}")
    finally:
        if db:
            db.close()


# --- HEALTH & ROOT ---
@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"ok": True, "database": "connected"}


@app.get("/")
def home():
    return {"message": "DevFolio Portfolio API is running!"}


# --- AUTH & ACCOUNT SECURITY ---
def _perform_admin_login(request: Request, admin_login: AdminLogin, db: Session):
    device_id = request.headers.get("x-device-id") or get_client_ip(request)
    now = datetime.utcnow()

    # Check if this device is currently locked out
    if device_id in login_attempts:
        record = login_attempts[device_id]
        if record["blocked_until"] and now < record["blocked_until"]:
            remaining_time = record["blocked_until"] - now
            remaining_minutes = int(remaining_time.total_seconds() / 60)
            remaining_seconds = int(remaining_time.total_seconds() % 60)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many failed login attempts. Locked out. Try again in {remaining_minutes}m {remaining_seconds}s.",
            )

    input_email = admin_login.email.strip().lower()
    admin = db.query(models.Admin).filter(func.lower(models.Admin.email) == input_email).first()

    # Direct environment variable verification fallback (only when no DB admin password overrides it)
    is_env_match = (
        not admin
        and bool(settings.ADMIN_EMAIL)
        and bool(settings.ADMIN_PASSWORD)
        and input_email == settings.ADMIN_EMAIL.strip().lower()
        and admin_login.password == settings.ADMIN_PASSWORD
    )

    if is_env_match:
        admin = models.Admin(
            username="admin",
            email=settings.ADMIN_EMAIL.strip(),
            password=encrypt_password(settings.ADMIN_PASSWORD),
        )
        db.add(admin)
        db.commit()
    elif not admin or admin_login.password != decrypt_password(admin.password):
        if device_id not in login_attempts:
            login_attempts[device_id] = {"attempts": 0, "blocked_until": None}

        login_attempts[device_id]["attempts"] += 1
        attempts_left = 5 - login_attempts[device_id]["attempts"]

        if login_attempts[device_id]["attempts"] >= 5:
            login_attempts[device_id]["blocked_until"] = now + timedelta(hours=2)
            login_attempts[device_id]["attempts"] = 0
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed login attempts. Locked out for 2 hours.",
            )
        else:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid email or password. {attempts_left} attempts remaining.",
            )

    # Reset tracking upon successful login
    if device_id in login_attempts:
        login_attempts[device_id] = {"attempts": 0, "blocked_until": None}

    secure_cookie = is_secure_context(request)
    response = JSONResponse({"ok": True, "email": admin.email, "token": settings.SESSION_SECRET})
    response.set_cookie(
        key="admin_session",
        value=settings.SESSION_SECRET,
        httponly=True,
        samesite="none" if secure_cookie else "lax",
        secure=secure_cookie,
        max_age=60 * 60 * 8,
        path="/",
    )
    return response


@app.post("/api/admin/login")
@app.post("/api/admin/auth/login")
@app.post("/api/auth/login")
def login(request: Request, admin_login: AdminLogin, db: Session = Depends(get_db)):
    return _perform_admin_login(request, admin_login, db)


@app.post("/api/admin/logout")
@app.post("/api/admin/auth/logout")
@app.post("/api/auth/logout")
def logout(request: Request, response: Response):
    secure_cookie = is_secure_context(request)
    response.delete_cookie(
        key="admin_session",
        path="/",
        samesite="none" if secure_cookie else "lax",
        secure=secure_cookie,
    )
    return {"ok": True}


@app.get("/api/admin/me")
@app.get("/api/auth/me")
def me(request: Request, db: Session = Depends(get_db)):
    check_admin(request)
    admin = db.query(models.Admin).filter(models.Admin.username == "admin").first()
    email = admin.email if admin and admin.email else ""
    return {"ok": True, "email": email}


@app.post("/api/admin/verify-password")
def verify_password(
    request: Request,
    payload: VerifyPasswordRequest,
    db: Session = Depends(get_db),
):
    check_admin(request)
    admin_record = db.query(models.Admin).filter(models.Admin.username == "admin").first()
    if not admin_record:
        raise HTTPException(status_code=400, detail="Admin account not found.")

    if payload.currentPassword != decrypt_password(admin_record.password):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    return {"ok": True}


def _resolve_admin_email(db: Session, requested_email: Optional[str]) -> tuple[models.Admin, str]:
    admin_record = db.query(models.Admin).filter(models.Admin.username == "admin").first()
    if not admin_record:
        raise HTTPException(status_code=400, detail="Admin account not found.")

    registered_email = (admin_record.email or settings.ADMIN_EMAIL or "").strip().lower()
    target_email = (requested_email or registered_email).strip().lower()

    if not target_email:
        raise HTTPException(status_code=400, detail="No registered admin email is configured.")

    if registered_email and target_email != registered_email:
        raise HTTPException(status_code=400, detail="Email does not match registered admin email.")

    return admin_record, target_email


@app.post("/api/admin/send-otp")
@app.post("/api/admin/auth/forgot-password")
def send_otp(
    payload: Optional[SendOtpRequest] = Body(default=None),
    db: Session = Depends(get_db),
):
    requested_email = payload.email if payload else None
    _, target_email = _resolve_admin_email(db, requested_email)

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    send_otp_email(target_email, otp_code)
    otp_store.set_otp(target_email, otp_code, ttl_seconds=OTP_TTL_SECONDS)

    return {
        "ok": True,
        "email": target_email,
        "emailed": True,
        "expiresInMinutes": OTP_EXPIRY_MINUTES,
    }


@app.post("/api/admin/verify-otp")
@app.post("/api/admin/auth/verify-otp")
def verify_otp(payload: VerifyOtpRequest, db: Session = Depends(get_db)):
    cleaned_otp = payload.otp.strip()
    if not cleaned_otp:
        raise HTTPException(status_code=400, detail="Enter the 6-digit OTP sent to your email.")

    _, target_email = _resolve_admin_email(db, payload.email)
    ok, error_detail = otp_store.verify_otp(target_email, cleaned_otp)
    if not ok:
        raise HTTPException(status_code=400, detail=error_detail)
    return {"ok": True}


@app.put("/api/admin/credentials")
def update_credentials(
    request: Request,
    payload: CredentialsUpdateRequest,
    db: Session = Depends(get_db),
):
    check_admin(request)
    admin_record = db.query(models.Admin).filter(models.Admin.username == "admin").first()
    if not admin_record:
        raise HTTPException(status_code=400, detail="Admin account not found.")

    current_email = (admin_record.email or settings.ADMIN_EMAIL or "").strip().lower()
    next_email = payload.email.strip() if payload.email else (admin_record.email or "")
    new_pwd = payload.newPassword or ""

    if new_pwd:
        if len(new_pwd) < 8:
            raise HTTPException(
                status_code=400,
                detail="Password must be at least 8 characters.",
            )

        otp_email = current_email or next_email.lower()
        ok, error_detail = otp_store.consume_verified_or_otp(otp_email, payload.otp or "")
        if not ok:
            raise HTTPException(status_code=400, detail=error_detail)

        admin_record.password = encrypt_password(new_pwd)

    if payload.email:
        admin_record.email = next_email

    db.commit()
    return {"ok": True, "email": admin_record.email}


@app.post("/api/admin/auth/reset-password")
def reset_password_with_otp(
    payload: CredentialsUpdateRequest,
    db: Session = Depends(get_db),
):
    """OTP-authenticated password reset endpoint matching apiClient.js."""
    if not payload.newPassword or len(payload.newPassword) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")
    if not payload.otp or not payload.otp.strip():
        raise HTTPException(status_code=400, detail="OTP is required.")

    admin_record, target_email = _resolve_admin_email(db, payload.email)
    ok, error_detail = otp_store.consume_verified_or_otp(target_email, payload.otp.strip())
    if not ok:
        raise HTTPException(status_code=400, detail=error_detail)

    admin_record.password = encrypt_password(payload.newPassword)
    db.commit()
    return {"ok": True, "email": admin_record.email}


# --- PORTFOLIO RESOURCE ROUTES ---
@app.get("/api/portfolio")
def get_full_portfolio(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"

    hero = serialize_hero(get_or_create_hero(db))
    about = serialize_about(get_or_create_about(db))
    education = [
        serialize_education(e)
        for e in db.query(models.EducationRecord)
        .order_by(models.EducationRecord.start_date.asc(), models.EducationRecord.created_at.asc())
        .all()
    ]
    career = [
        serialize_career(c)
        for c in db.query(models.CareerRecord)
        .order_by(models.CareerRecord.start_date.desc(), models.CareerRecord.created_at.desc())
        .all()
    ]
    skills = serialize_skills(
        db.query(models.Skill).order_by(models.Skill.display_order.asc()).all()
    )
    projects = [
        serialize_project(p)
        for p in db.query(models.Project)
        .order_by(models.Project.display_order.asc(), models.Project.created_at.desc())
        .all()
    ]
    contact_settings = serialize_contact_settings(get_or_create_contact_settings(db))
    portfolio_settings = serialize_portfolio_settings(get_or_create_portfolio_settings(db))

    return {
        "hero": hero,
        "about": about,
        "education": education,
        "career": career,
        "skills": skills,
        "projects": projects,
        "contactSettings": contact_settings,
        "settings": portfolio_settings,
    }


@app.get("/api/portfolio/{resource_key}")
def get_portfolio_resource(
    resource_key: str,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    key = resource_key.strip().lower()

    if key == "hero":
        return serialize_hero(get_or_create_hero(db))
    if key == "about":
        return serialize_about(get_or_create_about(db))
    if key == "education":
        rows = (
            db.query(models.EducationRecord)
            .order_by(models.EducationRecord.start_date.asc(), models.EducationRecord.created_at.asc())
            .all()
        )
        return [serialize_education(r) for r in rows]
    if key == "career":
        rows = (
            db.query(models.CareerRecord)
            .order_by(models.CareerRecord.start_date.desc(), models.CareerRecord.created_at.desc())
            .all()
        )
        return [serialize_career(r) for r in rows]
    if key == "skills":
        rows = db.query(models.Skill).order_by(models.Skill.display_order.asc()).all()
        return serialize_skills(rows)
    if key == "projects":
        rows = (
            db.query(models.Project)
            .order_by(models.Project.display_order.asc(), models.Project.created_at.desc())
            .all()
        )
        return [serialize_project(r) for r in rows]
    if key in ("contact-settings", "contactsettings"):
        return serialize_contact_settings(get_or_create_contact_settings(db))
    if key in ("contact-messages", "contactmessages"):
        check_admin(request)
        rows = db.query(models.Message).order_by(models.Message.submitted_at.desc()).all()
        return [serialize_message(r) for r in rows]
    if key in ("settings", "portfoliosettings"):
        return serialize_portfolio_settings(get_or_create_portfolio_settings(db))

    raise HTTPException(status_code=404, detail=f"Unknown portfolio resource: {resource_key}")


@app.put("/api/portfolio/{resource_key}")
async def save_portfolio_resource(
    resource_key: str,
    request: Request,
    db: Session = Depends(get_db),
):
    check_admin(request)
    payload = await request.json()
    key = resource_key.strip().lower()

    if key == "hero":
        if not isinstance(payload, dict):
            raise HTTPException(status_code=400, detail="hero payload must be an object")
        record = get_or_create_hero(db)
        record.name = str(payload.get("name") or "Shubham Jani")
        record.title_line_1 = str(payload.get("titleLine1") or "software designer")
        record.title_line_2 = str(payload.get("titleLine2") or "& developer.")
        record.subtitle = str(payload.get("subtitle") or "")
        record.cta_label = str(payload.get("ctaLabel") or "See My Works →")
        record.cta_href = str(payload.get("ctaHref") or "#projects")
        record.resume_label = str(payload.get("resumeLabel") or "")
        record.resume_url = str(payload.get("resumeUrl") or "")
        record.portrait_src = str(payload.get("portraitSrc") or "")
        record.portrait_alt = str(payload.get("portraitAlt") or "")
        record.social_links = payload.get("socialLinks") if isinstance(payload.get("socialLinks"), list) else []
        db.commit()
        db.refresh(record)
        return serialize_hero(record)

    if key == "about":
        if not isinstance(payload, dict):
            raise HTTPException(status_code=400, detail="about payload must be an object")
        record = get_or_create_about(db)
        record.heading = str(payload.get("heading") or "About")
        record.education_heading = str(payload.get("educationHeading") or "Academic Progression")
        record.portrait_src = str(payload.get("portraitSrc") or "")
        record.portrait_alt = str(payload.get("portraitAlt") or "")
        record.bio_paragraphs = (
            payload.get("bioParagraphs") if isinstance(payload.get("bioParagraphs"), list) else []
        )
        db.commit()
        db.refresh(record)
        return serialize_about(record)

    if key == "education":
        if not isinstance(payload, list):
            raise HTTPException(status_code=400, detail="education payload must be an array")
        db.query(models.EducationRecord).delete()
        for item in payload:
            if not isinstance(item, dict):
                continue
            db.add(
                models.EducationRecord(
                    id=str(item.get("id") or generate_id("edu")),
                    qualification=str(item.get("qualification") or ""),
                    institution=str(item.get("institution") or ""),
                    start_date=str(item.get("startDate") or ""),
                    end_date=str(item.get("endDate") or ""),
                    is_current=bool(item.get("isCurrent", False)),
                    duration=str(item.get("duration") or ""),
                    visible=True if item.get("visible") is None else bool(item.get("visible")),
                    created_at=parse_iso_datetime(item.get("createdAt")),
                )
            )
        db.commit()
        rows = (
            db.query(models.EducationRecord)
            .order_by(models.EducationRecord.start_date.asc(), models.EducationRecord.created_at.asc())
            .all()
        )
        return [serialize_education(r) for r in rows]

    if key == "career":
        if not isinstance(payload, list):
            raise HTTPException(status_code=400, detail="career payload must be an array")
        db.query(models.CareerRecord).delete()
        for item in payload:
            if not isinstance(item, dict):
                continue
            db.add(
                models.CareerRecord(
                    id=str(item.get("id") or generate_id("career")),
                    job_title=str(item.get("jobTitle") or ""),
                    company_name=str(item.get("companyName") or ""),
                    work_mode=str(item.get("workMode") or ""),
                    start_date=str(item.get("startDate") or ""),
                    end_date=str(item.get("endDate") or ""),
                    is_present=bool(item.get("isPresent", False)),
                    duration=str(item.get("duration") or ""),
                    description=str(item.get("description") or ""),
                    tech_stack=item.get("techStack") if isinstance(item.get("techStack"), list) else [],
                    contributions=(
                        item.get("contributions") if isinstance(item.get("contributions"), list) else []
                    ),
                    visible=True if item.get("visible") is None else bool(item.get("visible")),
                    created_at=parse_iso_datetime(item.get("createdAt")),
                )
            )
        db.commit()
        rows = (
            db.query(models.CareerRecord)
            .order_by(models.CareerRecord.start_date.desc(), models.CareerRecord.created_at.desc())
            .all()
        )
        return [serialize_career(r) for r in rows]

    if key == "skills":
        if not isinstance(payload, dict):
            raise HTTPException(status_code=400, detail="skills payload must be an object")
        db.query(models.Skill).delete()
        tech = payload.get("tech") if isinstance(payload.get("tech"), dict) else {}
        order_idx = 0
        for cat in ("frontend", "backend", "tools"):
            items = tech.get(cat) if isinstance(tech.get(cat), list) else []
            for item in items:
                if not isinstance(item, dict):
                    continue
                db.add(
                    models.Skill(
                        id=str(item.get("id") or generate_id("skill")),
                        category=cat,
                        name=str(item.get("name") or ""),
                        logo_key=str(item.get("logoKey") or ""),
                        logo_src=str(item.get("logoSrc") or ""),
                        visible=True if item.get("visible") is None else bool(item.get("visible")),
                        display_order=order_idx,
                    )
                )
                order_idx += 1
        automations = payload.get("automations") if isinstance(payload.get("automations"), list) else []
        for item in automations:
            if not isinstance(item, dict):
                continue
            db.add(
                models.Skill(
                    id=str(item.get("id") or generate_id("skill")),
                    category="automations",
                    name=str(item.get("name") or ""),
                    logo_key=str(item.get("logoKey") or ""),
                    logo_src=str(item.get("logoSrc") or ""),
                    visible=True if item.get("visible") is None else bool(item.get("visible")),
                    display_order=order_idx,
                )
            )
            order_idx += 1
        db.commit()
        rows = db.query(models.Skill).order_by(models.Skill.display_order.asc()).all()
        return serialize_skills(rows)

    if key == "projects":
        if not isinstance(payload, list):
            raise HTTPException(status_code=400, detail="projects payload must be an array")
        db.query(models.Project).delete()
        for idx, item in enumerate(payload):
            if not isinstance(item, dict):
                continue
            db.add(
                models.Project(
                    id=str(item.get("id") or generate_id("proj")),
                    title=str(item.get("title") or "Untitled Project"),
                    subtitle=str(item.get("subtitle") or ""),
                    category=str(item.get("category") or ""),
                    main_tech=str(item.get("mainTech") or ""),
                    description=str(item.get("description") or ""),
                    cover_image=str(item.get("coverImage") or ""),
                    cover_alt=str(item.get("coverAlt") or ""),
                    tech_stack=item.get("techStack") if isinstance(item.get("techStack"), list) else [],
                    features=item.get("features") if isinstance(item.get("features"), list) else [],
                    github_url=str(item.get("githubUrl") or ""),
                    live_url=str(item.get("liveUrl") or ""),
                    links=item.get("links") if isinstance(item.get("links"), list) else [],
                    visible=True if item.get("visible") is None else bool(item.get("visible")),
                    display_order=idx,
                    created_at=parse_iso_datetime(item.get("createdAt")),
                )
            )
        db.commit()
        rows = (
            db.query(models.Project)
            .order_by(models.Project.display_order.asc(), models.Project.created_at.desc())
            .all()
        )
        return [serialize_project(r) for r in rows]

    if key in ("contact-settings", "contactsettings"):
        if not isinstance(payload, dict):
            raise HTTPException(status_code=400, detail="contactSettings payload must be an object")
        record = get_or_create_contact_settings(db)
        record.eyebrow = str(payload.get("eyebrow") or "Get in Touch")
        record.heading = str(payload.get("heading") or "Say hey.")
        record.copy_paragraphs = (
            payload.get("copyParagraphs") if isinstance(payload.get("copyParagraphs"), list) else []
        )
        record.email = str(payload.get("email") or "")
        record.availability = str(payload.get("availability") or "")
        record.location = str(payload.get("location") or "")
        db.commit()
        db.refresh(record)
        return serialize_contact_settings(record)

    if key in ("contact-messages", "contactmessages"):
        if not isinstance(payload, list):
            raise HTTPException(status_code=400, detail="contactMessages payload must be an array")
        db.query(models.Message).delete()
        for item in payload:
            if not isinstance(item, dict):
                continue
            db.add(
                models.Message(
                    id=str(item.get("id") or generate_id("msg")),
                    name=str(item.get("name") or ""),
                    email=str(item.get("email") or ""),
                    subject=str(item.get("subject") or ""),
                    message=str(item.get("message") or ""),
                    read=bool(item.get("read", False)),
                    archived=bool(item.get("archived", False)),
                    submitted_at=parse_iso_datetime(item.get("submittedAt")),
                )
            )
        db.commit()
        rows = db.query(models.Message).order_by(models.Message.submitted_at.desc()).all()
        return [serialize_message(r) for r in rows]

    if key in ("settings", "portfoliosettings"):
        if not isinstance(payload, dict):
            raise HTTPException(status_code=400, detail="settings payload must be an object")
        record = get_or_create_portfolio_settings(db)
        record.general = payload.get("general") if isinstance(payload.get("general"), dict) else {}
        record.appearance = payload.get("appearance") if isinstance(payload.get("appearance"), dict) else {}
        record.admin_appearance = (
            payload.get("adminAppearance") if isinstance(payload.get("adminAppearance"), dict) else {}
        )
        record.layout = payload.get("layout") if isinstance(payload.get("layout"), dict) else {}
        record.animations = payload.get("animations") if isinstance(payload.get("animations"), dict) else {}
        record.seo = payload.get("seo") if isinstance(payload.get("seo"), dict) else {}
        db.commit()
        db.refresh(record)
        return serialize_portfolio_settings(record)

    raise HTTPException(status_code=404, detail=f"Unknown portfolio resource: {resource_key}")


# --- DEDICATED SECTION ROUTES ---
@app.get("/api/profile")
def get_profile(request: Request, response: Response, db: Session = Depends(get_db)):
    return get_portfolio_resource("hero", request, response, db)


@app.put("/api/profile")
async def update_profile(request: Request, db: Session = Depends(get_db)):
    return await save_portfolio_resource("hero", request, db)


@app.get("/api/about")
def get_about(request: Request, response: Response, db: Session = Depends(get_db)):
    return get_portfolio_resource("about", request, response, db)


@app.put("/api/about")
async def update_about(request: Request, db: Session = Depends(get_db)):
    return await save_portfolio_resource("about", request, db)


@app.get("/api/education")
def get_education(request: Request, response: Response, db: Session = Depends(get_db)):
    return get_portfolio_resource("education", request, response, db)


@app.put("/api/education")
async def update_education(request: Request, db: Session = Depends(get_db)):
    return await save_portfolio_resource("education", request, db)


@app.get("/api/skills-workflow")
def get_skills_workflow(request: Request, response: Response, db: Session = Depends(get_db)):
    return get_portfolio_resource("skills", request, response, db)


@app.put("/api/skills-workflow")
async def update_skills_workflow(request: Request, db: Session = Depends(get_db)):
    return await save_portfolio_resource("skills", request, db)


@app.get("/api/career")
def get_career(
    request: Request,
    response: Response,
    unified: bool = False,
    db: Session = Depends(get_db),
):
    career_data = get_portfolio_resource("career", request, response, db)
    if unified:
        education_data = get_portfolio_resource("education", request, response, db)
        return {"career": career_data, "education": education_data}
    return career_data


@app.put("/api/career")
async def update_career(request: Request, db: Session = Depends(get_db)):
    return await save_portfolio_resource("career", request, db)


@app.get("/api/projects")
def get_projects(request: Request, response: Response, db: Session = Depends(get_db)):
    return get_portfolio_resource("projects", request, response, db)


@app.put("/api/projects")
async def update_projects(request: Request, db: Session = Depends(get_db)):
    return await save_portfolio_resource("projects", request, db)


@app.get("/api/contact")
def get_contact_settings(request: Request, response: Response, db: Session = Depends(get_db)):
    return get_portfolio_resource("contact-settings", request, response, db)


@app.put("/api/contact")
async def update_contact_settings(request: Request, db: Session = Depends(get_db)):
    return await save_portfolio_resource("contact-settings", request, db)


# --- MEDIA & UPLOADS ---
MEDIA_MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
}


def save_media_to_db(
    db: Session,
    orig_name: str,
    file_bytes: bytes,
    content_type: Optional[str] = None,
) -> str:
    ext = os.path.splitext(orig_name)[1].lower()
    safe_stem = re.sub(r"[^a-zA-Z0-9_-]", "", os.path.splitext(orig_name)[0]) or "media"
    media_id = f"{safe_stem}-{uuid.uuid4().hex[:8]}{ext}"
    resolved_type = content_type or MEDIA_MIME_TYPES.get(ext, "application/octet-stream")

    db.add(
        models.MediaFile(
            id=media_id,
            filename=orig_name,
            content_type=resolved_type,
            data=file_bytes,
        )
    )
    db.commit()
    return f"/api/media/{media_id}"


@app.get("/api/media/{media_id}")
def get_media_file(media_id: str, db: Session = Depends(get_db)):
    media = db.query(models.MediaFile).filter(models.MediaFile.id == media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media file not found")
    return Response(
        content=media.data,
        media_type=media.content_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@app.post("/api/media/upload")
@app.post("/api/upload")
async def upload_media_image(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    check_admin(request)
    allowed = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"}
    orig_name = file.filename or "image.png"
    ext = os.path.splitext(orig_name)[1].lower()
    if ext not in allowed:
        raise HTTPException(status_code=400, detail="Unsupported image file type")

    file_bytes = await file.read()
    if len(file_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds maximum size of 5MB")

    media_url = save_media_to_db(db, orig_name, file_bytes, file.content_type)
    return {"ok": True, "url": media_url}


@app.post("/api/upload/hero-portrait")
def upload_hero_portrait(
    request: Request,
    payload: dict = Body(...),
    db: Session = Depends(get_db),
):
    check_admin(request)
    data_url = payload.get("dataUrl")
    if not data_url:
        raise HTTPException(status_code=400, detail="dataUrl is required")
    file_bytes, ext = decode_base64_file(
        data_url, 5, r"^data:image/(jpeg|jpg|png|webp);base64,(.+)$"
    )
    if ext == "jpeg":
        ext = "jpg"
    image_url = save_media_to_db(db, f"hero-portrait.{ext}", file_bytes)
    hero = get_or_create_hero(db)
    hero.portrait_src = image_url
    db.commit()
    return {"ok": True, "image": image_url}


@app.post("/api/upload/project-image")
def upload_project_image(
    request: Request,
    payload: dict = Body(...),
    db: Session = Depends(get_db),
):
    check_admin(request)
    data_url = payload.get("dataUrl")
    project_id = payload.get("projectId", "project")
    if not data_url:
        raise HTTPException(status_code=400, detail="dataUrl is required")

    file_bytes, ext = decode_base64_file(
        data_url, 5, r"^data:image/(jpeg|jpg|png|webp);base64,(.+)$"
    )
    if ext == "jpeg":
        ext = "jpg"
    safe_project_id = re.sub(r"[^a-zA-Z0-9_-]", "", project_id) or "project"
    image_url = save_media_to_db(db, f"{safe_project_id}.{ext}", file_bytes)
    return {"ok": True, "imageUrl": image_url}


@app.post("/api/upload/resume")
def upload_resume(
    request: Request,
    payload: dict = Body(...),
    db: Session = Depends(get_db),
):
    check_admin(request)
    data_url = payload.get("dataUrl")
    filename = payload.get("filename", "Shubham Jani Resume.pdf")
    if not data_url:
        raise HTTPException(status_code=400, detail="dataUrl is required")

    file_bytes, _ = decode_base64_file(
        data_url, 10, r"^data:application/(pdf);base64,(.+)$"
    )
    if not filename.endswith(".pdf"):
        filename = f"{filename}.pdf"

    resume_url = save_media_to_db(db, filename, file_bytes, "application/pdf")
    hero = get_or_create_hero(db)
    hero.resume_url = resume_url
    db.commit()
    return {"ok": True, "resumeUrl": resume_url}


# --- CONTACT & MESSAGES ---
@app.post("/api/contact/messages", status_code=201)
@app.post("/api/contact", status_code=201)
def submit_contact(msg_create: MessageCreate, db: Session = Depends(get_db)):
    new_msg = models.Message(
        id=generate_id("msg"),
        name=msg_create.name.strip(),
        email=msg_create.email.strip(),
        subject=msg_create.subject.strip(),
        message=msg_create.message.strip(),
        read=False,
        archived=False,
        submitted_at=datetime.utcnow(),
    )
    db.add(new_msg)
    db.commit()
    db.refresh(new_msg)
    return serialize_message(new_msg)


@app.get("/api/messages")
def get_messages(request: Request, archived: str = "false", db: Session = Depends(get_db)):
    check_admin(request)
    show_archived = archived == "true"
    messages = (
        db.query(models.Message)
        .filter(models.Message.archived == show_archived)
        .order_by(models.Message.submitted_at.desc())
        .all()
    )
    return [serialize_message(m) for m in messages]


@app.patch("/api/messages/{msg_id}")
def update_message(
    request: Request,
    msg_id: str,
    msg_update: MessageUpdate,
    db: Session = Depends(get_db),
):
    check_admin(request)
    msg = db.query(models.Message).filter(models.Message.id == msg_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    if msg_update.read is not None:
        msg.read = msg_update.read
    if msg_update.archived is not None:
        msg.archived = msg_update.archived
    db.commit()
    db.refresh(msg)
    return serialize_message(msg)


@app.delete("/api/messages/{msg_id}")
def delete_message(request: Request, msg_id: str, db: Session = Depends(get_db)):
    check_admin(request)
    msg = db.query(models.Message).filter(models.Message.id == msg_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    db.delete(msg)
    db.commit()
    return {"ok": True}


# --- ANALYTICS ---
@app.post("/api/analytics/view")
def record_view(payload: dict = Body(...), db: Session = Depends(get_db)):
    visitor_id = payload.get("visitorId")
    if not visitor_id or not isinstance(visitor_id, str):
        raise HTTPException(status_code=400, detail="visitorId is required")

    visitor_id = visitor_id.strip()[:64]

    analytics = db.query(models.Analytics).filter(models.Analytics.id == 1).first()
    if not analytics:
        analytics = models.Analytics(id=1, total_views=0, unique_visitors=0, visitor_ids=[])
        db.add(analytics)
        db.commit()
        db.refresh(analytics)

    analytics.total_views += 1
    analytics.last_view_at = datetime.utcnow()

    visitor_list = list(analytics.visitor_ids or [])
    if visitor_id not in visitor_list:
        analytics.unique_visitors += 1
        if len(visitor_list) < MAX_VISITOR_IDS:
            visitor_list.append(visitor_id)
            analytics.visitor_ids = visitor_list

    db.commit()
    return {
        "ok": True,
        "totalViews": analytics.total_views,
        "uniqueVisitors": analytics.unique_visitors,
    }


@app.get("/api/analytics")
def get_analytics(request: Request, db: Session = Depends(get_db)):
    check_admin(request)
    analytics = db.query(models.Analytics).filter(models.Analytics.id == 1).first()
    if not analytics:
        return {"totalViews": 0, "uniqueVisitors": 0, "lastViewAt": None}
    return {
        "totalViews": analytics.total_views,
        "uniqueVisitors": analytics.unique_visitors,
        "lastViewAt": analytics.last_view_at.isoformat() if analytics.last_view_at else None,
    }


# --- STATIC ASSETS ---
@app.get("/{filename:path}")
def serve_static_file(filename: str):
    """Serve uploaded public assets without shadowing API routes."""
    allowed_extensions = (".jpg", ".jpeg", ".png", ".webp", ".pdf", ".gif", ".svg")
    if not any(filename.lower().endswith(ext) for ext in allowed_extensions):
        raise HTTPException(status_code=404, detail="Not found")

    base_name = os.path.basename(filename)
    filepath = os.path.join(SERVER_PUBLIC_DIR, base_name)
    if not os.path.isfile(filepath):
        filepath = os.path.join(PUBLIC_DIR, base_name)

    if not os.path.isfile(filepath):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(filepath)


if __name__ == "__main__":
    import uvicorn

    print(f"Starting server on port {settings.PORT}...")
    uvicorn.run("app:app", host="127.0.0.1", port=settings.PORT, reload=True)
