import { useEffect, useState } from 'react'
import { ArrowRight, ExternalLink, Lock, Shield } from 'lucide-react'
import { isApiConfigured } from '../../shared/api/apiClient'
import {
  authenticateAdminAsync,
  checkAdminSessionAsync,
  getAdminCredentials,
  hydratePortfolioFromApi,
} from '../../shared/storage/portfolioStorage'
import {
  ADMIN_DEFAULT_ROUTE,
  PUBLIC_PORTFOLIO_ROUTE,
} from '../config/navigation'

export default function LoginPage({ onNavigate }) {
  const [storedCredentials] = useState(() => getAdminCredentials())
  const requiresAuth =
    isApiConfigured ||
    Boolean(storedCredentials.email && storedCredentials.password)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isApiConfigured) return
    let cancelled = false
    checkAdminSessionAsync()
      .then(() => {
        if (!cancelled) {
          onNavigate(ADMIN_DEFAULT_ROUTE, { replace: true })
        }
      })
      .catch(() => {
        // Not logged in yet; stay on login page
      })
    return () => {
      cancelled = true
    }
  }, [onNavigate])

  const handleLoginSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    if (!requiresAuth) {
      onNavigate(ADMIN_DEFAULT_ROUTE)
      return
    }

    if (!email.trim() || !password) {
      setError('Please enter your administrator email and password.')
      return
    }

    try {
      setIsSubmitting(true)
      setError('')
      await authenticateAdminAsync({ email: email.trim(), password })
      await hydratePortfolioFromApi({ includeMessages: true, force: true })
      onNavigate(ADMIN_DEFAULT_ROUTE)
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="adm-auth-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="adm-brand-mark" aria-hidden="true">
          D
        </span>
        <div className="adm-brand-text">
          <span className="adm-brand-name">DevFolio</span>
          <span className="adm-brand-badge">ADMIN</span>
        </div>
      </div>

      <div>
        <h1 className="adm-page-title" style={{ fontSize: '1.15rem' }}>
          Administrator Access
        </h1>
        <p className="adm-page-subtitle">
          {requiresAuth
            ? 'Sign in with your administrator credentials to manage portfolio content.'
            : 'No administrator credentials configured yet. Continue directly to the preview workspace.'}
        </p>
      </div>

      <div className="adm-mono-pill" style={{ width: 'fit-content' }}>
        {requiresAuth ? <Lock size={12} /> : <Shield size={12} />}
        <span>
          {requiresAuth
            ? isApiConfigured
              ? 'Authenticated session'
              : 'Configured admin credentials'
            : 'Frontend preview mode (no credentials set)'}
        </span>
      </div>

      <form
        onSubmit={handleLoginSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
      >
        {requiresAuth && (
          <>
            <div className="adm-field">
              <label htmlFor="admin-login-email" className="adm-label">
                Email
              </label>
              <input
                id="admin-login-email"
                type="email"
                className="adm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="adm-field">
              <label htmlFor="admin-login-password" className="adm-label">
                Password
              </label>
              <input
                id="admin-login-password"
                type="password"
                className="adm-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
          </>
        )}

        {error && (
          <p className="adm-error-text" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="adm-btn-primary"
          style={{ justifyContent: 'center' }}
          disabled={isSubmitting}
        >
          <span>
            {isSubmitting
              ? 'Signing in...'
              : requiresAuth
                ? 'Sign In to Dashboard'
                : 'Enter Admin Dashboard'}
          </span>
          <ArrowRight size={14} />
        </button>

        <a
          href={PUBLIC_PORTFOLIO_ROUTE}
          className="adm-btn-secondary"
          style={{ justifyContent: 'center', textDecoration: 'none' }}
          onClick={(e) => {
            e.preventDefault()
            onNavigate(PUBLIC_PORTFOLIO_ROUTE)
          }}
        >
          <ExternalLink size={14} />
          <span>Return to Public Portfolio</span>
        </a>
      </form>
    </div>
  )
}
