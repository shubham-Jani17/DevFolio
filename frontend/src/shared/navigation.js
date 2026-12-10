import { useEffect, useState } from 'react'

export const NAVIGATE_EVENT = 'devfolio:navigate'

/**
 * Normalizes a URL pathname by stripping trailing slashes (preserving '/').
 */
export function normalizePathname(pathname = '/') {
  const clean = String(pathname || '/').split('?')[0].replace(/\/+$/, '')
  return clean || '/'
}

/**
 * Navigates using the History API without full-page reloads.
 * Supports clean paths ('/projects', '/admin/dashboard') and home anchors ('/#about', '#about').
 */
export function navigateTo(target, { replace = false } = {}) {
  if (!target) return

  if (target.startsWith('#')) {
    if (target.startsWith('#/')) {
      navigateTo(target.slice(1), { replace })
      return
    }
    const targetId = target.slice(1)
    if (normalizePathname(window.location.pathname) !== '/') {
      navigateTo(`/${target}`, { replace })
      return
    }
    if (window.location.hash !== target) {
      window.history.replaceState(null, '', `/${target}`)
    }
    const el = document.getElementById(targetId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
    window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT))
    return
  }

  const nextUrl = target.startsWith('/') ? target : `/${target}`
  const currentUrl = `${window.location.pathname}${window.location.hash}`

  if (currentUrl !== nextUrl) {
    if (replace) {
      window.history.replaceState(null, '', nextUrl)
    } else {
      window.history.pushState(null, '', nextUrl)
    }
    window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT))
  }
}

/**
 * Subscribes to History API navigation (pushState, popstate, and hashchange).
 */
export function useLocationState() {
  const [location, setLocation] = useState(() => ({
    pathname: normalizePathname(window.location.pathname),
    hash: window.location.hash,
  }))

  useEffect(() => {
    // Upgrade legacy hash routes like /#/admin or /#/projects to clean paths
    if (window.location.hash.startsWith('#/')) {
      navigateTo(window.location.hash.slice(1), { replace: true })
    }

    const syncLocation = () => {
      setLocation({
        pathname: normalizePathname(window.location.pathname),
        hash: window.location.hash,
      })
    }

    window.addEventListener('popstate', syncLocation)
    window.addEventListener('hashchange', syncLocation)
    window.addEventListener(NAVIGATE_EVENT, syncLocation)

    return () => {
      window.removeEventListener('popstate', syncLocation)
      window.removeEventListener('hashchange', syncLocation)
      window.removeEventListener(NAVIGATE_EVENT, syncLocation)
    }
  }, [])

  return location
}
