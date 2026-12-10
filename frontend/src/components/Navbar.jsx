import { useState } from 'react'
import { navigateTo } from '../shared/utils/navigation'

export default function Navbar() {
  const [activeNav, setActiveNav] = useState('hero')
  const [skillsOpen, setSkillsOpen] = useState(false)

  const handleLinkClick = (event, section, anchor) => {
    event.preventDefault()
    setActiveNav(section)
    setSkillsOpen(false)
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
      </div>
    </header>
  )
}
