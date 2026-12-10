import { useEffect, useMemo } from 'react'
import { MotionConfig } from 'motion/react'
import { ArrowLeft } from 'lucide-react'
import ExperienceFlipCard from '../components/ExperienceFlipCard'
import { sortExperiencesDescending } from '../shared/rules/orderingRules'
import { useCareerRecords } from '../shared/storage/portfolioStorage'
import { navigateTo } from '../shared/utils/navigation'

export default function AllCareerPage() {
  const storedCareer = useCareerRecords()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const sortedCareer = useMemo(() => {
    const list = Array.isArray(storedCareer) ? storedCareer : []
    return sortExperiencesDescending(
      list.filter((item) => item && item.visible !== false),
    )
  }, [storedCareer])

  return (
    <MotionConfig reducedMotion="user">
      <section className="page-section all-projects-page">
        <div className="section-inner">
          <a
            href="/#career"
            className="projects-back-link"
            onClick={(e) => {
              e.preventDefault()
              navigateTo('/#career')
            }}
          >
            <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Back to Home</span>
          </a>

          <p className="section-eyebrow">Career Archive</p>
          <h1 className="section-heading">All Career</h1>

          {sortedCareer.length === 0 ? (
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
            <div className="exp-grid">
              {sortedCareer.map((record, index) => (
                <ExperienceFlipCard
                  key={record.id}
                  experience={record}
                  index={index}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </MotionConfig>
  )
}
