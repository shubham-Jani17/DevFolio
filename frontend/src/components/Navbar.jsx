import { useEffect, useState } from 'react'
import { ChevronDown, Menu, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { navigateTo } from '../shared/navigation'

export default function Navbar() {
  const [activeNav, setActiveNav] = useState('hero')
  const [skillsOpen, setSkillsOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSkillsOpen, setMobileSkillsOpen] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSkillsOpen(false)
        setMobileOpen(false)
      }
    }
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMobileOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  const handleLinkClick = (event, section, anchor) => {
    event.preventDefault()
    setActiveNav(section)
    setSkillsOpen(false)
    setMobileOpen(false)
    navigateTo(anchor)
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a
          href="/#hero"
          className="nav-brand"
          onClick={(e) => handleLinkClick(e, 'hero', '#hero')}
        >
          Shubham Jani
        </a>

        <nav className="nav-menu" aria-label="Primary Navigation">
          <ul className="nav-links">
            <li>
              <a
                href="/#hero"
                className={activeNav === 'hero' ? 'active' : undefined}
                onClick={(e) => handleLinkClick(e, 'hero', '#hero')}
              >
                Hero
              </a>
            </li>
            <li>
              <a
                href="/#about"
                className={activeNav === 'about' ? 'active' : undefined}
                onClick={(e) => handleLinkClick(e, 'about', '#about')}
              >
                About
              </a>
            </li>
            <li>
              <a
                href="/#career"
                className={activeNav === 'career' ? 'active' : undefined}
                onClick={(e) => handleLinkClick(e, 'career', '#career')}
              >
                Career
              </a>
            </li>
            <li>
              <a
                href="/#projects"
                className={activeNav === 'projects' ? 'active' : undefined}
                onClick={(e) => handleLinkClick(e, 'projects', '#projects')}
              >
                Projects
              </a>
            </li>
            <li
              className="nav-dropdown"
              onMouseEnter={() => setSkillsOpen(true)}
              onMouseLeave={() => setSkillsOpen(false)}
            >
              <button
                type="button"
                className={`dropdown-trigger${activeNav === 'skills' ? ' active' : ''}`}
                aria-expanded={skillsOpen}
                onClick={() => setSkillsOpen((prev) => !prev)}
              >
                Skills ▾
              </button>
              {skillsOpen && (
                <ul className="dropdown-menu">
                  <li>
                    <a
                      href="/#tech-skills"
                      onClick={(e) =>
                        handleLinkClick(e, 'skills', '#tech-skills')
                      }
                    >
                      Tech Skills
                    </a>
                  </li>
                  <li>
                    <a
                      href="/#credentials"
                      onClick={(e) =>
                        handleLinkClick(e, 'skills', '#credentials')
                      }
                    >
                      Credentials
                    </a>
                  </li>
                </ul>
              )}
            </li>
            <li>
              <a
                href="/#contact"
                className={activeNav === 'contact' ? 'active' : undefined}
                onClick={(e) => handleLinkClick(e, 'contact', '#contact')}
              >
                Get in Touch
              </a>
            </li>
          </ul>
        </nav>

        <button
          type="button"
          className="nav-mobile-toggle"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-nav-menu"
            className="mobile-nav-panel"
            aria-label="Mobile Navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <ul className="mobile-nav-links">
              <li>
                <a
                  href="/#hero"
                  className={activeNav === 'hero' ? 'active' : undefined}
                  onClick={(e) => handleLinkClick(e, 'hero', '#hero')}
                >
                  Hero
                </a>
              </li>
              <li>
                <a
                  href="/#about"
                  className={activeNav === 'about' ? 'active' : undefined}
                  onClick={(e) => handleLinkClick(e, 'about', '#about')}
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="/#career"
                  className={activeNav === 'career' ? 'active' : undefined}
                  onClick={(e) => handleLinkClick(e, 'career', '#career')}
                >
                  Career
                </a>
              </li>
              <li>
                <a
                  href="/#projects"
                  className={activeNav === 'projects' ? 'active' : undefined}
                  onClick={(e) => handleLinkClick(e, 'projects', '#projects')}
                >
                  Projects
                </a>
              </li>
              <li className="mobile-nav-group">
                <button
                  type="button"
                  className={`mobile-nav-group-btn${activeNav === 'skills' ? ' active' : ''}`}
                  aria-expanded={mobileSkillsOpen}
                  onClick={() => setMobileSkillsOpen((prev) => !prev)}
                >
                  <span>Skills</span>
                  <ChevronDown
                    size={16}
                    style={{
                      transform: mobileSkillsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 160ms ease',
                    }}
                  />
                </button>
                {mobileSkillsOpen && (
                  <ul className="mobile-nav-sublinks">
                    <li>
                      <a
                        href="/#tech-skills"
                        onClick={(e) =>
                          handleLinkClick(e, 'skills', '#tech-skills')
                        }
                      >
                        Tech Skills
                      </a>
                    </li>
                    <li>
                      <a
                        href="/#credentials"
                        onClick={(e) =>
                          handleLinkClick(e, 'skills', '#credentials')
                        }
                      >
                        Credentials
                      </a>
                    </li>
                  </ul>
                )}
              </li>
              <li>
                <a
                  href="/#contact"
                  className={activeNav === 'contact' ? 'active' : undefined}
                  onClick={(e) => handleLinkClick(e, 'contact', '#contact')}
                >
                  Get in Touch
                </a>
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
