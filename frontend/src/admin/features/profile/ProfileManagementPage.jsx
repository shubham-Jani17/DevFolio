import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import {
  fetchPortfolioSectionAsync,
  getHeroContent,
  saveHeroContent,
  savePortfolioSectionAsync,
} from '../../../shared/storage/portfolioStorage'
import { isValidLinkUrl } from '../../../shared/utils/validation'
import ConfirmDialog from '../../components/dialogs/ConfirmDialog'
import ImageUploadField from '../../components/forms/ImageUploadField'
import ToastBanner from '../../components/ui/ToastBanner'

const PLATFORM_OPTIONS = [
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'github', label: 'GitHub' },
  { value: 'mail', label: 'Mail' },
  { value: 'website', label: 'Website / Other' },
]

export default function ProfileManagementPage() {
  const [toast, setToast] = useState(null)

  // Hero Section state
  const [savedHero, setSavedHero] = useState(getHeroContent)
  const [heroDraft, setHeroDraft] = useState(getHeroContent)
  const [heroErrors, setHeroErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [confirmState, setConfirmState] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetchPortfolioSectionAsync('hero', getHeroContent)
      .then((fresh) => {
        if (cancelled || !fresh) return
        setSavedHero(fresh)
        setHeroDraft(fresh)
      })
      .catch(() => {
        // Offline or auth redirect handled by apiClient
      })
    return () => {
      cancelled = true
    }
  }, [])

  const hasHeroUnsavedChanges = useMemo(
    () =>
      heroDraft.portraitSrc !== savedHero.portraitSrc ||
      heroDraft.portraitAlt !== savedHero.portraitAlt ||
      JSON.stringify(heroDraft.socialLinks) !==
        JSON.stringify(savedHero.socialLinks),
    [heroDraft, savedHero],
  )

  const validateHero = () => {
    const nextErrors = {}
    const socialErrors = {}

    heroDraft.socialLinks.forEach((link) => {
      if (!link.label.trim()) {
        socialErrors[link.id] = 'Label is required.'
      } else if (!isValidLinkUrl(link.url)) {
        socialErrors[link.id] =
          'Enter a valid URL (https://, mailto:, or #anchor).'
      }
    })

    if (Object.keys(socialErrors).length > 0) {
      nextErrors.social = socialErrors
    }

    setHeroErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSaveHero = async () => {
    if (isSaving) return
    if (!validateHero()) {
      setToast({
        type: 'error',
        message: 'Please fix the highlighted validation errors before saving.',
      })
      return
    }

    try {
      setIsSaving(true)
      const latest = getHeroContent()
      const nextToSave = {
        ...latest,
        portraitSrc: heroDraft.portraitSrc,
        portraitAlt: heroDraft.portraitAlt,
        socialLinks: heroDraft.socialLinks,
      }
      const saved = await savePortfolioSectionAsync(
        'hero',
        nextToSave,
        saveHeroContent,
      )
      setHeroDraft(saved)
      setSavedHero(saved)
      setToast({
        type: 'success',
        message: 'Hero portrait and social links saved to the public portfolio.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err?.message || 'Unable to save Hero changes to the server.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddSocialLink = () => {
    setHeroDraft((prev) => ({
      ...prev,
      socialLinks: [
        ...prev.socialLinks,
        {
          id: `social-${Date.now()}`,
          label: '',
          platform: 'website',
          url: '',
          visible: true,
        },
      ],
    }))
  }

  const updateSocialLink = (id, patch) => {
    setHeroDraft((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }))
    if (heroErrors.social?.[id]) {
      setHeroErrors((prev) => {
        const nextSocial = { ...(prev.social || {}) }
        delete nextSocial[id]
        const next = { ...prev }
        if (Object.keys(nextSocial).length === 0) {
          delete next.social
        } else {
          next.social = nextSocial
        }
        return next
      })
    }
  }

  const moveSocialLink = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= heroDraft.socialLinks.length) return
    setHeroDraft((prev) => {
      const next = [...prev.socialLinks]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)
      return { ...prev, socialLinks: next }
    })
  }

  const removeSocialLink = (id) => {
    setHeroDraft((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.filter((item) => item.id !== id),
    }))
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="adm-editor-bar">
        <div>
          <h1 className="adm-page-title">Profile</h1>
          <p className="adm-page-subtitle">
            Manage Hero section portrait media and social links.
          </p>
        </div>

        <div className="adm-editor-actions">
          {hasHeroUnsavedChanges && (
            <span className="adm-unsaved-pill">
              <span className="adm-unsaved-dot" aria-hidden="true" />
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            className="adm-btn-primary"
            disabled={!hasHeroUnsavedChanges || isSaving}
            onClick={handleSaveHero}
          >
            <Save size={14} />
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <div className="adm-form-stack">
          <div className="adm-form-card">
            <div className="adm-form-card-head">
              <h2 className="adm-form-card-title">Hero Portrait</h2>
            </div>

            <ImageUploadField
              label="Hero Portrait"
              helperText=".png, .jpeg · Max 2 MB"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              allowedTypes={['image/png', 'image/jpeg']}
              src={heroDraft.portraitSrc}
              alt={heroDraft.portraitAlt}
              onChangeSrc={(dataUrl) =>
                setHeroDraft((prev) => ({ ...prev, portraitSrc: dataUrl }))
              }
              onChangeAlt={(altText) =>
                setHeroDraft((prev) => ({ ...prev, portraitAlt: altText }))
              }
              onRequestRemove={() =>
                setConfirmState({
                  title: 'Remove hero portrait?',
                  description:
                    'This will remove the hero portrait from the public Hero section. You can upload a replacement or discard changes.',
                  confirmLabel: 'Remove Image',
                  onConfirm: () => {
                    setHeroDraft((prev) => ({ ...prev, portraitSrc: '' }))
                    setConfirmState(null)
                  },
                })
              }
            />
          </div>

          <div className="adm-form-card">
            <div className="adm-form-card-head">
              <h2 className="adm-form-card-title">Social Media Links</h2>
              <button
                type="button"
                className="adm-btn-secondary"
                onClick={handleAddSocialLink}
              >
                <Plus size={14} />
                <span>Add Link</span>
              </button>
            </div>

            {heroDraft.socialLinks.length === 0 ? (
              <p className="adm-empty-desc" style={{ textAlign: 'left' }}>
                No social links configured. Click &ldquo;Add Link&rdquo; to add
                one.
              </p>
            ) : (
              <div className="adm-social-list">
                {heroDraft.socialLinks.map((link, index) => {
                  const linkError = heroErrors.social?.[link.id]
                  return (
                    <div key={link.id} className="adm-social-item">
                      <div className="adm-social-toolbar">
                        <span className="adm-field-hint">
                          #{index + 1} · {link.visible ? 'Visible' : 'Hidden'}
                        </span>
                        <div className="adm-social-controls">
                          <button
                            type="button"
                            className="adm-icon-btn"
                            onClick={() => moveSocialLink(index, -1)}
                            disabled={index === 0}
                            aria-label="Move link up"
                            title="Move up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="adm-icon-btn"
                            onClick={() => moveSocialLink(index, 1)}
                            disabled={
                              index === heroDraft.socialLinks.length - 1
                            }
                            aria-label="Move link down"
                            title="Move down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="adm-icon-btn"
                            onClick={() =>
                              updateSocialLink(link.id, {
                                visible: !link.visible,
                              })
                            }
                            aria-label={
                              link.visible ? 'Hide link' : 'Show link'
                            }
                            title={link.visible ? 'Hide link' : 'Show link'}
                          >
                            {link.visible ? (
                              <Eye size={13} />
                            ) : (
                              <EyeOff size={13} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="adm-icon-btn"
                            onClick={() =>
                              setConfirmState({
                                title: 'Delete social link?',
                                description: `Remove "${link.label || 'Untitled link'}" from the Hero social links list?`,
                                confirmLabel: 'Delete Link',
                                onConfirm: () => {
                                  removeSocialLink(link.id)
                                  setConfirmState(null)
                                },
                              })
                            }
                            aria-label="Delete link"
                            title="Delete link"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="adm-social-row">
                        <select
                          className="adm-select"
                          value={link.platform}
                          onChange={(e) =>
                            updateSocialLink(link.id, {
                              platform: e.target.value,
                            })
                          }
                          aria-label="Social platform"
                        >
                          {PLATFORM_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          className={`adm-input ${
                            linkError ? 'has-error' : ''
                          }`}
                          value={link.label}
                          onChange={(e) =>
                            updateSocialLink(link.id, { label: e.target.value })
                          }
                          placeholder="Label (e.g. LinkedIn)"
                          aria-label="Social link label"
                        />
                      </div>

                      <input
                        type="text"
                        className={`adm-input ${linkError ? 'has-error' : ''}`}
                        value={link.url}
                        onChange={(e) =>
                          updateSocialLink(link.id, { url: e.target.value })
                        }
                        placeholder="https://... or #contact"
                        aria-label="Social link URL"
                      />

                      {linkError && (
                        <p className="adm-error-text">{linkError}</p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />
    </motion.div>
  )
}
