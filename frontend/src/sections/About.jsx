import { MotionConfig, motion } from 'motion/react'
import { sortEducationAscending } from '../shared/rules/orderingRules'
import {
  useAboutContent,
  useEducationRecords,
} from '../shared/storage/portfolioStorage'

const REVEAL_EASE = [0.22, 1, 0.36, 1]

export default function About({
  previewData = null,
  previewEducation = null,
}) {
  const storedAbout = useAboutContent()
  const storedEducation = useEducationRecords()
  const about = previewData || storedAbout || {}
  const rawEducationSource = previewEducation || storedEducation
  const rawEducation = Array.isArray(rawEducationSource)
    ? rawEducationSource
    : []
  const EDUCATION_MILESTONES = sortEducationAscending(
    rawEducation.filter((item) => item && item.visible !== false),
  )
  const bioParagraphs = Array.isArray(about.bioParagraphs)
    ? about.bioParagraphs.filter((p) => String(p).trim().length > 0)
    : []

  return (
    <MotionConfig reducedMotion="user">
      <section
        id={previewData ? undefined : 'about'}
        className="page-section"
      >
        <div className="section-inner">
          <p className="section-eyebrow">Overview</p>
          <h2 className="section-heading">{about.heading || 'About'}</h2>

          {/* About Me: 40% Image / 60% Biography below the section heading */}
          <div className="about-grid">
            <motion.div
              className="about-media-col"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, ease: REVEAL_EASE }}
            >
              {about.portraitSrc ? (
                <img
                  src={about.portraitSrc}
                  alt={about.portraitAlt || 'About portrait'}
                  className="about-portrait-img"
                />
              ) : (
                <div className="section-empty-state" role="status">
                  <p className="section-empty-title">No image uploaded</p>
                  <p className="section-empty-subtitle">
                    Portrait image will appear here once added.
                  </p>
                </div>
              )}
            </motion.div>

            <motion.div
              className="about-bio-col"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, delay: 0.12, ease: REVEAL_EASE }}
            >
              {bioParagraphs.length === 0 ? (
                <div className="section-empty-state" role="status">
                  <p className="section-empty-title">
                    Biography not published yet.
                  </p>
                  <p className="section-empty-subtitle">
                    Personal background and story for Shubham Jani will appear
                    here once added.
                  </p>
                </div>
              ) : (
                <div className="about-bio-paragraphs">
                  {bioParagraphs.map((paragraph, idx) => (
                    <p key={idx} className="about-bio-text">
                      {paragraph}
                    </p>
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          {/* Education Journey: Full-Width Horizontal Academic Timeline */}
          <div className="education-block">
            <div className="education-header">
              <h3 className="education-heading">
                {about.educationHeading || 'Academic Progression'}
              </h3>
            </div>

            {EDUCATION_MILESTONES.length === 0 ? (
              <div className="section-empty-state" role="status">
                <p className="section-empty-title">
                  No educational milestones published yet.
                </p>
                <p className="section-empty-subtitle">
                  Academic qualifications and timeline details will appear here
                  once added.
                </p>
              </div>
            ) : (
              <div className="timeline-wrap">
                <div className="timeline-track-base" aria-hidden="true" />
                <motion.div
                  className="timeline-track-progress"
                  aria-hidden="true"
                  initial={{ scaleX: 0, scaleY: 0 }}
                  whileInView={{ scaleX: 1, scaleY: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.85, ease: REVEAL_EASE }}
                />

                <ol
                  className="timeline-list"
                  style={{
                    '--milestone-count': EDUCATION_MILESTONES.length,
                  }}
                >
                  {EDUCATION_MILESTONES.map((item, index) => {
                    const milestoneKey =
                      item.id ||
                      `${item.duration || ''}-${item.qualification || ''}-${index}`
                    const isLatest =
                      item.isCurrent ||
                      index === EDUCATION_MILESTONES.length - 1

                    return (
                      <motion.li
                        key={milestoneKey}
                        className={`timeline-item${isLatest ? ' is-latest' : ''}`}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{
                          duration: 0.48,
                          delay: 0.25 + index * 0.12,
                          ease: REVEAL_EASE,
                        }}
                      >
                        <div className="timeline-trigger">
                          <span className="timeline-node" aria-hidden="true" />
                          <span className="timeline-duration">
                            {item.duration}
                          </span>
                        </div>

                        <div className="timeline-preview">
                          <h4 className="timeline-qualification">
                            {item.qualification}
                          </h4>
                          <p className="timeline-institution">
                            {item.institution}
                          </p>
                          {item.details && (
                            <p className="timeline-details">
                              {item.details}
                            </p>
                          )}
                        </div>
                      </motion.li>
                    )
                  })}
                </ol>
              </div>
            )}
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
