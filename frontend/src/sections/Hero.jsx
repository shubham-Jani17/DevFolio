import { useRef } from 'react'
import { Globe, Mail } from 'lucide-react'
import { useHeroContent } from '../shared/storage/portfolioStorage'

const MAX_TILT_DEG = 3

function renderSocialIcon(platform) {
  if (platform === 'linkedin') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    )
  }

  if (platform === 'github') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2A10 10 0 0 0 8.84 21.5c.5.08.66-.23.66-.5v-1.69C6.73 19.91 6.14 18 6.14 18A2.69 2.69 0 0 0 5 16.5c-.91-.62.07-.6.07-.6a2.1 2.1 0 0 1 1.53 1.03 2.15 2.15 0 0 0 2.91.83 2.16 2.16 0 0 1 .63-1.34c-2.22-.25-4.55-1.11-4.55-4.92a3.86 3.86 0 0 1 1.03-2.69 3.58 3.58 0 0 1 .1-2.64s.84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.4.1 2.64a3.86 3.86 0 0 1 1.03 2.69c0 3.82-2.34 4.66-4.57 4.91a2.39 2.39 0 0 1 .69 1.85V21c0 .27.16.59.67.5A10 10 0 0 0 12 2Z" />
      </svg>
    )
  }

  if (platform === 'mail') {
    return <Mail size={18} strokeWidth={1.9} aria-hidden="true" />
  }

  return <Globe size={18} strokeWidth={1.9} aria-hidden="true" />
}

export default function Hero({ previewData = null }) {
  const tiltRef = useRef(null)
  const storedHero = useHeroContent()
  const hero = previewData || storedHero || {}

  const visibleLinks = (
    Array.isArray(hero.socialLinks) ? hero.socialLinks : []
  ).filter((link) => link && link.visible !== false && link.url)

  const handlePointerMove = (event) => {
    const el = tiltRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const rect = el.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5

    el.style.setProperty('--tilt-x', `${(-y * MAX_TILT_DEG * 2).toFixed(2)}deg`)
    el.style.setProperty('--tilt-y', `${(x * MAX_TILT_DEG * 2).toFixed(2)}deg`)
  }

  const handlePointerLeave = () => {
    const el = tiltRef.current
    if (!el) return
    el.style.setProperty('--tilt-x', '0deg')
    el.style.setProperty('--tilt-y', '0deg')
  }

  return (
    <section id={previewData ? undefined : 'hero'} className="hero-section">
      <div className="hero-inner">
        <div className="hero-content">
          <h1 className="hero-title">
            {hero.titleLine1 || 'software designer'}
            {hero.titleLine2 ? (
              <>
                <br />
                {hero.titleLine2}
              </>
            ) : null}
          </h1>
          {hero.subtitle ? (
            <p className="hero-subtitle">{hero.subtitle}</p>
          ) : null}

          {visibleLinks.length > 0 && (
            <div className="hero-social" aria-label="Social links">
              <span className="hero-social-label">Follow me:</span>
              <ul className="hero-social-links">
                {visibleLinks.map((link, index) => {
                  const url = String(link.url || '')
                  const isExternal =
                    url.startsWith('http://') || url.startsWith('https://')
                  return (
                    <li key={link.id || url || index}>
                      <a
                        href={url}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noreferrer' : undefined}
                        aria-label={link.label || link.platform || 'Social link'}
                        title={link.label || link.platform || 'Social link'}
                      >
                        {renderSocialIcon(link.platform)}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {(hero.ctaLabel || (hero.resumeLabel && hero.resumeUrl)) && (
            <div
              className="hero-actions"
              style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}
            >
              {hero.ctaLabel && (
                <a
                  href={
                    hero.ctaHref === '#experience'
                      ? '#career'
                      : hero.ctaHref || '#projects'
                  }
                  className="hero-btn-primary"
                >
                  {hero.ctaLabel}
                </a>
              )}
              {hero.resumeLabel && hero.resumeUrl && (
                <a
                  href={hero.resumeUrl}
                  target={
                    hero.resumeUrl.startsWith('http') ? '_blank' : undefined
                  }
                  rel={
                    hero.resumeUrl.startsWith('http') ? 'noreferrer' : undefined
                  }
                  className="hero-btn-primary"
                  style={{
                    background: 'transparent',
                    color: 'var(--ink)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {hero.resumeLabel}
                </a>
              )}
            </div>
          )}
        </div>

        {hero.portraitSrc && (
          <div
            className="hero-media"
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            <div ref={tiltRef} className="hero-tilt-wrap">
              <img
                src={hero.portraitSrc}
                alt={hero.portraitAlt || hero.name || 'Hero portrait'}
                className="hero-image"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
