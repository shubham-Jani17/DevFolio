import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowUpRight, RotateCw } from 'lucide-react'

const REVEAL_EASE = [0.22, 1, 0.36, 1]

export default function ExperienceFlipCard({ experience, index }) {
  const [isFlipped, setIsFlipped] = useState(false)

  return (
    <motion.article
      className="exp-card-scene"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.5,
        delay: (index % 3) * 0.08,
        ease: REVEAL_EASE,
      }}
    >
      <div className={`exp-card-inner${isFlipped ? ' is-flipped' : ''}`}>
        {/* Front Face */}
        <div
          className="exp-card-face exp-card-front"
          aria-hidden={isFlipped}
        >
          <div className="exp-card-top">
            <span className="exp-duration">{experience.duration}</span>
            {experience.workMode && (
              <span className="exp-work-mode">{experience.workMode}</span>
            )}
          </div>

          <div className="exp-card-body">
            <h3 className="exp-job-title">{experience.jobTitle}</h3>
            <p className="exp-company-name">{experience.companyName}</p>
            {experience.description && (
              <p className="exp-description">{experience.description}</p>
            )}

            {experience.techStack?.length > 0 && (
              <ul className="exp-tech-list">
                {experience.techStack.map((tech) => (
                  <li key={tech} className="exp-tech-tag">
                    {tech}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="exp-card-footer">
            <button
              type="button"
              className="exp-flip-btn"
              tabIndex={isFlipped ? -1 : 0}
              aria-expanded={isFlipped}
              onClick={() => setIsFlipped(true)}
            >
              <span>View Contributions &amp; Proof</span>
              <RotateCw size={14} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Back Face */}
        <div
          className="exp-card-face exp-card-back"
          aria-hidden={!isFlipped}
        >
          <div className="exp-card-top">
            <span className="exp-back-heading">Contributions &amp; Proof</span>
            <span className="exp-back-company">{experience.companyName}</span>
          </div>

          <div className="exp-card-back-body">
            {experience.contributions?.length > 0 && (
              <div className="exp-back-group">
                <span className="exp-back-label">Key Contributions</span>
                <ul className="exp-back-list">
                  {experience.contributions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {experience.responsibilities?.length > 0 && (
              <div className="exp-back-group">
                <span className="exp-back-label">Responsibilities</span>
                <ul className="exp-back-list">
                  {experience.responsibilities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {experience.achievements?.length > 0 && (
              <div className="exp-back-group">
                <span className="exp-back-label">Achievements</span>
                <ul className="exp-back-list">
                  {experience.achievements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {experience.documents?.length > 0 && (
              <div className="exp-back-group">
                <span className="exp-back-label">Supporting Documents</span>
                <div className="exp-doc-links">
                  {experience.documents.map((doc) => (
                    <a
                      key={doc.label}
                      href={doc.href}
                      className="exp-doc-link"
                      tabIndex={isFlipped ? 0 : -1}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>{doc.label}</span>
                      <ArrowUpRight
                        size={13}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="exp-card-footer">
            <button
              type="button"
              className="exp-flip-btn"
              tabIndex={isFlipped ? 0 : -1}
              aria-expanded={isFlipped}
              onClick={() => setIsFlipped(false)}
            >
              <ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>Back</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  )
}
