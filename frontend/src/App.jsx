import { useEffect } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import DotMatrixBg from './components/DotMatrixBg'
import Hero from './sections/Hero'
import About from './sections/About'
import Career from './sections/Career'
import Projects from './sections/Projects'
import Skills from './sections/Skills'
import Contact from './sections/Contact'
import AllProjectsPage from './pages/AllProjectsPage'
import AllCareerPage from './pages/AllCareerPage'
import AdminRouter from './admin/routes/AdminRouter'
import { apiRequest } from './shared/api/apiClient'
import {
  importAllPortfolioData,
  usePortfolioSettings,
} from './shared/storage/portfolioStorage'
import { navigateTo, useLocationState } from './shared/utils/navigation'

const PAGE_EASE = [0.22, 1, 0.36, 1]

const SECTION_COMPONENTS = {
  hero: Hero,
  about: About,
  career: Career,
  experience: Career,
  projects: Projects,
  skills: Skills,
  contact: Contact,
}

function App() {
  const { pathname, hash } = useLocationState()
  const settings = usePortfolioSettings()

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/')

  useEffect(() => {
    let cancelled = false

    async function hydrateFromBackend() {
      try {
        const payload = await apiRequest('/api/portfolio', { method: 'GET' })
        if (!cancelled && payload && typeof payload === 'object') {
          importAllPortfolioData(payload)
        }
      } catch {
        // Gracefully fall back to localStorage / portfolioContentDefaults when offline or unavailable
      }
    }

    hydrateFromBackend()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const title = settings.seo?.metaTitle || settings.general?.siteTitle
    if (title) {
      document.title = isAdminRoute ? `Admin · ${title}` : title
    }

    const description = settings.seo?.metaDescription
    if (description) {
      let meta = document.querySelector('meta[name="description"]')
      if (!meta) {
        meta = document.createElement('meta')
        meta.setAttribute('name', 'description')
        document.head.appendChild(meta)
      }
      meta.setAttribute('content', description)
    }

    const faviconUrl = settings.seo?.faviconUrl
    if (faviconUrl) {
      const iconLink = document.querySelector('link[rel="icon"]')
      if (iconLink) {
        iconLink.setAttribute('href', faviconUrl)
      }
    }
  }, [settings.seo, settings.general, isAdminRoute])

  useEffect(() => {
    if (isAdminRoute) return
    const root = document.documentElement
    const app = settings.appearance || {}
    if (app.bg) root.style.setProperty('--bg', app.bg)
    if (app.surface) root.style.setProperty('--surface', app.surface)
    if (app.border) root.style.setProperty('--border', app.border)
    if (app.ink) root.style.setProperty('--ink', app.ink)
    if (app.accent) root.style.setProperty('--accent', app.accent)
    if (app.fontFamily) document.body.style.fontFamily = app.fontFamily
  }, [settings.appearance, isAdminRoute])

  useEffect(() => {
    if (pathname === '/experience' || pathname === '/experiences') {
      navigateTo('/career', { replace: true })
    }
  }, [pathname])

  const isProjectsPage = pathname === '/projects'
  const isCareerPage = pathname === '/career'
  const isSubPage = isProjectsPage || isCareerPage

  if (isAdminRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <AdminRouter />
      </MotionConfig>
    )
  }

  const scrollToHashTarget = () => {
    if (isSubPage || !hash || hash.startsWith('#/')) return
    const targetId = hash.slice(1)
    const targetEl = document.getElementById(targetId)
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const homeSections = (settings.layout?.sections || []).filter(
    (s) => s.visible !== false && SECTION_COMPONENTS[s.id],
  )

  return (
    <MotionConfig reducedMotion={settings.animations?.reducedMotion || 'user'}>
      <Navbar />
      <div className="page-shell">
        <DotMatrixBg />
        <main>
          <AnimatePresence mode="wait" initial={false}>
            {isProjectsPage ? (
              <motion.div
                key="projects-page"
                initial={{ opacity: 0, x: 32 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.5, ease: PAGE_EASE },
                }}
                exit={{
                  opacity: 0,
                  x: -24,
                  transition: { duration: 0.3, ease: PAGE_EASE },
                }}
              >
                <AllProjectsPage />
              </motion.div>
            ) : isCareerPage ? (
              <motion.div
                key="career-page"
                initial={{ opacity: 0, x: 32 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.5, ease: PAGE_EASE },
                }}
                exit={{
                  opacity: 0,
                  x: -24,
                  transition: { duration: 0.3, ease: PAGE_EASE },
                }}
              >
                <AllCareerPage />
              </motion.div>
            ) : (
              <motion.div
                key="home-page"
                initial={{ opacity: 0, x: -32 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.5, ease: PAGE_EASE },
                }}
                exit={{
                  opacity: 0,
                  x: 24,
                  transition: { duration: 0.3, ease: PAGE_EASE },
                }}
                onAnimationComplete={scrollToHashTarget}
              >
                {homeSections.map((section) => {
                  const SectionComp = SECTION_COMPONENTS[section.id]
                  return <SectionComp key={section.id} />
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
        <Footer />
      </div>
    </MotionConfig>
  )
}

export default App
