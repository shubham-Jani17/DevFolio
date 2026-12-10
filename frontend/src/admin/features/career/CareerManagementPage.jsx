import { useEffect, useMemo, useState } from 'react'
import {
  Briefcase,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import {
  formatDurationRange,
  isValidYearMonthRange,
  sortExperiencesDescending,
} from '../../../shared/rules/orderingRules'
import {
  fetchPortfolioSectionAsync,
  getCareerRecords,
  saveCareerRecords,
  savePortfolioSectionAsync,
} from '../../../shared/storage/portfolioStorage'
import ConfirmDialog from '../../components/dialogs/ConfirmDialog'
import FormFlashCardModal from '../../components/dialogs/FormFlashCardModal'
import ToastBanner from '../../components/ui/ToastBanner'

function createEmptyCareerRecord() {
  return {
    id: `career-${Date.now()}`,
    jobTitle: '',
    companyName: '',
    workMode: '',
    startDate: '',
    endDate: '',
    isPresent: false,
    duration: '',
    description: '',
    techStack: [],
    contributions: [],
    visible: true,
    createdAt: new Date().toISOString(),
  }
}

function toList(text) {
  return String(text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function toLines(text) {
  return String(text || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

export default function CareerManagementPage() {
  const [savedRecords, setSavedRecords] = useState(getCareerRecords)
  const [draft, setDraft] = useState(getCareerRecords)
  const [formState, setFormState] = useState(null)
  const [errors, setErrors] = useState({})

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isSaving, setIsSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [confirmState, setConfirmState] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetchPortfolioSectionAsync('career', getCareerRecords)
      .then((fresh) => {
        if (cancelled || !fresh) return
        setSavedRecords(fresh)
        setDraft(fresh)
      })
      .catch(() => {
        // Offline or auth redirect handled by apiClient
      })
    return () => {
      cancelled = true
    }
  }, [])

  const sortedCareer = useMemo(() => sortExperiencesDescending(draft), [draft])

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(sortedCareer) !== JSON.stringify(savedRecords),
    [sortedCareer, savedRecords],
  )

  const filteredCareer = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return sortedCareer.filter((item) => {
      if (statusFilter === 'visible' && item.visible === false) return false
      if (statusFilter === 'hidden' && item.visible !== false) return false
      if (statusFilter === 'present' && !item.isPresent) return false
      if (!q) return true
      return (
        item.jobTitle.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      )
    })
  }, [sortedCareer, searchQuery, statusFilter])

  const handleSave = async () => {
    if (isSaving) return
    try {
      setIsSaving(true)
      const saved = await savePortfolioSectionAsync(
        'career',
        sortedCareer,
        saveCareerRecords,
      )
      setDraft(saved)
      setSavedRecords(saved)
      setToast({
        type: 'success',
        message: 'Career journey saved and synced to the public portfolio.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err?.message || 'Unable to save career records to the server.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const openEditor = (record) => {
    setErrors({})
    setFormState({
      ...record,
      techInput: Array.isArray(record.techStack)
        ? record.techStack.join(', ')
        : '',
      contribInput: Array.isArray(record.contributions)
        ? record.contributions.join('\n')
        : '',
    })
  }

  const submitForm = () => {
    const nextErrors = {}
    if (!formState.jobTitle.trim()) {
      nextErrors.jobTitle = 'Role / job title is required.'
    }
    if (!formState.companyName.trim()) {
      nextErrors.companyName = 'Organization name is required.'
    }
    if (!formState.startDate) {
      nextErrors.startDate = 'Start date (YYYY-MM) is required for ordering.'
    } else if (
      !isValidYearMonthRange(
        formState.startDate,
        formState.endDate,
        formState.isPresent,
      )
    ) {
      nextErrors.endDate = 'End date must be on or after start date.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const duration =
      formState.duration.trim() ||
      formatDurationRange(
        formState.startDate,
        formState.endDate,
        formState.isPresent,
      )

    const record = {
      id: formState.id,
      jobTitle: formState.jobTitle.trim(),
      companyName: formState.companyName.trim(),
      workMode: formState.workMode.trim(),
      startDate: formState.startDate,
      endDate: formState.isPresent ? '' : formState.endDate,
      isPresent: Boolean(formState.isPresent),
      duration,
      description: formState.description.trim(),
      techStack: toList(formState.techInput),
      contributions: toLines(formState.contribInput),
      visible: formState.visible !== false,
      createdAt: formState.createdAt || new Date().toISOString(),
    }

    setDraft((prev) => {
      const exists = prev.some((item) => item.id === record.id)
      const next = exists
        ? prev.map((item) => (item.id === record.id ? record : item))
        : [...prev, record]
      return sortExperiencesDescending(next)
    })

    setFormState(null)
    setErrors({})
    setToast({
      type: 'info',
      message:
        'Career milestone staged and timeline positions recalculated. Click Save Changes to publish.',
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
          <h1 className="adm-page-title">Career Journey</h1>
          <p className="adm-page-subtitle">
            Manage career milestones with automatic descending chronological
            ordering.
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
              <h2 className="adm-form-card-title">
                Career Milestones ({sortedCareer.length})
              </h2>
              <button
                type="button"
                className="adm-btn-primary"
                onClick={() => openEditor(createEmptyCareerRecord())}
              >
                <Plus size={14} />
                <span>Add Milestone</span>
              </button>
            </div>

            <div className="adm-toolbar">
              <div className="adm-search-wrap">
                <Search size={14} className="adm-search-icon" />
                <input
                  type="search"
                  className="adm-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search role, organization, or description..."
                />
              </div>

              <select
                className="adm-select"
                style={{ width: 'auto', minWidth: 130 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter career records"
              >
                <option value="all">All Records</option>
                <option value="present">Present Only</option>
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>

            {filteredCareer.length === 0 ? (
              <div className="adm-empty">
                <div className="adm-empty-icon" aria-hidden="true">
                  <Briefcase size={17} />
                </div>
                <h3 className="adm-empty-title">
                  {sortedCareer.length === 0
                    ? 'No career milestones yet'
                    : 'No matching career milestones'}
                </h3>
                <p className="adm-empty-desc">
                  {sortedCareer.length === 0
                    ? 'Add a career milestone. Timeline positions are calculated automatically by start date (newest first).'
                    : 'Try adjusting your search query or filter.'}
                </p>
              </div>
            ) : (
              <div className="adm-record-list">
                {filteredCareer.map((item) => {
                  const posIndex = sortedCareer.findIndex(
                    (r) => r.id === item.id,
                  )
                  return (
                    <div
                      key={item.id}
                      className={`adm-record-card ${
                        formState?.id === item.id ? 'is-editing' : ''
                      }`}
                    >
                      <div className="adm-record-main">
                        <div className="adm-record-meta">
                          <span className="adm-pos-pill">
                            Position #{posIndex + 1}
                          </span>
                          {item.isPresent && (
                            <span className="adm-badge is-active">Present</span>
                          )}
                          {item.visible === false && (
                            <span className="adm-badge">Hidden</span>
                          )}
                          <span className="adm-field-hint">{item.duration}</span>
                        </div>
                        <h3 className="adm-record-title">{item.jobTitle}</h3>
                        <p className="adm-record-sub">
                          {item.companyName}
                          {item.workMode ? ` · ${item.workMode}` : ''}
                        </p>
                      </div>

                      <div className="adm-social-controls">
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() =>
                            setDraft((prev) =>
                              prev.map((r) =>
                                r.id === item.id
                                  ? { ...r, visible: r.visible === false }
                                  : r,
                              ),
                            )
                          }
                          aria-label={
                            item.visible === false
                              ? 'Show milestone'
                              : 'Hide milestone'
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
                          onClick={() => openEditor(item)}
                          aria-label="Edit career milestone"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() =>
                            setConfirmState({
                              title: 'Delete career milestone?',
                              description: `Remove "${item.jobTitle}" at ${item.companyName}? Timeline positions will recalculate automatically.`,
                              confirmLabel: 'Delete Milestone',
                              onConfirm: () => {
                                setDraft((prev) =>
                                  sortExperiencesDescending(
                                    prev.filter((r) => r.id !== item.id),
                                  ),
                                )
                                if (formState?.id === item.id) {
                                  setFormState(null)
                                }
                                setConfirmState(null)
                              },
                            })
                          }
                          aria-label="Delete career milestone"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

      </div>

      <FormFlashCardModal
        open={Boolean(formState)}
        title={
          formState && sortedCareer.some((r) => r.id === formState.id)
            ? 'Edit Career Milestone'
            : 'New Career Milestone'
        }
        icon={Briefcase}
        maxWidth={540}
        onClose={() => {
          setFormState(null)
          setErrors({})
        }}
      >
        {formState && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="car-role">
                    Role / Job Title
                  </label>
                  <input
                    id="car-role"
                    type="text"
                    className={`adm-input ${
                      errors.jobTitle ? 'has-error' : ''
                    }`}
                    value={formState.jobTitle}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, jobTitle: e.target.value }))
                    }
                    placeholder="e.g. Software Engineer"
                  />
                  {errors.jobTitle && (
                    <p className="adm-error-text">{errors.jobTitle}</p>
                  )}
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="car-org">
                    Organization
                  </label>
                  <input
                    id="car-org"
                    type="text"
                    className={`adm-input ${
                      errors.companyName ? 'has-error' : ''
                    }`}
                    value={formState.companyName}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        companyName: e.target.value,
                      }))
                    }
                    placeholder="Company or organization"
                  />
                  {errors.companyName && (
                    <p className="adm-error-text">{errors.companyName}</p>
                  )}
                </div>
              </div>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="car-mode">
                    Work Mode / Type (Optional)
                  </label>
                  <input
                    id="car-mode"
                    type="text"
                    className="adm-input"
                    value={formState.workMode}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, workMode: e.target.value }))
                    }
                    placeholder="e.g. Remote, Hybrid, Full-time"
                  />
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="car-duration">
                    Display Duration (Optional override)
                  </label>
                  <input
                    id="car-duration"
                    type="text"
                    className="adm-input"
                    value={formState.duration}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, duration: e.target.value }))
                    }
                    placeholder={
                      formatDurationRange(
                        formState.startDate,
                        formState.endDate,
                        formState.isPresent,
                      ) || 'Auto-formatted from dates'
                    }
                  />
                </div>
              </div>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="car-start">
                    Start Date (YYYY-MM)
                  </label>
                  <input
                    id="car-start"
                    type="month"
                    className={`adm-input ${
                      errors.startDate ? 'has-error' : ''
                    }`}
                    value={formState.startDate}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, startDate: e.target.value }))
                    }
                  />
                  {errors.startDate && (
                    <p className="adm-error-text">{errors.startDate}</p>
                  )}
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="car-end">
                    End Date (YYYY-MM)
                  </label>
                  <input
                    id="car-end"
                    type="month"
                    disabled={formState.isPresent}
                    className={`adm-input ${errors.endDate ? 'has-error' : ''}`}
                    value={formState.isPresent ? '' : formState.endDate}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, endDate: e.target.value }))
                    }
                  />
                  {errors.endDate && (
                    <p className="adm-error-text">{errors.endDate}</p>
                  )}
                </div>
              </div>

              <div className="adm-field-row">
                <label className="adm-checkbox-row">
                  <input
                    type="checkbox"
                    checked={formState.isPresent}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        isPresent: e.target.checked,
                      }))
                    }
                  />
                  <span>Ongoing role (Present)</span>
                </label>

                <label className="adm-checkbox-row">
                  <input
                    type="checkbox"
                    checked={formState.visible !== false}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, visible: e.target.checked }))
                    }
                  />
                  <span>Visible on public portfolio</span>
                </label>
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="car-desc">
                  Description
                </label>
                <textarea
                  id="car-desc"
                  className="adm-textarea"
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Role summary and core responsibilities"
                />
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="car-tech">
                  Tech Stack (comma-separated, optional)
                </label>
                <input
                  id="car-tech"
                  type="text"
                  className="adm-input"
                  value={formState.techInput}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, techInput: e.target.value }))
                  }
                  placeholder="React, Node.js, TypeScript"
                />
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="car-contrib">
                  Key Contributions (one per line, optional)
                </label>
                <textarea
                  id="car-contrib"
                  className="adm-textarea"
                  value={formState.contribInput}
                  onChange={(e) =>
                    setFormState((p) => ({
                      ...p,
                      contribInput: e.target.value,
                    }))
                  }
                  placeholder="Built ...&#10;Improved ..."
                />
              </div>

              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn-secondary"
                  onClick={() => {
                    setFormState(null)
                    setErrors({})
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="adm-btn-primary"
                  onClick={submitForm}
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
