import {
  Briefcase,
  Cpu,
  Layers,
  LayoutDashboard,
  MailCheck,
  User,
  UserCircle,
} from 'lucide-react'

export const ADMIN_BASE_ROUTE = '/admin'
export const ADMIN_DEFAULT_ROUTE = '/admin/dashboard'
export const ADMIN_LOGIN_ROUTE = '/admin/login'
export const PUBLIC_PORTFOLIO_ROUTE = '/'

export const ADMIN_NAV_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        path: '/admin/dashboard',
        icon: LayoutDashboard,
        description: 'Portfolio overview, live data counts, and quick navigation.',
      },
    ],
  },
  {
    id: 'content',
    label: 'Content',
    items: [
      {
        id: 'about',
        label: 'About',
        path: '/admin/about',
        icon: User,
        description:
          'Manage biography, portrait, and education journey timeline.',
      },
      {
        id: 'career',
        label: 'Career',
        path: '/admin/career',
        icon: Briefcase,
        description: 'Manage career timeline, roles, and professional milestones.',
      },
      {
        id: 'projects',
        label: 'Projects',
        path: '/admin/projects',
        icon: Layers,
        description: 'Manage featured and archived portfolio projects.',
      },
      {
        id: 'skills-workflow',
        label: 'Skills & Workflow',
        path: '/admin/skills-workflow',
        icon: Cpu,
        description:
          'Manage Frontend, Backend, Tools, and Automation workflow items.',
      },
    ],
  },
  {
    id: 'communication',
    label: 'Communication',
    items: [
      {
        id: 'contact',
        label: 'Contact',
        path: '/admin/contact',
        icon: MailCheck,
        description:
          'Manage incoming contact messages and public contact details.',
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      {
        id: 'profile',
        label: 'Profile',
        path: '/admin/profile',
        icon: UserCircle,
        description: 'Manage Hero section portrait media and social links.',
      },
    ],
  },
]

export function getAllNavItems() {
  return ADMIN_NAV_GROUPS.flatMap((group) => group.items)
}

export function normalizeAdminRoute(pathname) {
  if (
    !pathname ||
    pathname === ADMIN_BASE_ROUTE ||
    pathname === `${ADMIN_BASE_ROUTE}/`
  ) {
    return ADMIN_DEFAULT_ROUTE
  }
  const clean = pathname.split('?')[0].replace(/\/+$/, '')
  if (
    clean === '/admin/career/journey' ||
    clean === '/admin/career/experience'
  ) {
    return '/admin/career'
  }
  if (
    clean === '/admin/skills-workflow/skills' ||
    clean === '/admin/skills-workflow/automation'
  ) {
    return '/admin/skills-workflow'
  }
  if (clean === '/admin/settings') {
    return '/admin/profile'
  }
  return clean || ADMIN_DEFAULT_ROUTE
}

export function resolveAdminRoute(pathname) {
  const normalized = normalizeAdminRoute(pathname)

  if (normalized === ADMIN_LOGIN_ROUTE) {
    return {
      route: normalized,
      isLogin: true,
      isNotFound: false,
      item: {
        id: 'login',
        label: 'Sign In',
        path: ADMIN_LOGIN_ROUTE,
        description: 'Frontend session placeholder for DevFolio Admin.',
      },
      parent: null,
      breadcrumbs: [
        { label: 'Admin', path: ADMIN_DEFAULT_ROUTE },
        { label: 'Sign In', path: ADMIN_LOGIN_ROUTE },
      ],
    }
  }

  for (const group of ADMIN_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.path === normalized) {
        return {
          route: normalized,
          isLogin: false,
          isNotFound: false,
          item,
          parent: null,
          breadcrumbs: [
            { label: 'Admin', path: ADMIN_DEFAULT_ROUTE },
            ...(item.id === 'dashboard'
              ? [{ label: 'Dashboard', path: item.path }]
              : [{ label: item.label, path: item.path }]),
          ],
        }
      }

      if (item.children) {
        for (const child of item.children) {
          if (child.path === normalized) {
            return {
              route: normalized,
              isLogin: false,
              isNotFound: false,
              item: child,
              parent: item,
              breadcrumbs: [
                { label: 'Admin', path: ADMIN_DEFAULT_ROUTE },
                { label: item.label, path: item.children[0].path },
                { label: child.label, path: child.path },
              ],
            }
          }
        }
      }
    }
  }

  return {
    route: normalized,
    isLogin: false,
    isNotFound: true,
    item: {
      id: 'not-found',
      label: 'Not Found',
      path: normalized,
      description: 'The requested admin route does not exist.',
    },
    parent: null,
    breadcrumbs: [
      { label: 'Admin', path: ADMIN_DEFAULT_ROUTE },
      { label: 'Not Found', path: normalized },
    ],
  }
}
