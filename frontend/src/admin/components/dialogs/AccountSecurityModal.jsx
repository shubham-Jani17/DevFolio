import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { isApiConfigured } from '../../../shared/api/apiClient'
import {
  checkAdminSessionAsync,
  getAdminCredentials,
  sendAdminOtp,
  updateAdminCredentialsAsync,
  verifyAdminOtp,
  verifyCurrentAdminPassword,
} from '../../../shared/storage/portfolioStorage'
import {
  validateEmail,
  validatePassword,
  validatePasswordMatch,
} from '../../../shared/utils/validation'

const RESEND_COOLDOWN_SECONDS = 30

function maskEmail(email) {
  const [local = '', domain = ''] = String(email || '').split('@')
  if (!domain) return email
  const visible = local.slice(0, 2)
  return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`
}

function AccountSecurityModalContent({ onClose, onSuccess }) {
  const [credentials, setCredentials] = useState(() => getAdminCredentials())
  const hasPassword = isApiConfigured || Boolean(credentials.password)
  const hasEmail = Boolean(credentials.email)

  // 'gate' | 'forgot-otp' | 'credentials' | 'change-otp'
  const [step, setStep] = useState(() => (hasPassword ? 'gate' : 'credentials'))
  const [isOtpVerified, setIsOtpVerified] = useState(false)

  // Step 1: Current Password Gate
  const [currentPassword, setCurrentPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)

  // Step 2 & Step 4: OTP Verification
  const [otpTargetEmail, setOtpTargetEmail] = useState(credentials.email || '')
  const [otpInput, setOtpInput] = useState('')
  const [previewOtp, setPreviewOtp] = useState('')
  const [cooldown, setCooldown] = useState(0)

  // Step 3: Credentials Form
  const [email, setEmail] = useState(credentials.email || '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  // Shared UI state
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    if (!isApiConfigured) return undefined
    let cancelled = false
    checkAdminSessionAsync()
      .then((res) => {
        if (cancelled || !res?.email) return
        setCredentials((prev) => ({ ...prev, email: res.email }))
        setEmail((prev) => prev || res.email)
        setOtpTargetEmail((prev) => prev || res.email)
      })
      .catch(() => {
        // Ignore if session check fails
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = window.setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const triggerOtpDispatch = async (targetEmail) => {
    setError('')
    setIsBusy(true)
    try {
      const result = await sendAdminOtp(targetEmail)
      setOtpTargetEmail(result.email || targetEmail)
      setOtpInput('')
      setPreviewOtp(result.previewOtp || '')
      setCooldown(RESEND_COOLDOWN_SECONDS)
      return true
    } catch (err) {
      setError(err.message || 'Unable to send OTP. Please try again.')
      return false
    } finally {
      setIsBusy(false)
    }
  }

  // Step 1 -> Step 3
  const handleVerifyGate = async (event) => {
    event.preventDefault()
    if (isBusy) return
    setError('')
    setIsBusy(true)
    try {
      await verifyCurrentAdminPassword(currentPassword)
      setStep('credentials')
    } catch (err) {
      setError(err.message || 'Current password is incorrect.')
    } finally {
      setIsBusy(false)
    }
  }

  // Step 1 -> Step 2 (Forgot Password?)
  const handleForgotPasswordClick = async () => {
    if (isBusy) return
    if (!isApiConfigured && !hasEmail) {
      setError('No admin email is configured yet. Please contact support.')
      return
    }
    const ok = await triggerOtpDispatch(credentials.email)
    if (ok) {
      setStep('forgot-otp')
    }
  }

  // Step 2 -> Step 3
  const handleVerifyForgotOtp = async (event) => {
    event.preventDefault()
    if (isBusy) return
    setError('')
    setIsBusy(true)
    try {
      await verifyAdminOtp({ email: otpTargetEmail, otp: otpInput })
      setIsOtpVerified(true)
      setOtpInput('')
      setPreviewOtp('')
      setStep('credentials')
    } catch (err) {
      setError(err.message || 'OTP verification failed.')
    } finally {
      setIsBusy(false)
    }
  }

  // Step 3 -> Save or Step 4
  const handleCredentialsSubmit = async (event) => {
    event.preventDefault()
    if (isBusy) return

    const nextErrors = {}
    const trimmedEmail = email.trim()

    const emailErr = validateEmail(trimmedEmail, { required: true })
    if (emailErr) nextErrors.email = emailErr

    const passwordRequired = !hasPassword
    const passwordErr = validatePassword(newPassword, {
      required: passwordRequired,
    })
    if (passwordErr) nextErrors.newPassword = passwordErr

    const matchErr = validatePasswordMatch(newPassword, confirmPassword)
    if ((newPassword || confirmPassword) && matchErr) {
      nextErrors.confirmPassword = matchErr
    }

    const emailChanged =
      trimmedEmail.toLowerCase() !== (credentials.email || '').toLowerCase()
    const passwordChanged = Boolean(newPassword)

    if (hasPassword && hasEmail && !emailChanged && !passwordChanged) {
      nextErrors.form = 'Update your email or enter a new password to save.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setError('')

    // Step 4: Require OTP verification on password change if not already OTP-verified
    if (passwordChanged && !isOtpVerified && (credentials.email || trimmedEmail)) {
      const target = credentials.email || trimmedEmail
      const ok = await triggerOtpDispatch(target)
      if (ok) {
        setStep('change-otp')
      }
      return
    }

    setIsBusy(true)
    try {
      await updateAdminCredentialsAsync({
        email: trimmedEmail,
        newPassword: passwordChanged ? newPassword : '',
        otp: otpInput,
      })
      onSuccess(
        passwordChanged
          ? 'Administrator email and password updated.'
          : 'Administrator email updated successfully.',
      )
    } catch (err) {
      setError(err.message || 'Unable to update administrator credentials.')
    } finally {
      setIsBusy(false)
    }
  }

  // Step 4 -> Finalize update
  const handleVerifyChangeOtp = async (event) => {
    event.preventDefault()
    if (isBusy) return
    setError('')
    setIsBusy(true)
    try {
      await verifyAdminOtp({ email: otpTargetEmail, otp: otpInput })
      await updateAdminCredentialsAsync({
        email: email.trim(),
        newPassword,
        otp: otpInput,
      })
      onSuccess('Administrator credentials updated successfully.')
    } catch (err) {
      setError(err.message || 'OTP verification failed.')
    } finally {
      setIsBusy(false)
    }
  }

  const headerMeta = {
    gate: { icon: Lock, title: 'Account & Security' },
    'forgot-otp': { icon: KeyRound, title: 'Verify OTP' },
    credentials: { icon: ShieldCheck, title: 'Update Credentials' },
    'change-otp': { icon: KeyRound, title: 'Confirm Password Change' },
  }[step]

  const HeaderIcon = headerMeta.icon

  return (
    <motion.div
      className="adm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adm-sec-modal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
    >
      <motion.div
        className="adm-modal"
        style={{ maxWidth: 440 }}
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="adm-modal-head">
          <div className="adm-modal-title-wrap">
            <span
              className="adm-modal-warn-icon"
              style={{
                background: 'var(--adm-surface-alt, #f4f4f5)',
                color: 'var(--adm-text)',
              }}
              aria-hidden="true"
            >
              <HeaderIcon size={15} />
            </span>
            <h3 id="adm-sec-modal-title" className="adm-modal-title">
              {headerMeta.title}
            </h3>
          </div>
          <button
            type="button"
            className="adm-icon-btn"
            onClick={onClose}
            aria-label="Close Account & Security dialog"
          >
            <X size={15} />
          </button>
        </div>

        {/* STEP 1: Identity Gate (Current Password) */}
        {step === 'gate' && (
          <form
            onSubmit={handleVerifyGate}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <p className="adm-modal-desc">
              Enter your current password to unlock administrator email and
              password settings.
            </p>

            <div className="adm-field">
              <label className="adm-label" htmlFor="adm-sec-cur-pass">
                Current Password
              </label>
              <div className="adm-password-wrap">
                <input
                  id="adm-sec-cur-pass"
                  type={showCurrentPassword ? 'text' : 'password'}
                  className={`adm-input ${error ? 'has-error' : ''}`}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Enter current password"
                  autoFocus
                />
                <button
                  type="button"
                  className="adm-password-eye"
                  onClick={() => setShowCurrentPassword((p) => !p)}
                  aria-label={
                    showCurrentPassword
                      ? 'Hide current password'
                      : 'Show current password'
                  }
                >
                  {showCurrentPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {error && <p className="adm-error-text">{error}</p>}

              <div style={{ marginTop: 6 }}>
                <button
                  type="button"
                  onClick={handleForgotPasswordClick}
                  disabled={isBusy}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    color: 'var(--adm-accent)',
                    fontFamily: 'var(--adm-font-sans)',
                    fontSize: '0.78rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  Forgot Password?
                </button>
              </div>
            </div>

            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="adm-btn-primary"
                disabled={isBusy}
              >
                {isBusy ? 'Checking...' : 'Continue'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 2 & STEP 4: OTP Verification */}
        {(step === 'forgot-otp' || step === 'change-otp') && (
          <form
            onSubmit={
              step === 'forgot-otp'
                ? handleVerifyForgotOtp
                : handleVerifyChangeOtp
            }
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <p className="adm-modal-desc">
              We sent a 6-digit OTP to{' '}
              <strong>{maskEmail(otpTargetEmail)}</strong>. Enter it below to{' '}
              {step === 'forgot-otp'
                ? 'verify your identity.'
                : 'confirm your password update.'}
            </p>

            {previewOtp && (
              <div className="adm-mono-pill" style={{ width: 'fit-content' }}>
                <span>Preview OTP (no backend): {previewOtp}</span>
              </div>
            )}

            <div className="adm-field">
              <label className="adm-label" htmlFor="adm-sec-otp">
                6-Digit OTP
              </label>
              <input
                id="adm-sec-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className={`adm-input ${error ? 'has-error' : ''}`}
                value={otpInput}
                onChange={(e) => {
                  setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                  if (error) setError('')
                }}
                placeholder="Enter 6-digit OTP"
                autoFocus
              />
              {error && <p className="adm-error-text">{error}</p>}
            </div>

            <div
              className="adm-modal-actions"
              style={{ justifyContent: 'space-between' }}
            >
              <button
                type="button"
                className="adm-btn-secondary"
                disabled={isBusy || cooldown > 0}
                onClick={() => triggerOtpDispatch(otpTargetEmail)}
              >
                <RefreshCw size={13} />
                <span>
                  {cooldown > 0 ? `Resend (${cooldown}s)` : 'Resend OTP'}
                </span>
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="adm-btn-secondary"
                  onClick={onClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={isBusy}
                >
                  {isBusy
                    ? 'Verifying...'
                    : step === 'forgot-otp'
                      ? 'Verify OTP'
                      : 'Verify & Update'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* STEP 3: Email & Password Update Form */}
        {step === 'credentials' && (
          <form
            onSubmit={handleCredentialsSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div
              className="adm-mono-pill"
              style={{ width: 'fit-content', color: '#15803d' }}
            >
              <CheckCircle2 size={13} />
              <span>
                {isOtpVerified
                  ? 'OTP verified — update your credentials'
                  : hasPassword
                    ? 'Identity verified'
                    : 'Set up administrator credentials'}
              </span>
            </div>

            <div className="adm-field">
              <label className="adm-label" htmlFor="adm-sec-email">
                Email
              </label>
              <input
                id="adm-sec-email"
                type="email"
                className={`adm-input ${fieldErrors.email ? 'has-error' : ''}`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldErrors.email || fieldErrors.form) {
                    setFieldErrors((p) => ({ ...p, email: '', form: '' }))
                  }
                }}
                placeholder="admin@example.com"
                autoFocus
              />
              {fieldErrors.email && (
                <p className="adm-error-text">{fieldErrors.email}</p>
              )}
            </div>

            <div className="adm-field">
              <label className="adm-label" htmlFor="adm-sec-new-pass">
                {hasPassword ? 'Password (New Password)' : 'Password'}
              </label>
              <div className="adm-password-wrap">
                <input
                  id="adm-sec-new-pass"
                  type={showNewPassword ? 'text' : 'password'}
                  className={`adm-input ${
                    fieldErrors.newPassword ? 'has-error' : ''
                  }`}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value)
                    if (fieldErrors.newPassword || fieldErrors.form) {
                      setFieldErrors((p) => ({
                        ...p,
                        newPassword: '',
                        form: '',
                      }))
                    }
                  }}
                  placeholder={
                    hasPassword
                      ? 'Leave blank to keep current password'
                      : 'Minimum 8 characters'
                  }
                />
                <button
                  type="button"
                  className="adm-password-eye"
                  onClick={() => setShowNewPassword((p) => !p)}
                  aria-label={
                    showNewPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showNewPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {fieldErrors.newPassword && (
                <p className="adm-error-text">{fieldErrors.newPassword}</p>
              )}
            </div>

            <div className="adm-field">
              <label className="adm-label" htmlFor="adm-sec-confirm-pass">
                Confirm Password
              </label>
              <div className="adm-password-wrap">
                <input
                  id="adm-sec-confirm-pass"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className={`adm-input ${
                    fieldErrors.confirmPassword ? 'has-error' : ''
                  }`}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    if (fieldErrors.confirmPassword || fieldErrors.form) {
                      setFieldErrors((p) => ({
                        ...p,
                        confirmPassword: '',
                        form: '',
                      }))
                    }
                  }}
                  placeholder="Re-enter password"
                />
                <button
                  type="button"
                  className="adm-password-eye"
                  onClick={() => setShowConfirmPassword((p) => !p)}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={14} />
                  ) : (
                    <Eye size={14} />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="adm-error-text">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            {(fieldErrors.form || error) && (
              <p className="adm-error-text">{fieldErrors.form || error}</p>
            )}

            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="adm-btn-primary"
                disabled={isBusy}
              >
                {isBusy ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}

export default function AccountSecurityModal({ open, onClose, onSuccess }) {
  if (typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence>
      {open && (
        <AccountSecurityModalContent onClose={onClose} onSuccess={onSuccess} />
      )}
    </AnimatePresence>,
    document.body,
  )
}
