import AdminHeader from './AdminHeader'
import AdminSidebar from './AdminSidebar'

export default function AdminLayout({
  routeMeta,
  isCollapsed,
  isMobileOpen,
  expandedGroups,
  onToggleCollapsed,
  onToggleGroup,
  onSetMobileOpen,
  onNavigate,
  children,
}) {
  return (
    <div className="admin-root">
      <div className="adm-shell">
        <AdminSidebar
          currentRoute={routeMeta.route}
          isCollapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          expandedGroups={expandedGroups}
          onToggleGroup={onToggleGroup}
          onNavigate={onNavigate}
          onCloseMobile={() => onSetMobileOpen(false)}
          onExpandSidebar={() => {
            if (isCollapsed) onToggleCollapsed()
          }}
        />

        <div className={`adm-main-wrap ${isCollapsed ? 'is-collapsed' : ''}`}>
          <AdminHeader
            breadcrumbs={routeMeta.breadcrumbs}
            isCollapsed={isCollapsed}
            onToggleSidebar={onToggleCollapsed}
            onOpenMobileMenu={() => onSetMobileOpen(true)}
            onNavigate={onNavigate}
          />

          <main className="adm-content">{children}</main>
        </div>
      </div>
    </div>
  )
}
