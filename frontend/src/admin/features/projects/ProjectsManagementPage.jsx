import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImageOff,
  Layers,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import { MAX_PROJECTS } from '../../../data/projects'
import {
  fetchPortfolioSectionAsync,
  getProjectsData,
  savePortfolioSectionAsync,
  saveProjectsData,
} from '../../../shared/storage/portfolioStorage'
import { isValidLinkUrl } from '../../../shared/utils/validation'
import ConfirmDialog from '../../components/dialogs/ConfirmDialog'
import FormFlashCardModal from '../../components/dialogs/FormFlashCardModal'
import ImageUploadField from '../../components/forms/ImageUploadField'
import ToastBanner from '../../components/ui/ToastBanner'

function createEmptyProject() {
  return {
    id: `proj-${Date.now()}`,
    title: '',
    subtitle: '',
    category: '',
    mainTech: '',
    description: '',
    coverImage: '',
    coverAlt: '',
    techStack: [],
    features: [],
    githubUrl: '',
    liveUrl: '',
    links: [],
    visible: true,
    createdAt: new Date().toISOString(),
  }
}

function buildLinks(githubUrl, liveUrl) {
  const links = []
  if (liveUrl.trim()) {
    links.push({ label: 'Live Demo', href: liveUrl.trim(), external: true })
  }
  if (githubUrl.trim()) {
    links.push({ label: 'GitHub', href: githubUrl.trim(), external: true })
  }
  return links
}

