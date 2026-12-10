import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  ShieldCheck,
} from 'lucide-react'
import { logoutAdminAsync } from '../../shared/storage/portfolioStorage'
import AccountSecurityModal from '../components/dialogs/AccountSecurityModal'
import ToastBanner from '../components/ui/ToastBanner'
import {
  ADMIN_LOGIN_ROUTE,
  PUBLIC_PORTFOLIO_ROUTE,
} from '../config/navigation'

export default function AdminHeader({
  breadcrumbs,
  isCollapsed,
  onToggleSidebar,
  onOpenMobileMenu,
  onNavigate,
}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false)
  const [securityToast, setSecurityToast] = useState(null)
  const profileRef = useRef(null)

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false)
      }
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const handleToggleClick = () => {
    if (window.innerWidth <= 820) {
      onOpenMobileMenu()
    } else {
      onToggleSidebar()
    }
  }

  return (
    <header className="adm-header">
      <div className="adm-header-left">
        <button
          type="button"
          className="adm-icon-btn"
          onClick={handleToggleClick}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {window.innerWidth <= 820 ? (
            <Menu size={16} />
          ) : isCollapsed ? (
            <PanelLeftOpen size={16} />
          ) : (
            <PanelLeftClose size={16} />
          )}
        </button>

        <nav className="adm-breadcrumbs" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1
            return (
              <span
                key={`${crumb.path}-${index}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {index > 0 && (
                  <ChevronRight size={13} className="adm-crumb-sep" />
                )}
                {isLast ? (
                  <span className="adm-crumb-current">{crumb.label}</span>
                ) : (
                  <button
                    type="button"
                    className="adm-crumb-btn"
                    onClick={() => onNavigate(crumb.path)}
                  >
                    {crumb.label}
                  </button>
                )}
              </span>
            )
          })}
        </nav>
      </div>

      <div className="adm-header-right">
        <div className="adm-profile-wrap" ref={profileRef}>
          <button
            type="button"
            className="adm-profile-trigger"
            onClick={() => setIsProfileOpen((prev) => !prev)}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
          >
            <span className="adm-avatar-dot" aria-hidden="true">
              <Shield size={12} />
            </span>
            <span className="adm-profile-label">Admin</span>
            <ChevronDown size={13} style={{ color: 'var(--adm-text-muted)' }} />
          </button>

          {isProfileOpen && (
            <div className="adm-dropdown-menu" role="menu">
              <div className="adm-dropdown-header">
                <div className="adm-dropdown-title">Administrator</div>
                <div className="adm-dropdown-sub">Frontend Workspace</div>
              </div>

              <button
                type="button"
                className="adm-dropdown-item"
                role="menuitem"
                onClick={() => {
                  setIsProfileOpen(false)
                  setIsAccountModalOpen(true)
                }}
              >
                <ShieldCheck size={14} />
                <span>Account &amp; Security</span>
              </button>

              <a
                href={PUBLIC_PORTFOLIO_ROUTE}
                className="adm-dropdown-item"
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault()
                  setIsProfileOpen(false)
                  onNavigate(PUBLIC_PORTFOLIO_ROUTE)
                }}
              >
                <ExternalLink size={14} />
                <span>View Portfolio</span>
              </a>

              <div className="adm-footer-divider" />

              <button
                type="button"
                className="adm-dropdown-item is-danger"
                role="menuitem"
                onClick={async () => {
                  setIsProfileOpen(false)
                  try {
                    await logoutAdminAsync()
                  } catch {
                    // Proceed to login even if logout request fails
                  }
                  onNavigate(ADMIN_LOGIN_ROUTE)
                }}
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <AccountSecurityModal
        open={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        onSuccess={(message) => {
          setIsAccountModalOpen(false)
          setSecurityToast({ type: 'success', message })
        }}
      />

      {securityToast && (
        <div
          style={{
            position: 'fixed',
            top: 66,
            right: 20,
            zIndex: 90,
            maxWidth: 380,
          }}
        >
          <ToastBanner
            toast={securityToast}
            onDismiss={() => setSecurityToast(null)}
          />
        </div>
      )}
    </header>
  )
}
