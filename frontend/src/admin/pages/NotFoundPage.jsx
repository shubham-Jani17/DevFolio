import { ArrowLeft, Compass } from 'lucide-react'
import { ADMIN_DEFAULT_ROUTE } from '../config/navigation'

export default function NotFoundPage({ route, onNavigate }) {
  return (
    <div className="adm-placeholder-card">
      <div className="adm-empty-icon" aria-hidden="true">
        <Compass size={18} />
      </div>
      <h1 className="adm-page-title" style={{ fontSize: '1.15rem' }}>
        Admin route not found
      </h1>
      <p className="adm-empty-desc" style={{ textAlign: 'left', maxWidth: 440 }}>
        No admin module is registered for{' '}
        <span style={{ fontFamily: 'var(--adm-font-mono)' }}>{route}</span>.
      </p>
      <button
        type="button"
        className="adm-btn-primary"
        onClick={() => onNavigate(ADMIN_DEFAULT_ROUTE)}
      >
        <ArrowLeft size={14} />
        <span>Return to Dashboard</span>
      </button>
    </div>
  )
}
