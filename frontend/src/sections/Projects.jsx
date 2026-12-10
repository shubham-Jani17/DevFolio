import { useState } from 'react'
import { LayoutGroup, MotionConfig } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import AnimatedProjectCard from '../components/AnimatedProjectCard'
import { INITIAL_VISIBLE_PROJECTS } from '../data/projects'
import { navigateTo } from '../shared/utils/navigation'
import { useProjectsData } from '../shared/storage/portfolioStorage'

export default function Projects({ previewData = null }) {
  const [expandedId, setExpandedId] = useState(null)
  const storedProjects = useProjectsData()
  const rawProjects = Array.isArray(previewData || storedProjects)
    ? previewData || storedProjects
    : []
  const allProjects = rawProjects.filter((p) => p && p.visible !== false)

  const visibleProjects = allProjects.slice(0, INITIAL_VISIBLE_PROJECTS)
  const hasMore = allProjects.length > INITIAL_VISIBLE_PROJECTS

  const handleToggle = (id) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        id={previewData ? undefined : 'projects'}
        className="page-section"
      >
        <div className="section-inner">
          <div className="projects-header-row">
            <div>
              <h2 className="section-heading">Projects</h2>
            </div>
          </div>

          {visibleProjects.length === 0 ? (
            <div className="section-empty-state" role="status">
              <p className="section-empty-title">No projects published yet.</p>
              <p className="section-empty-subtitle">
                Real case studies and shipped builds will be exhibited here once
                published.
              </p>
            </div>
          ) : (
            <>
              <LayoutGroup>
                <div className="mosaic-grid">
                  {visibleProjects.map((project, index) => (
                    <AnimatedProjectCard
                      key={project.id}
                      project={project}
                      index={index}
                      isExpanded={expandedId === project.id}
                      onToggle={handleToggle}
                    />
                  ))}
                </div>
              </LayoutGroup>

              {hasMore && !previewData && (
                <div className="projects-more-row">
                  <a
                    href="/projects"
                    className="projects-more-btn"
                    onClick={(e) => {
                      e.preventDefault()
                      navigateTo('/projects')
                    }}
                  >
                    <span className="projects-more-text">View More Work</span>
                    <ArrowRight
                      size={15}
                      strokeWidth={1.8}
                      className="projects-more-icon"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </MotionConfig>
  )
}
