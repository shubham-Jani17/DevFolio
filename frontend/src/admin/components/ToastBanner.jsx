import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

export default function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null

  const Icon =
    toast.type === 'error'
      ? AlertCircle
      : toast.type === 'info'
        ? Info
        : CheckCircle2

  return (
    <div
      className={`adm-toast is-${toast.type || 'success'}`}
      role="status"
      aria-live="polite"
    >
      <div className="adm-toast-left">
        <Icon size={15} />
        <span>{toast.message}</span>
      </div>
      <button
        type="button"
        className="adm-toast-close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  )
}
