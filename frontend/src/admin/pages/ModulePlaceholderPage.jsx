import { ArrowLeft, Layers } from 'lucide-react'
import { motion } from 'motion/react'
import { ADMIN_DEFAULT_ROUTE } from '../config/navigation'

export default function ModulePlaceholderPage({ routeMeta, onNavigate }) {
  const Icon = routeMeta.item.icon || Layers

  return (
    <motion.div
      key={routeMeta.route}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title">{routeMeta.item.label}</h1>
          <p className="adm-page-subtitle">{routeMeta.item.description}</p>
        </div>

        <span className="adm-mono-pill">{routeMeta.route}</span>
      </div>

      <div className="adm-placeholder-card">
        <div className="adm-empty-icon" aria-hidden="true">
          <Icon size={18} />
        </div>
        <h2 className="adm-empty-title">
          {routeMeta.item.label} module placeholder
        </h2>
        <p className="adm-empty-desc" style={{ textAlign: 'left', maxWidth: 480 }}>
          This route is registered in the centralized admin navigation and
          layout shell. Content management forms and storage bindings have not
          been implemented yet.
        </p>
        <button
          type="button"
          className="adm-btn-secondary"
          onClick={() => onNavigate(ADMIN_DEFAULT_ROUTE)}
        >
          <ArrowLeft size={14} />
          <span>Back to Dashboard</span>
        </button>
      </div>
    </motion.div>
  )
}
