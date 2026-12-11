import { useEffect, useState } from 'react'
import './admin.css'
import { isApiConfigured } from '../shared/apiClient'
import {
  checkAdminSessionAsync,
  hydratePortfolioFromApi,
} from '../shared/portfolioStorage'
import { ADMIN_LOGIN_ROUTE } from './navigation'
import AboutManagementPage from './pages/AboutManagementPage'
import CareerManagementPage from './pages/CareerManagementPage'
import ContactManagementPage from './pages/ContactManagementPage'
import ProjectsManagementPage from './pages/ProjectsManagementPage'
import ProfileManagementPage from './pages/ProfileManagementPage'
import SkillsWorkflowManagementPage from './pages/SkillsWorkflowManagementPage'
import { useAdminNavigation } from './useAdminNavigation'
import AdminLayout from './layouts/AdminLayout'
import AuthLayout from './layouts/AuthLayout'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import ModulePlaceholderPage from './pages/ModulePlaceholderPage'
import NotFoundPage from './pages/NotFoundPage'

export default function AdminRouter() {
  const {
    routeMeta,
    isCollapsed,
    isMobileOpen,
    expandedGroups,
    setIsMobileOpen,
    toggleCollapsed,
    toggleGroup,
    navigate,
  } = useAdminNavigation()

  const [sessionState, setSessionState] = useState(() =>
    isApiConfigured ? 'checking' : 'authenticated',
  )

  useEffect(() => {
    if (!isApiConfigured || routeMeta.isLogin) {
      return
    }

    let cancelled = false

    checkAdminSessionAsync()
      .then(() => {
        if (cancelled) return
        setSessionState('authenticated')
        hydratePortfolioFromApi({ includeMessages: true })
      })
      .catch(() => {
        if (cancelled) return
        setSessionState('unauthenticated')
        navigate(ADMIN_LOGIN_ROUTE, { replace: true })
      })

    return () => {
      cancelled = true
    }
  }, [routeMeta.isLogin, routeMeta.route, navigate])

  if (routeMeta.isLogin) {
    return (
      <AuthLayout>
        <LoginPage onNavigate={navigate} />
      </AuthLayout>
    )
  }

  if (isApiConfigured && sessionState !== 'authenticated') {
    return (
      <AuthLayout>
        <div className="adm-auth-card" style={{ textAlign: 'center' }}>
          <p className="adm-page-subtitle">Verifying administrator session...</p>
        </div>
      </AuthLayout>
    )
  }

  let content = null
  const activeId = routeMeta.item.id

  if (routeMeta.isNotFound) {
    content = <NotFoundPage route={routeMeta.route} onNavigate={navigate} />
  } else if (activeId === 'dashboard') {
    content = <DashboardPage onNavigate={navigate} />
  } else if (activeId === 'about') {
    content = <AboutManagementPage />
  } else if (activeId === 'career') {
    content = <CareerManagementPage />
  } else if (activeId === 'skills-workflow') {
    content = <SkillsWorkflowManagementPage />
  } else if (activeId === 'projects') {
    content = <ProjectsManagementPage />
  } else if (activeId === 'contact') {
    content = <ContactManagementPage />
  } else if (activeId === 'profile') {
    content = <ProfileManagementPage />
  } else {
    content = (
      <ModulePlaceholderPage routeMeta={routeMeta} onNavigate={navigate} />
    )
  }

  return (
    <AdminLayout
      routeMeta={routeMeta}
      isCollapsed={isCollapsed}
      isMobileOpen={isMobileOpen}
      expandedGroups={expandedGroups}
      onToggleCollapsed={toggleCollapsed}
      onToggleGroup={toggleGroup}
      onSetMobileOpen={setIsMobileOpen}
      onNavigate={navigate}
    >
      {content}
    </AdminLayout>
  )
}
