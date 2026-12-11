import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

/**
 * Reusable centered floating flash-card modal for create/edit forms.
 * Uses admin.css modal tokens with backdrop blur and scrollable body on small viewports.
 */
export default function FormFlashCardModal({
  open,
  title,
  icon: Icon = null,
  maxWidth = 640,
  onClose,
  children,
}) {
  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adm-form-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose?.()
            }
          }}
        >
          <motion.div
            className="adm-modal"
            style={{
              maxWidth,
            }}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="adm-modal-head">
              <div className="adm-modal-title-wrap">
                {Icon && (
                  <span
                    className="adm-modal-warn-icon"
                    style={{
                      background: 'var(--adm-surface-alt, #f4f4f5)',
                      color: 'var(--adm-text)',
                    }}
                    aria-hidden="true"
                  >
                    <Icon size={15} />
                  </span>
                )}
                <h2 id="adm-form-modal-title" className="adm-modal-title">
                  {title}
                </h2>
              </div>

              <button
                type="button"
                className="adm-icon-btn"
                onClick={onClose}
                aria-label="Close dialog"
              >
                <X size={15} />
              </button>
            </div>

            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
