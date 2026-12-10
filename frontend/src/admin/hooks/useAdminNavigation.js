import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  navigateTo,
  normalizePathname,
  useLocationState,
} from '../../shared/utils/navigation'
import { resolveAdminRoute } from '../config/navigation'

const SIDEBAR_STORAGE_KEY = 'devfolio_admin_sidebar_collapsed'

function getInitialCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function useAdminNavigation() {
  const { pathname } = useLocationState()
  const [isCollapsed, setIsCollapsed] = useState(getInitialCollapsed)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState(() => {
    const initial = resolveAdminRoute(normalizePathname(window.location.pathname))
    return initial.parent?.id ? { [initial.parent.id]: true } : {}
  })

  const routeMeta = useMemo(() => resolveAdminRoute(pathname), [pathname])

  useEffect(() => {
    const onPopState = () => {
      setIsMobileOpen(false)
      const nextMeta = resolveAdminRoute(normalizePathname(window.location.pathname))
      if (nextMeta.parent?.id) {
        setExpandedGroups((prev) =>
          prev[nextMeta.parent.id]
            ? prev
            : { ...prev, [nextMeta.parent.id]: true },
        )
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const toggleCollapsed = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const toggleGroup = useCallback((groupId) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }))
  }, [])

  const navigate = useCallback((targetPath) => {
    if (!targetPath) return
    navigateTo(targetPath)
    const nextMeta = resolveAdminRoute(normalizePathname(targetPath))
    if (nextMeta.parent?.id) {
      setExpandedGroups((prev) =>
        prev[nextMeta.parent.id]
          ? prev
          : { ...prev, [nextMeta.parent.id]: true },
      )
    }
    setIsMobileOpen(false)
  }, [])

  return {
    pathname,
    routeMeta,
    isCollapsed,
    isMobileOpen,
    expandedGroups,
    setIsMobileOpen,
    toggleCollapsed,
    toggleGroup,
    navigate,
  }
}
