import { AlertTriangle, X } from 'lucide-react'

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}) {
  if (!open) return null

  return (
    <div
      className="adm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adm-confirm-title"
    >
      <div className="adm-modal">
        <div className="adm-modal-head">
          <div className="adm-modal-title-wrap">
            <span className="adm-modal-warn-icon" aria-hidden="true">
              <AlertTriangle size={15} />
            </span>
            <h3 id="adm-confirm-title" className="adm-modal-title">
              {title}
            </h3>
          </div>
          <button
            type="button"
            className="adm-icon-btn"
            onClick={onCancel}
            aria-label="Close dialog"
          >
            <X size={15} />
          </button>
        </div>

        <p className="adm-modal-desc">{description}</p>

        <div className="adm-modal-actions">
          <button
            type="button"
            className="adm-btn-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="adm-btn-danger"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
