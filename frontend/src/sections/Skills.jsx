import { useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import SkillLogo from '../components/SkillLogo'
import { useSkillsData } from '../shared/storage/portfolioStorage'

const PRIMARY_TABS = [
  { id: 'tech', label: 'Tech Skills' },
  { id: 'automations', label: 'Automations' },
]

const TECH_CATEGORIES = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'tools', label: 'Tools' },
]

const TAB_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1],
}

export default function Skills({
  previewData = null,
  initialPrimary = 'tech',
  initialCategory = 'frontend',
}) {
  const [activePrimary, setActivePrimary] = useState(initialPrimary)
  const [activeCategory, setActiveCategory] = useState(initialCategory)
  const [isTouchPaused, setIsTouchPaused] = useState(false)
  const storedSkills = useSkillsData()
  const skillsSource = previewData || storedSkills || {}

  const handleTabKeyDown = (event, tabs, currentId, onSelect) => {
    const currentIndex = tabs.findIndex((tab) => tab.id === currentId)
    if (currentIndex === -1) return

    let nextIndex = null
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabs.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1
    }

    if (nextIndex !== null) {
      event.preventDefault()
      onSelect(tabs[nextIndex].id)
    }
  }

  const activeCategoryLabel =
    TECH_CATEGORIES.find((cat) => cat.id === activeCategory)?.label || 'Frontend'

  const rawItems =
    activePrimary === 'tech'
      ? Array.isArray(skillsSource.tech?.[activeCategory])
        ? skillsSource.tech[activeCategory]
        : []
      : Array.isArray(skillsSource.automations)
        ? skillsSource.automations
        : []

  const currentItems = rawItems.filter((item) => item && item.visible !== false)

  const activePanelKey =
    activePrimary === 'tech' ? `tech-${activeCategory}` : 'automations'

  const emptyMessage =
    activePrimary === 'tech'
      ? `No ${activeCategoryLabel} skills added yet.`
      : 'No automation workflows added yet.'

  const emptySubtext =
    activePrimary === 'tech'
      ? `Verified ${activeCategoryLabel.toLowerCase()} capabilities will appear here once added.`
      : 'Verified automation skills and workflows will appear here once added.'

  return (
    <MotionConfig reducedMotion="user">
      <section id={previewData ? undefined : 'skills'} className="page-section">
        <div className="section-inner">
          <div className="skills-header">
            <p className="section-eyebrow">Capabilities</p>
            <h2 className="section-heading">Skills</h2>
          </div>

          {/* Primary Level: Tech Skills vs Automations */}
          <div className="skills-primary-nav-wrap">
            <div
              className="skills-primary-tablist"
              role="tablist"
              aria-label="Skills categories"
            >
              {PRIMARY_TABS.map((tab) => {
                const isSelected = activePrimary === tab.id
                return (
                  <button
                    key={tab.id}
                    id={`skills-primary-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`skills-panel-${tab.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    className={`skills-primary-tab${isSelected ? ' is-active' : ''}`}
                    onClick={() => {
                      setActivePrimary(tab.id)
                      setIsTouchPaused(false)
                    }}
                    onKeyDown={(event) =>
                      handleTabKeyDown(
                        event,
                        PRIMARY_TABS,
                        activePrimary,
                        setActivePrimary
                      )
                    }
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="skills-primary-pill"
                        className="skills-primary-pill"
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 32,
                        }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="skills-primary-tab-label">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Secondary Level: Frontend / Backend / Tools (only for Tech Skills) */}
          <AnimatePresence initial={false}>
            {activePrimary === 'tech' && (
              <motion.div
                id="tech-skills"
                key="tech-subnav"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0, transition: TAB_TRANSITION }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.18 } }}
                className="skills-secondary-nav-wrap"
              >
                <div
                  className="skills-secondary-tablist"
                  role="tablist"
                  aria-label="Tech skill domains"
                >
                  {TECH_CATEGORIES.map((category) => {
                    const isSelected = activeCategory === category.id
                    return (
                      <button
                        key={category.id}
                        id={`skills-secondary-tab-${category.id}`}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-controls={`skills-panel-${activePrimary}`}
                        tabIndex={isSelected ? 0 : -1}
                        className={`skills-secondary-tab${isSelected ? ' is-active' : ''}`}
                        onClick={() => {
                          setActiveCategory(category.id)
                          setIsTouchPaused(false)
                        }}
                        onKeyDown={(event) =>
                          handleTabKeyDown(
                            event,
                            TECH_CATEGORIES,
                            activeCategory,
                            setActiveCategory
                          )
                        }
                      >
                        <span>{category.label}</span>
                        {isSelected && (
                          <motion.span
                            layoutId="skills-secondary-underline"
                            className="skills-secondary-underline"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 34,
                            }}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Content Panel with Seamless Infinite Horizontal Marquee */}
          <div className="skills-panel-stage">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activePanelKey}
                id={`skills-panel-${activePrimary}`}
                role="tabpanel"
                aria-labelledby={
                  activePrimary === 'tech'
                    ? `skills-secondary-tab-${activeCategory}`
                    : 'skills-primary-tab-automations'
                }
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: TAB_TRANSITION }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.18 } }}
                className="skills-panel"
              >
                {currentItems.length === 0 ? (
                  <div className="section-empty-state" role="status">
                    <p className="section-empty-title">{emptyMessage}</p>
                    <p className="section-empty-subtitle">{emptySubtext}</p>
                  </div>
                ) : (
                  <div
                    className={`skills-marquee-viewport${isTouchPaused ? ' is-paused' : ''}`}
                    onTouchStart={() => setIsTouchPaused(true)}
                    onTouchEnd={() => setIsTouchPaused(false)}
                    onTouchCancel={() => setIsTouchPaused(false)}
                  >
                    <div className="skills-marquee-track">
                      <ul className="skills-marquee-group">
                        {currentItems.map((item) => (
                          <li
                            key={item.id}
                            className="skills-marquee-card"
                            tabIndex={0}
                          >
                            <span className="skills-marquee-logo">
                              {item.logoSrc ? (
                                <img
                                  src={item.logoSrc}
                                  alt={item.name}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'contain',
                                  }}
                                />
                              ) : (
                                <SkillLogo id={item.logoKey || item.id} />
                              )}
                            </span>
                            <span className="skills-marquee-name">
                              {item.name}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <ul className="skills-marquee-group" aria-hidden="true">
                        {currentItems.map((item) => (
                          <li
                            key={`dup-${item.id}`}
                            className="skills-marquee-card"
                          >
                            <span className="skills-marquee-logo">
                              {item.logoSrc ? (
                                <img
                                  src={item.logoSrc}
                                  alt={item.name}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'contain',
                                  }}
                                />
                              ) : (
                                <SkillLogo id={item.logoKey || item.id} />
                              )}
                            </span>
                            <span className="skills-marquee-name">
                              {item.name}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
