import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'

const LAYOUT_TRANSITION = {
  duration: 0.48,
  ease: [0.22, 1, 0.36, 1],
}

const DETAILS_CONTAINER_VARIANTS = {
  collapsed: {
    opacity: 0,
  },
  expanded: {
    opacity: 1,
    transition: {
      delayChildren: 0.14,
      staggerChildren: 0.045,
    },
  },
}

const DETAILS_ITEM_VARIANTS = {
  collapsed: {
    opacity: 0,
    x: 8,
  },
  expanded: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.32,
      ease: [0.22, 1, 0.36, 1],
    },
  },
}

export default function AnimatedProjectCard({
  project,
  index,
  isExpanded,
  onToggle,
}) {
  const [isClosing, setIsClosing] = useState(false)
  const [prevExpanded, setPrevExpanded] = useState(isExpanded)

  if (prevExpanded !== isExpanded) {
    setPrevExpanded(isExpanded)
    setIsClosing(prevExpanded && !isExpanded)
  }

  const keepWideLayout = isExpanded || isClosing
  const panelId = `project-panel-${project.id}`
  const indexLabel = String(index + 1).padStart(2, '0')
  const isDesktopRightEdge = index % 3 === 2
  const isTabletRightEdge = index % 2 === 1
  const desktopRow = Math.floor(index / 3) + 1
  const tabletRow = Math.floor(index / 2) + 1

  return (
    <motion.article
      layout
      transition={{ layout: LAYOUT_TRANSITION }}
      style={{
        '--desktop-row': desktopRow,
        '--tablet-row': tabletRow,
      }}
      className={`mosaic-card${keepWideLayout ? ' is-expanded' : ''}${isDesktopRightEdge ? ' is-desktop-right' : ''}${isTabletRightEdge ? ' is-tablet-right' : ''}`}
    >
      <div className="mosaic-card-layout">
        <div className="mosaic-primary-col">
          <div className="mosaic-artwork-frame">
            {project.coverImage ? (
              <img
                src={project.coverImage}
                alt={project.title}
                className="mosaic-artwork-img"
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'rgba(26, 25, 23, 0.45)',
                  fontSize: '0.82rem',
                  background: '#f4f4f5',
                }}
              >
                No preview image
              </div>
            )}
            <span className="mosaic-index-badge" aria-hidden="true">
              {indexLabel}
            </span>
          </div>

          <div className="mosaic-card-bar">
            <div className="mosaic-card-titles">
              <h3 className="mosaic-card-title">{project.title}</h3>
              {project.subtitle && (
                <p className="mosaic-card-subtitle">{project.subtitle}</p>
              )}
            </div>

            <button
              type="button"
              className="mosaic-toggle-btn"
              aria-expanded={isExpanded}
              aria-controls={panelId}
              onClick={() => onToggle(project.id)}
            >
              <span>{isExpanded ? 'Close' : 'View Details'}</span>
              <motion.span
                className="mosaic-toggle-icon"
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden="true"
              >
                <ArrowUpRight size={14} strokeWidth={2} />
              </motion.span>
            </button>
          </div>
        </div>

        <AnimatePresence
          initial={false}
          onExitComplete={() => setIsClosing(false)}
        >
          {isExpanded && (
            <motion.div
              id={panelId}
              key="details"
              initial={{ opacity: 0, width: 0 }}
              animate={{
                opacity: 1,
                width: 'auto',
                transition: LAYOUT_TRANSITION,
              }}
              exit={{
                opacity: 0,
                width: 0,
                transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
              }}
              className="mosaic-details-col"
            >
              <motion.div
                className="mosaic-details-inner"
                variants={DETAILS_CONTAINER_VARIANTS}
                initial="collapsed"
                animate="expanded"
                exit="collapsed"
              >
                <motion.div variants={DETAILS_ITEM_VARIANTS}>
                  <span className="mosaic-meta-label">Overview</span>
                  {project.description && (
                    <p className="mosaic-details-desc">{project.description}</p>
                  )}
                </motion.div>

                {project.techStack?.length > 0 && (
                  <motion.div
                    className="mosaic-meta-block"
                    variants={DETAILS_ITEM_VARIANTS}
                  >
                    <span className="mosaic-meta-label">Technologies</span>
                    <ul className="mosaic-tech-list">
                      {project.techStack.map((tech) => (
                        <li key={tech} className="mosaic-tech-tag">
                          {tech}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}

                {project.features?.length > 0 && (
                  <motion.div
                    className="mosaic-meta-block"
                    variants={DETAILS_ITEM_VARIANTS}
                  >
                    <span className="mosaic-meta-label">Key Features</span>
                    <ul className="mosaic-feature-list">
                      {project.features.map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                  </motion.div>
                )}

                {project.links?.length > 0 && (
                  <motion.div
                    className="mosaic-links-row"
                    variants={DETAILS_ITEM_VARIANTS}
                  >
                    {project.links.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        className="mosaic-link-btn"
                        target={link.external ? '_blank' : undefined}
                        rel={link.external ? 'noreferrer' : undefined}
                      >
                        {link.label}
                        <ArrowUpRight
                          size={14}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      </a>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  )
}
