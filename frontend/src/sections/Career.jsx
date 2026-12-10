import { useMemo } from 'react'
import { MotionConfig } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import ExperienceFlipCard from '../components/ExperienceFlipCard'
import { sortExperiencesDescending } from '../shared/rules/orderingRules'
import { useCareerRecords } from '../shared/storage/portfolioStorage'
import { navigateTo } from '../shared/utils/navigation'

const INITIAL_VISIBLE_CAREER = 3

export default function Career({ previewRecords = null }) {
  const storedCareer = useCareerRecords()

  const sortedCareer = useMemo(() => {
    const raw = previewRecords || storedCareer
    const source = Array.isArray(raw) ? raw : []
    return sortExperiencesDescending(
      source.filter((item) => item && item.visible !== false),
    )
  }, [previewRecords, storedCareer])

  const visibleCareer = sortedCareer.slice(0, INITIAL_VISIBLE_CAREER)
  const hasMore = sortedCareer.length > INITIAL_VISIBLE_CAREER

  return (
    <MotionConfig reducedMotion="user">
      <section
        id={previewRecords ? undefined : 'career'}
        className="page-section"
      >
        <div className="section-inner">
          <p className="section-eyebrow">Journey</p>
          <h2 className="section-heading">Career</h2>

          {visibleCareer.length === 0 ? (
            <div className="section-empty-state" role="status">
              <p className="section-empty-title">
                No career records published yet.
              </p>
              <p className="section-empty-subtitle">
                Verified roles, key contributions, and supporting records will
                appear here once published.
              </p>
            </div>
          ) : (
            <>
              <div className="exp-grid">
                {visibleCareer.map((record, index) => (
                  <ExperienceFlipCard
                    key={record.id}
                    experience={record}
                    index={index}
                  />
                ))}
              </div>

              {hasMore && !previewRecords && (
                <div className="projects-more-row">
                  <a
                    href="/career"
                    className="projects-more-btn"
                    onClick={(e) => {
                      e.preventDefault()
                      navigateTo('/career')
                    }}
                  >
                    <span className="projects-more-text">
                      View All Career
                    </span>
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
