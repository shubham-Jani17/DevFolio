import { ChevronRight, X } from 'lucide-react'
import { useContactMessages } from '../../shared/storage/portfolioStorage'
import {
  ADMIN_DEFAULT_ROUTE,
  ADMIN_NAV_GROUPS,
} from '../config/navigation'

export default function AdminSidebar({
  currentRoute,
  isCollapsed,
  isMobileOpen,
  expandedGroups,
  onToggleGroup,
  onNavigate,
  onCloseMobile,
  onExpandSidebar,
}) {
  const showLabels = !isCollapsed || isMobileOpen
  const messages = useContactMessages()
  const unreadCount = messages.filter((m) => !m.read && !m.archived).length

  const handleParentClick = (item) => {
    if (!showLabels) {
      onExpandSidebar()
      if (!expandedGroups[item.id]) {
        onToggleGroup(item.id)
      }
      return
    }
    onToggleGroup(item.id)
  }

  return (
    <>
      {isMobileOpen && (
        <div
          className="adm-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`adm-sidebar ${isCollapsed ? 'is-collapsed' : ''} ${
          isMobileOpen ? 'is-mobile-open' : ''
        }`}
        aria-label="Admin navigation"
      >
        <div className="adm-sidebar-header">
          <a
            href={ADMIN_DEFAULT_ROUTE}
            className="adm-brand"
            onClick={(e) => {
              e.preventDefault()
              onNavigate(ADMIN_DEFAULT_ROUTE)
            }}
          >
            <span className="adm-brand-mark" aria-hidden="true">
              D
            </span>
            {showLabels && (
              <span className="adm-brand-text">
                <span className="adm-brand-name">DevFolio</span>
                <span className="adm-brand-badge">ADMIN</span>
              </span>
            )}
          </a>

          {isMobileOpen && (
            <button
              type="button"
              className="adm-icon-btn"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="adm-sidebar-scroll">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.id} className="adm-nav-group">
              <div className="adm-nav-group-label">{group.label}</div>

              {group.items.map((item) => {
                const Icon = item.icon
                const hasChildren = Boolean(item.children?.length)
                const isChildActive =
                  hasChildren &&
                  item.children.some((child) => child.path === currentRoute)
                const isActive = item.path === currentRoute || isChildActive
                const isGroupOpen = Boolean(expandedGroups[item.id])

                return (
                  <div key={item.id} className="adm-nav-item-wrap">
                    <button
                      type="button"
                      className={`adm-nav-btn ${isActive ? 'is-active' : ''}`}
                      aria-expanded={hasChildren ? isGroupOpen : undefined}
                      onClick={() =>
                        hasChildren
                          ? handleParentClick(item)
                          : onNavigate(item.path)
                      }
                    >
                      <span className="adm-nav-btn-left">
                        <Icon className="adm-nav-icon" />
                        {showLabels && (
                          <span className="adm-nav-label">{item.label}</span>
                        )}
                      </span>
                      {hasChildren && showLabels && (
                        <ChevronRight
                          className={`adm-nav-chevron ${
                            isGroupOpen ? 'is-open' : ''
                          }`}
                        />
                      )}
                      {item.id === 'contact' && unreadCount > 0 && showLabels && (
                        <span className="adm-pos-pill">{unreadCount}</span>
                      )}
                    </button>

                    {!showLabels && (
                      <span className="adm-tooltip" role="tooltip">
                        {item.label}
                      </span>
                    )}

                    {hasChildren && showLabels && isGroupOpen && (
                      <div className="adm-submenu">
                        {item.children.map((child) => {
                          const ChildIcon = child.icon
                          const childActive = child.path === currentRoute
                          return (
                            <button
                              key={child.id}
                              type="button"
                              className={`adm-submenu-btn ${
                                childActive ? 'is-active' : ''
                              }`}
                              onClick={() => onNavigate(child.path)}
                            >
                              <ChildIcon className="adm-nav-icon" />
                              <span className="adm-nav-label">
                                {child.label}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  )
}
