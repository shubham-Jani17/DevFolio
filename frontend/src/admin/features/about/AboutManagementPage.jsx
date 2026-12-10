import { useEffect, useMemo, useState } from 'react'
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GraduationCap,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import {
  formatDurationRange,
  isValidYearMonthRange,
  sortEducationAscending,
} from '../../../shared/rules/orderingRules'
import {
  fetchPortfolioSectionAsync,
  getAboutContent,
  getEducationRecords,
  saveAboutContent,
  saveEducationRecords,
  savePortfolioSectionAsync,
} from '../../../shared/storage/portfolioStorage'
import ConfirmDialog from '../../components/dialogs/ConfirmDialog'
import FormFlashCardModal from '../../components/dialogs/FormFlashCardModal'
import ImageUploadField from '../../components/forms/ImageUploadField'
import ToastBanner from '../../components/ui/ToastBanner'

function createEmptyEducation() {
  return {
    id: `edu-${Date.now()}`,
    qualification: '',
    institution: '',
    startDate: '',
    endDate: '',
    isCurrent: false,
    duration: '',
    visible: true,
    createdAt: new Date().toISOString(),
  }
}

export default function AboutManagementPage() {
  const [savedSnapshot, setSavedSnapshot] = useState(getAboutContent)
  const [draft, setDraft] = useState(getAboutContent)

  const [savedEducation, setSavedEducation] = useState(getEducationRecords)
  const [educationDraft, setEducationDraft] = useState(getEducationRecords)
  const [eduForm, setEduForm] = useState(null)

  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [confirmState, setConfirmState] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchPortfolioSectionAsync('about', getAboutContent),
      fetchPortfolioSectionAsync('education', getEducationRecords),
    ])
      .then(([freshAbout, freshEdu]) => {
        if (cancelled) return
        if (freshAbout) {
          setSavedSnapshot(freshAbout)
          setDraft(freshAbout)
        }
        if (freshEdu) {
          setSavedEducation(freshEdu)
          setEducationDraft(freshEdu)
        }
      })
      .catch(() => {
        // Offline or auth redirect handled by apiClient
      })
    return () => {
      cancelled = true
    }
  }, [])

  const sortedEducation = useMemo(
    () => sortEducationAscending(educationDraft),
    [educationDraft],
  )

  const hasUnsavedChanges = useMemo(
    () =>
      JSON.stringify(draft) !== JSON.stringify(savedSnapshot) ||
      JSON.stringify(sortedEducation) !== JSON.stringify(savedEducation),
    [draft, savedSnapshot, sortedEducation, savedEducation],
  )

  const updateField = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const validate = () => {
    const nextErrors = {}
    if (!draft.heading.trim()) {
      nextErrors.heading = 'Section heading is required.'
    }
    if (!draft.educationHeading.trim()) {
      nextErrors.educationHeading = 'Education subheading is required.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) {
      setToast({
        type: 'error',
        message: 'Please fix the required fields before saving.',
      })
      return
    }

    const normalized = {
      ...draft,
      bioParagraphs: draft.bioParagraphs
        .map((p) => p.trim())
        .filter((p) => p.length > 0),
    }

    try {
      setIsSaving(true)
      const [savedAbout, nextEdu] = await Promise.all([
        savePortfolioSectionAsync('about', normalized, saveAboutContent),
        savePortfolioSectionAsync(
          'education',
          sortedEducation,
          saveEducationRecords,
        ),
      ])
      setDraft(savedAbout)
      setSavedSnapshot(savedAbout)
      setEducationDraft(nextEdu)
      setSavedEducation(nextEdu)
      setToast({
        type: 'success',
        message: 'About & Education Journey saved to the public portfolio.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err?.message || 'Unable to save changes to the server.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const addParagraph = () => {
    setDraft((prev) => ({
      ...prev,
      bioParagraphs: [...prev.bioParagraphs, ''],
    }))
  }

  const updateParagraph = (index, value) => {
    setDraft((prev) => ({
      ...prev,
      bioParagraphs: prev.bioParagraphs.map((p, i) => (i === index ? value : p)),
    }))
  }

  const moveParagraph = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= draft.bioParagraphs.length) return
    setDraft((prev) => {
      const next = [...prev.bioParagraphs]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)
      return { ...prev, bioParagraphs: next }
    })
  }

  const removeParagraph = (index) => {
    setDraft((prev) => ({
      ...prev,
      bioParagraphs: prev.bioParagraphs.filter((_, i) => i !== index),
    }))
  }

  const formatParagraphs = () => {
    const formatted = draft.bioParagraphs
      .flatMap((p) => p.split(/\n{2,}/))
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
    updateField('bioParagraphs', formatted)
    setToast({
      type: 'info',
      message: 'Biography paragraphs formatted and cleaned.',
    })
  }

  const submitEduForm = () => {
    const nextErrors = {}
    if (!eduForm.institution.trim()) {
      nextErrors.eduInstitution = 'School / University name is required.'
    }
    if (!eduForm.qualification.trim()) {
      nextErrors.eduQualification = 'Field of study is required.'
    }
    if (!eduForm.startDate) {
      nextErrors.eduStartDate = 'Start date is required for timeline ordering.'
    } else if (
      !isValidYearMonthRange(
        eduForm.startDate,
        eduForm.endDate,
        eduForm.isCurrent,
      )
    ) {
      nextErrors.eduEndDate = 'End date must be on or after start date.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...nextErrors }))
      return
    }

    const computedDuration =
      eduForm.duration.trim() ||
      formatDurationRange(eduForm.startDate, eduForm.endDate, eduForm.isCurrent)

    const record = {
      id: eduForm.id,
      institution: eduForm.institution.trim(),
      qualification: eduForm.qualification.trim(),
      startDate: eduForm.startDate,
      endDate: eduForm.isCurrent ? '' : eduForm.endDate,
      isCurrent: Boolean(eduForm.isCurrent),
      duration: computedDuration,
      visible: eduForm.visible !== false,
      createdAt: eduForm.createdAt || new Date().toISOString(),
    }

    setEducationDraft((prev) => {
      const exists = prev.some((item) => item.id === record.id)
      return exists
        ? prev.map((item) => (item.id === record.id ? record : item))
        : [...prev, record]
    })
    setEduForm(null)
    setErrors((prev) => {
      const next = { ...prev }
      delete next.eduInstitution
      delete next.eduQualification
      delete next.eduStartDate
      delete next.eduEndDate
      return next
    })
    setToast({
      type: 'info',
      message: 'Education milestone staged. Click Save Changes to publish.',
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="adm-editor-bar">
        <div>
          <h1 className="adm-page-title">About &amp; Education</h1>
          <p className="adm-page-subtitle">
            Manage section headings, biography, portrait, and education journey
            timeline.
          </p>
        </div>

        <div className="adm-editor-actions">
          {hasUnsavedChanges && (
            <span className="adm-unsaved-pill">
              <span className="adm-unsaved-dot" aria-hidden="true" />
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            className="adm-btn-primary"
            disabled={!hasUnsavedChanges || isSaving}
            onClick={handleSave}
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
            <h2 className="adm-form-card-title">Section Headings</h2>
          </div>

          <div className="adm-field-row">
            <div className="adm-field">
              <label className="adm-label" htmlFor="about-heading">
                Main Section Heading
              </label>
              <input
                id="about-heading"
                type="text"
                className={`adm-input ${errors.heading ? 'has-error' : ''}`}
                value={draft.heading}
                onChange={(e) => updateField('heading', e.target.value)}
                placeholder="About"
              />
              {errors.heading && (
                <p className="adm-error-text">{errors.heading}</p>
              )}
            </div>

            <div className="adm-field">
              <label className="adm-label" htmlFor="about-edu-heading">
                Education Timeline Heading
              </label>
              <input
                id="about-edu-heading"
                type="text"
                className={`adm-input ${
                  errors.educationHeading ? 'has-error' : ''
                }`}
                value={draft.educationHeading}
                onChange={(e) =>
                  updateField('educationHeading', e.target.value)
                }
                placeholder="Academic Progression"
              />
              {errors.educationHeading && (
                <p className="adm-error-text">{errors.educationHeading}</p>
              )}
            </div>
          </div>
        </div>

        <div className="adm-form-card">
          <div className="adm-form-card-head">
            <h2 className="adm-form-card-title">About Portrait</h2>
          </div>

          <ImageUploadField
            label="Portrait Image"
            helperText=".png, .jpeg · Max 2 MB"
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            allowedTypes={['image/png', 'image/jpeg']}
            src={draft.portraitSrc}
            alt={draft.portraitAlt}
            onChangeSrc={(dataUrl) => updateField('portraitSrc', dataUrl)}
            onChangeAlt={(altText) => updateField('portraitAlt', altText)}
            onRequestRemove={() =>
              setConfirmState({
                title: 'Remove About portrait?',
                description:
                  'This will remove the portrait image from the About section. You can upload a replacement or discard changes.',
                confirmLabel: 'Remove Image',
                onConfirm: () => {
                  updateField('portraitSrc', '')
                  setConfirmState(null)
                },
              })
            }
          />
        </div>

        <div className="adm-form-card">
          <div className="adm-form-card-head">
            <h2 className="adm-form-card-title">Biography</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              {draft.bioParagraphs.length > 0 && (
                <button
                  type="button"
                  className="adm-btn-secondary"
                  onClick={formatParagraphs}
                  title="Split double line breaks and normalize spacing"
                >
                  <AlignLeft size={14} />
                  <span>Format</span>
                </button>
              )}
              <button
                type="button"
                className="adm-btn-secondary"
                onClick={addParagraph}
              >
                <Plus size={14} />
                <span>Add Paragraph</span>
              </button>
            </div>
          </div>

          {draft.bioParagraphs.length === 0 ? (
            <p className="adm-empty-desc" style={{ textAlign: 'left' }}>
              Biography is currently empty. Add a paragraph to display your
              story in the About section.
            </p>
          ) : (
            <div className="adm-social-list">
              {draft.bioParagraphs.map((paragraph, index) => (
                <div key={index} className="adm-social-item">
                  <div className="adm-social-toolbar">
                    <span className="adm-field-hint">
                      Paragraph {index + 1}
                    </span>
                    <div className="adm-social-controls">
                      <button
                        type="button"
                        className="adm-icon-btn"
                        onClick={() => moveParagraph(index, -1)}
                        disabled={index === 0}
                        aria-label="Move paragraph up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="adm-icon-btn"
                        onClick={() => moveParagraph(index, 1)}
                        disabled={index === draft.bioParagraphs.length - 1}
                        aria-label="Move paragraph down"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="adm-icon-btn"
                        onClick={() =>
                          setConfirmState({
                            title: 'Delete biography paragraph?',
                            description: `Remove Paragraph ${index + 1} from the About biography?`,
                            confirmLabel: 'Delete Paragraph',
                            onConfirm: () => {
                              removeParagraph(index)
                              setConfirmState(null)
                            },
                          })
                        }
                        aria-label="Delete paragraph"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <textarea
                    className="adm-textarea"
                    value={paragraph}
                    onChange={(e) => updateParagraph(index, e.target.value)}
                    placeholder="Write a biography paragraph..."
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Merged Education Journey Section */}
        <div className="adm-form-card">
          <div className="adm-form-card-head">
            <h2 className="adm-form-card-title">
              Education Journey ({sortedEducation.length})
            </h2>
            <button
              type="button"
              className="adm-btn-primary"
              onClick={() => setEduForm(createEmptyEducation())}
            >
              <Plus size={14} />
              <span>Add Education</span>
            </button>
          </div>

          {sortedEducation.length === 0 ? (
            <div className="adm-empty">
              <div className="adm-empty-icon" aria-hidden="true">
                <GraduationCap size={17} />
              </div>
              <h3 className="adm-empty-title">No education milestones yet</h3>
              <p className="adm-empty-desc">
                Add your timeline, school/university name, and field of study.
                Timeline order is calculated chronologically.
              </p>
            </div>
          ) : (
            <div className="adm-record-list">
              {sortedEducation.map((item, idx) => (
                <div
                  key={item.id}
                  className={`adm-record-card ${
                    eduForm?.id === item.id ? 'is-editing' : ''
                  }`}
                >
                  <div className="adm-record-main">
                    <div className="adm-record-meta">
                      <span className="adm-pos-pill">Timeline #{idx + 1}</span>
                      {item.isCurrent && (
                        <span className="adm-badge is-active">Current</span>
                      )}
                      {item.visible === false && (
                        <span className="adm-badge">Hidden</span>
                      )}
                      <span className="adm-field-hint">{item.duration}</span>
                    </div>
                    <h3 className="adm-record-title">{item.qualification}</h3>
                    <p className="adm-record-sub">{item.institution}</p>
                  </div>

                  <div className="adm-social-controls">
                    <button
                      type="button"
                      className="adm-icon-btn"
                      onClick={() =>
                        setEducationDraft((prev) =>
                          prev.map((r) =>
                            r.id === item.id
                              ? { ...r, visible: r.visible === false }
                              : r,
                          ),
                        )
                      }
                      aria-label={
                        item.visible === false
                          ? 'Show education entry'
                          : 'Hide education entry'
                      }
                    >
                      {item.visible === false ? (
                        <EyeOff size={13} />
                      ) : (
                        <Eye size={13} />
                      )}
                    </button>
                    <button
                      type="button"
                      className="adm-icon-btn"
                      onClick={() => setEduForm({ ...item })}
                      aria-label="Edit education entry"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      className="adm-icon-btn"
                      onClick={() =>
                        setConfirmState({
                          title: 'Delete education entry?',
                          description: `Remove "${item.qualification}" at ${item.institution}?`,
                          confirmLabel: 'Delete Entry',
                          onConfirm: () => {
                            setEducationDraft((prev) =>
                              prev.filter((r) => r.id !== item.id),
                            )
                            if (eduForm?.id === item.id) setEduForm(null)
                            setConfirmState(null)
                          },
                        })
                      }
                      aria-label="Delete education entry"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>

      <FormFlashCardModal
        open={Boolean(eduForm)}
        title={
          eduForm && sortedEducation.some((r) => r.id === eduForm.id)
            ? 'Edit Education Entry'
            : 'New Education Entry'
        }
        icon={GraduationCap}
        maxWidth={600}
        onClose={() => {
          setEduForm(null)
          setErrors((prev) => {
            const next = { ...prev }
            delete next.eduInstitution
            delete next.eduQualification
            delete next.eduStartDate
            delete next.eduEndDate
            return next
          })
        }}
      >
        {eduForm && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="edu-inst">
                    School / University Name
                  </label>
                  <input
                    id="edu-inst"
                    type="text"
                    className={`adm-input ${
                      errors.eduInstitution ? 'has-error' : ''
                    }`}
                    value={eduForm.institution}
                    onChange={(e) =>
                      setEduForm((p) => ({ ...p, institution: e.target.value }))
                    }
                    placeholder="e.g. University Name"
                  />
                  {errors.eduInstitution && (
                    <p className="adm-error-text">{errors.eduInstitution}</p>
                  )}
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="edu-qual">
                    Field of Study
                  </label>
                  <input
                    id="edu-qual"
                    type="text"
                    className={`adm-input ${
                      errors.eduQualification ? 'has-error' : ''
                    }`}
                    value={eduForm.qualification}
                    onChange={(e) =>
                      setEduForm((p) => ({
                        ...p,
                        qualification: e.target.value,
                      }))
                    }
                    placeholder="e.g. B.Tech Computer Science"
                  />
                  {errors.eduQualification && (
                    <p className="adm-error-text">{errors.eduQualification}</p>
                  )}
                </div>
              </div>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="edu-start">
                    Start Date (Timeline)
                  </label>
                  <input
                    id="edu-start"
                    type="month"
                    className={`adm-input ${
                      errors.eduStartDate ? 'has-error' : ''
                    }`}
                    value={eduForm.startDate}
                    onChange={(e) =>
                      setEduForm((p) => ({ ...p, startDate: e.target.value }))
                    }
                  />
                  {errors.eduStartDate && (
                    <p className="adm-error-text">{errors.eduStartDate}</p>
                  )}
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="edu-end">
                    End Date (Timeline)
                  </label>
                  <input
                    id="edu-end"
                    type="month"
                    disabled={eduForm.isCurrent}
                    className={`adm-input ${
                      errors.eduEndDate ? 'has-error' : ''
                    }`}
                    value={eduForm.isCurrent ? '' : eduForm.endDate}
                    onChange={(e) =>
                      setEduForm((p) => ({ ...p, endDate: e.target.value }))
                    }
                  />
                  {errors.eduEndDate && (
                    <p className="adm-error-text">{errors.eduEndDate}</p>
                  )}
                </div>
              </div>

              <div className="adm-field-row">
                <label className="adm-checkbox-row">
                  <input
                    type="checkbox"
                    checked={eduForm.isCurrent}
                    onChange={(e) =>
                      setEduForm((p) => ({ ...p, isCurrent: e.target.checked }))
                    }
                  />
                  <span>Ongoing / Present</span>
                </label>

                <label className="adm-checkbox-row">
                  <input
                    type="checkbox"
                    checked={eduForm.visible !== false}
                    onChange={(e) =>
                      setEduForm((p) => ({ ...p, visible: e.target.checked }))
                    }
                  />
                  <span>Visible on public timeline</span>
                </label>
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="edu-duration">
                  Timeline Label (Optional override)
                </label>
                <input
                  id="edu-duration"
                  type="text"
                  className="adm-input"
                  value={eduForm.duration}
                  onChange={(e) =>
                    setEduForm((p) => ({ ...p, duration: e.target.value }))
                  }
                  placeholder={
                    formatDurationRange(
                      eduForm.startDate,
                      eduForm.endDate,
                      eduForm.isCurrent,
                    ) || 'Auto-formatted from dates'
                  }
                />
              </div>

              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn-secondary"
                  onClick={() => {
                    setEduForm(null)
                    setErrors((prev) => {
                      const next = { ...prev }
                      delete next.eduInstitution
                      delete next.eduQualification
                      delete next.eduStartDate
                      delete next.eduEndDate
                      return next
                    })
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="adm-btn-primary"
                  onClick={submitEduForm}
                >
                  Apply to Draft
                </button>
              </div>
          </div>
        )}
      </FormFlashCardModal>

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
