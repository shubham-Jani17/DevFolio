import { useEffect, useRef, useState } from 'react'
import { Check, Send } from 'lucide-react'
import {
  submitContactMessageAsync,
  useContactSettings,
} from '../shared/storage/portfolioStorage'

const INITIAL_FORM = {
  name: '',
  email: '',
  subject: '',
  message: '',
}

const ANIMATION_DURATION_MS = 1800
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Contact({ previewData = null }) {
  const storedContactSettings = useContactSettings()
  const contactSettings = previewData || storedContactSettings || {}
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [formError, setFormError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [submitCount, setSubmitCount] = useState(0)
  const messageRef = useRef(null)

  useEffect(() => {
    if (!isSending) return undefined

    const timer = window.setTimeout(() => {
      setIsSending(false)
    }, ANIMATION_DURATION_MS)

    return () => window.clearTimeout(timer)
  }, [isSending, submitCount])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (formError) setFormError('')
  }

  const handleMessageChange = (event) => {
    handleChange(event)
    const el = messageRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSending) return

    const name = formData.name.trim()
    const email = formData.email.trim()
    const subject = formData.subject.trim()
    const message = formData.message.trim()

    if (!name || !email || !subject || !message) {
      setFormError('Please complete all required fields before sending.')
      return
    }
    if (!EMAIL_REGEX.test(email)) {
      setFormError('Please enter a valid email address.')
      return
    }

    try {
      await submitContactMessageAsync({ name, email, subject, message })
    } catch {
      setFormError('Unable to send your message right now. Please try again.')
      return
    }

    setFormError('')
    setSubmitCount((prev) => prev + 1)
    setIsSending(true)
    setFormData(INITIAL_FORM)
    if (messageRef.current) {
      messageRef.current.style.height = 'auto'
    }
  }

  const paragraphs = (
    Array.isArray(contactSettings.copyParagraphs)
      ? contactSettings.copyParagraphs
      : []
  ).filter((p) => String(p ?? '').trim())

  return (
    <section
      id={previewData ? undefined : 'contact'}
      className="page-section"
    >
      <div className="section-inner">
        <p className="section-eyebrow">
          {contactSettings.eyebrow || 'Get in Touch'}
        </p>
        <div className="contact-grid">
          <div className="contact-details">
            <h2 className="contact-say-hey">
              {contactSettings.heading || 'Say hey.'}
            </h2>

            {paragraphs.length > 0 && (
              <div className="contact-copy">
                {paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>
            )}

            {(contactSettings.email ||
              contactSettings.availability ||
              contactSettings.location) && (
              <div
                className="contact-copy"
                style={{ marginTop: 16, fontSize: '0.88rem', opacity: 0.85 }}
              >
                {contactSettings.email && (
                  <p>
                    Email:{' '}
                    <a
                      href={`mailto:${contactSettings.email}`}
                      style={{ color: 'inherit' }}
                    >
                      {contactSettings.email}
                    </a>
                  </p>
                )}
                {contactSettings.availability && (
                  <p>{contactSettings.availability}</p>
                )}
                {contactSettings.location && <p>{contactSettings.location}</p>}
              </div>
            )}
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="contact-name" className="form-label">
                Name
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                className="form-input"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-email" className="form-label">
                Email ID
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                className="form-input"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-subject" className="form-label">
                Subject
              </label>
              <input
                id="contact-subject"
                name="subject"
                type="text"
                className="form-input"
                value={formData.subject}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-message" className="form-label">
                Message
              </label>
              <textarea
                ref={messageRef}
                id="contact-message"
                name="message"
                rows={1}
                className="form-input form-textarea"
                value={formData.message}
                onChange={handleMessageChange}
                required
              />
            </div>

            {formError && (
              <p
                role="alert"
                style={{
                  margin: '0 0 10px',
                  fontSize: '0.84rem',
                  color: '#b91c1c',
                }}
              >
                {formError}
              </p>
            )}

            <div className="form-actions">
              {isSending ? (
                <div
                  key={submitCount}
                  className="letterbox-feedback"
                  role="status"
                  aria-live="polite"
                >
                  <div className="letterbox-stage" aria-hidden="true">
                    <div className="letterbox-envelope-clip">
                      <svg
                        className="letterbox-envelope"
                        width="24"
                        height="17"
                        viewBox="0 0 24 17"
                        fill="none"
                      >
                        <rect
                          x="1"
                          y="1"
                          width="22"
                          height="15"
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          fill="#ffffff"
                        />
                        <path
                          d="M2 2L12 10L22 2"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>

                    <svg
                      className="letterbox-box"
                      width="36"
                      height="32"
                      viewBox="0 0 36 32"
                      fill="none"
                    >
                      {/* Letterbox body with rounded top */}
                      <path
                        d="M5 10C5 5.02944 9.02944 1 14 1H22C26.9706 1 31 5.02944 31 10V29C31 30.1046 30.1046 31 29 31H7C5.89543 31 5 30.1046 5 29V10Z"
                        fill="#f4f4f5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />
                      {/* Mail slot opening */}
                      <rect
                        x="9"
                        y="7.5"
                        width="18"
                        height="2.5"
                        rx="1.25"
                        fill="currentColor"
                      />
                      {/* Subtle front plate detail */}
                      <rect
                        x="13"
                        y="16"
                        width="10"
                        height="6"
                        rx="1"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        opacity="0.45"
                      />
                    </svg>
                  </div>

                  <p className="letterbox-status">
                    <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                    Message dropped — thanks for reaching out.
                  </p>
                </div>
              ) : (
                <button
                  type="submit"
                  className={`contact-submit-btn${submitCount > 0 ? ' contact-submit-btn--enter' : ''}`}
                >
                  <Send size={16} strokeWidth={2} aria-hidden="true" />
                  Send Message
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