function toCommaList(text) {
  return String(text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function toLineList(text) {
  return String(text || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

export default function ProjectsManagementPage() {
  const [savedSnapshot, setSavedSnapshot] = useState(getProjectsData)
  const [draft, setDraft] = useState(getProjectsData)
  const [formState, setFormState] = useState(null)

  const [errors, setErrors] = useState({})
  const [searchQuery, setSearchQuery] = useState('')
  const [techFilter, setTechFilter] = useState('all')
  const [visibilityFilter, setVisibilityFilter] = useState('all')
  const [isSaving, setIsSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [confirmState, setConfirmState] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetchPortfolioSectionAsync('projects', getProjectsData)
      .then((fresh) => {
        if (cancelled || !fresh) return
        setSavedSnapshot(fresh)
        setDraft(fresh)
      })
      .catch(() => {
        // Offline or auth redirect handled by apiClient
      })
    return () => {
      cancelled = true
    }
  }, [])

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedSnapshot),
    [draft, savedSnapshot],
  )

  const techOptions = useMemo(() => {
    const set = new Set()
    draft.forEach((p) => {
      if (p.mainTech?.trim()) set.add(p.mainTech.trim())
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [draft])

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return draft.filter((p) => {
      if (visibilityFilter === 'visible' && p.visible === false) return false
      if (visibilityFilter === 'hidden' && p.visible !== false) return false
      if (techFilter !== 'all' && p.mainTech?.trim() !== techFilter) return false
      if (!q) return true
      return (
        p.title.toLowerCase().includes(q) ||
        (p.subtitle || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.mainTech || '').toLowerCase().includes(q)
      )
    })
  }, [draft, searchQuery, techFilter, visibilityFilter])

  const handleSave = async () => {
    if (isSaving) return
    try {
      setIsSaving(true)
      const saved = await savePortfolioSectionAsync(
        'projects',
        draft,
        saveProjectsData,
      )
      setDraft(saved)
      setSavedSnapshot(saved)
      setToast({
        type: 'success',
        message: 'Projects saved and synced to the public portfolio.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err?.message || 'Unable to save projects to the server.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const openEditor = (project) => {
    setErrors({})
    setFormState({
      ...project,
      techInput: Array.isArray(project.techStack)
        ? project.techStack.join(', ')
        : '',
      featuresInput: Array.isArray(project.features)
        ? project.features.join('\n')
        : '',
      githubUrl:
        project.githubUrl ||
        project.links?.find((l) => l.label === 'GitHub')?.href ||
        '',
      liveUrl:
        project.liveUrl ||
        project.links?.find((l) => l.label === 'Live Demo')?.href ||
        '',
    })
  }

  const submitForm = () => {
    const nextErrors = {}
    if (!formState.title.trim()) {
      nextErrors.title = 'Project title is required.'
    }
    if (formState.githubUrl.trim() && !isValidLinkUrl(formState.githubUrl)) {
      nextErrors.githubUrl = 'Enter a valid GitHub URL.'
    }
    if (formState.liveUrl.trim() && !isValidLinkUrl(formState.liveUrl)) {
      nextErrors.liveUrl = 'Enter a valid live demo URL.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const record = {
      id: formState.id,
      title: formState.title.trim(),
      subtitle: formState.subtitle.trim(),
      category: formState.category.trim(),
      mainTech: formState.mainTech.trim(),
      description: formState.description.trim(),
      coverImage: formState.coverImage || '',
      coverAlt: formState.coverAlt || '',
      techStack: toCommaList(formState.techInput),
      features: toLineList(formState.featuresInput),
      githubUrl: formState.githubUrl.trim(),
      liveUrl: formState.liveUrl.trim(),
      links: buildLinks(formState.githubUrl, formState.liveUrl),
      visible: formState.visible !== false,
      createdAt: formState.createdAt || new Date().toISOString(),
    }

    setDraft((prev) => {
      const exists = prev.some((p) => p.id === record.id)
      return exists
        ? prev.map((p) => (p.id === record.id ? record : p))
        : [...prev, record]
    })
    setFormState(null)
    setErrors({})
    setToast({
      type: 'info',
      message: 'Project staged. Click Save Changes to publish.',
    })
  }

  const moveProject = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= draft.length) return
    setDraft((prev) => {
      const next = [...prev]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)
      return next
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
          <h1 className="adm-page-title">Projects Management</h1>
          <p className="adm-page-subtitle">
            Manage portfolio projects ({draft.length} / {MAX_PROJECTS} home
            showcase slots). Academic projects are managed separately.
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
                Projects Table ({draft.length})
              </h2>
              <button
                type="button"
                className="adm-btn-primary"
                onClick={() => openEditor(createEmptyProject())}
              >
                <Plus size={14} />
                <span>Add Project</span>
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
                  placeholder="Search title, category, or technology..."
                />
              </div>

              <select
                className="adm-select"
                style={{ width: 'auto', minWidth: 120 }}
                value={techFilter}
                onChange={(e) => setTechFilter(e.target.value)}
                aria-label="Filter by main technology"
              >
                <option value="all">All Tech</option>
                {techOptions.map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>

              <select
                className="adm-select"
                style={{ width: 'auto', minWidth: 110 }}
                value={visibilityFilter}
                onChange={(e) => setVisibilityFilter(e.target.value)}
                aria-label="Filter by visibility"
              >
                <option value="all">All Status</option>
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="adm-empty">
                <div className="adm-empty-icon" aria-hidden="true">
                  <Layers size={17} />
                </div>
                <h3 className="adm-empty-title">
                  {draft.length === 0
                    ? 'No projects added yet'
                    : 'No matching projects'}
                </h3>
                <p className="adm-empty-desc">
                  {draft.length === 0
                    ? 'Create your first project to populate the portfolio showcase and live card preview.'
                    : 'Try adjusting your search query or filters.'}
                </p>
              </div>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Project</th>
                      <th>Tech</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProjects.map((project) => {
                      const fullIndex = draft.findIndex(
                        (p) => p.id === project.id,
                      )
                      return (
                        <tr
                          key={project.id}
                          className={
                            formState?.id === project.id ? 'is-selected' : ''
                          }
                        >
                          <td>
                            <div className="adm-social-controls">
                              <span className="adm-pos-pill">
                                #{fullIndex + 1}
                              </span>
                              <button
                                type="button"
                                className="adm-icon-btn"
                                disabled={fullIndex <= 0}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  moveProject(fullIndex, -1)
                                }}
                                aria-label="Move project up"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                className="adm-icon-btn"
                                disabled={fullIndex >= draft.length - 1}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  moveProject(fullIndex, 1)
                                }}
                                aria-label="Move project down"
                              >
                                <ArrowDown size={12} />
                              </button>
                            </div>
                          </td>

                          <td>
                            <div className="adm-table-project">
                              <div className="adm-table-thumb">
                                {project.coverImage ? (
                                  <img
                                    src={project.coverImage}
                                    alt={project.title}
                                  />
                                ) : (
                                  <ImageOff size={13} />
                                )}
                              </div>
                              <div>
                                <div className="adm-record-title">
                                  {project.title}
                                </div>
                                {project.subtitle && (
                                  <div className="adm-record-sub">
                                    {project.subtitle}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="adm-badge">
                              {project.mainTech || project.category || '—'}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`adm-badge ${
                                project.visible !== false ? 'is-active' : ''
                              }`}
                            >
                              {project.visible !== false ? 'Visible' : 'Hidden'}
                            </span>
                          </td>

                          <td>
                            <div
                              className="adm-social-controls"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className="adm-icon-btn"
                                onClick={() =>
                                  setDraft((prev) =>
                                    prev.map((p) =>
                                      p.id === project.id
                                        ? { ...p, visible: p.visible === false }
                                        : p,
                                    ),
                                  )
                                }
                                aria-label={
                                  project.visible === false
                                    ? 'Show project'
                                    : 'Hide project'
                                }
                              >
                                {project.visible === false ? (
                                  <EyeOff size={13} />
                                ) : (
                                  <Eye size={13} />
                                )}
                              </button>
                              <button
                                type="button"
                                className="adm-icon-btn"
                                onClick={() => openEditor(project)}
                                aria-label="Edit project"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                className="adm-icon-btn"
                                onClick={() =>
                                  setConfirmState({
                                    title: 'Delete project?',
                                    description: `Remove "${project.title}" from your portfolio projects?`,
                                    confirmLabel: 'Delete Project',
                                    onConfirm: () => {
                                      setDraft((prev) =>
                                        prev.filter((p) => p.id !== project.id),
                                      )
                                      if (formState?.id === project.id) {
                                        setFormState(null)
                                      }
                                      setConfirmState(null)
                                    },
                                  })
                                }
                                aria-label="Delete project"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

      </div>

      <FormFlashCardModal
        open={Boolean(formState)}
        title={
          formState && draft.some((p) => p.id === formState.id)
            ? 'Edit Project'
            : 'New Project'
        }
        icon={Layers}
        maxWidth={560}
        onClose={() => {
          setFormState(null)
          setErrors({})
        }}
      >
        {formState && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="proj-title">
                    Project Title
                  </label>
                  <input
                    id="proj-title"
                    type="text"
                    className={`adm-input ${errors.title ? 'has-error' : ''}`}
                    value={formState.title}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="Project title"
                  />
                  {errors.title && (
                    <p className="adm-error-text">{errors.title}</p>
                  )}
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="proj-sub">
                    Subtitle / Tagline
                  </label>
                  <input
                    id="proj-sub"
                    type="text"
                    className="adm-input"
                    value={formState.subtitle}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, subtitle: e.target.value }))
                    }
                    placeholder="Short subtitle on card"
                  />
                </div>
              </div>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="proj-cat">
                    Category
                  </label>
                  <input
                    id="proj-cat"
                    type="text"
                    className="adm-input"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, category: e.target.value }))
                    }
                    placeholder="e.g. Web Application"
                  />
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="proj-main-tech">
                    Primary Technology (Filter key)
                  </label>
                  <input
                    id="proj-main-tech"
                    type="text"
                    className="adm-input"
                    value={formState.mainTech}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, mainTech: e.target.value }))
                    }
                    placeholder="e.g. React, Python, TypeScript"
                  />
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="proj-desc">
                  Description
                </label>
                <textarea
                  id="proj-desc"
                  className="adm-textarea"
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Overview shown when the project card is expanded"
                />
              </div>

              <ImageUploadField
                label="Cover Image"
                helperText="Max 2 MB"
                src={formState.coverImage}
                alt={formState.coverAlt}
                onChangeSrc={(dataUrl) =>
                  setFormState((p) => ({ ...p, coverImage: dataUrl }))
                }
                onChangeAlt={(altText) =>
                  setFormState((p) => ({ ...p, coverAlt: altText }))
                }
                onRequestRemove={() =>
                  setFormState((p) => ({
                    ...p,
                    coverImage: '',
                    coverAlt: '',
                  }))
                }
              />

              <div className="adm-field">
                <label className="adm-label" htmlFor="proj-stack">
                  Technology Stack (comma-separated)
                </label>
                <input
                  id="proj-stack"
                  type="text"
                  className="adm-input"
                  value={formState.techInput}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, techInput: e.target.value }))
                  }
                  placeholder="React, Vite, Motion, CSS"
                />
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="proj-features">
                  Key Features (one per line, optional)
                </label>
                <textarea
                  id="proj-features"
                  className="adm-textarea"
                  value={formState.featuresInput}
                  onChange={(e) =>
                    setFormState((p) => ({
                      ...p,
                      featuresInput: e.target.value,
                    }))
                  }
                  placeholder="Feature 1&#10;Feature 2"
                />
              </div>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="proj-gh">
                    GitHub URL (Optional)
                  </label>
                  <input
                    id="proj-gh"
                    type="text"
                    className={`adm-input ${
                      errors.githubUrl ? 'has-error' : ''
                    }`}
                    value={formState.githubUrl}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, githubUrl: e.target.value }))
                    }
                    placeholder="https://github.com/..."
                  />
                  {errors.githubUrl && (
                    <p className="adm-error-text">{errors.githubUrl}</p>
                  )}
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="proj-live">
                    Live Demo URL (Optional)
                  </label>
                  <input
                    id="proj-live"
                    type="text"
                    className={`adm-input ${errors.liveUrl ? 'has-error' : ''}`}
                    value={formState.liveUrl}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, liveUrl: e.target.value }))
                    }
                    placeholder="https://..."
                  />
                  {errors.liveUrl && (
                    <p className="adm-error-text">{errors.liveUrl}</p>
                  )}
                </div>
              </div>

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
