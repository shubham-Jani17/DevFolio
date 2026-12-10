import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { motion } from 'motion/react'
import SkillLogo from '../../../components/SkillLogo'
import { uploadMediaImage } from '../../../shared/api/apiClient'
import {
  fetchPortfolioSectionAsync,
  getSkillsData,
  savePortfolioSectionAsync,
  saveSkillsData,
} from '../../../shared/storage/portfolioStorage'
import ConfirmDialog from '../../components/dialogs/ConfirmDialog'
import FormFlashCardModal from '../../components/dialogs/FormFlashCardModal'
import ToastBanner from '../../components/ui/ToastBanner'

const CATEGORIES = [
  { id: 'frontend', label: 'Frontend', group: 'tech' },
  { id: 'backend', label: 'Backend', group: 'tech' },
  { id: 'tools', label: 'Tools', group: 'tech' },
  { id: 'automations', label: 'Automation', group: 'automations' },
]

const BUILTIN_LOGOS = [
  '',
  'react',
  'typescript',
  'javascript',
  'html5',
  'css3',
  'nextjs',
  'tailwind',
  'vite',
  'nodejs',
  'python',
  'express',
  'postgresql',
  'mongodb',
  'fastapi',
  'rest',
  'redis',
  'git',
  'github',
  'docker',
  'vscode',
  'figma',
  'postman',
  'linux',
  'playwright',
  'n8n',
  'zapier',
  'make',
  'gh-actions',
  'webhooks',
  'cron',
]

function getItemsForCategory(data, categoryId) {
  if (categoryId === 'automations') {
    return data.automations || []
  }
  return data.tech?.[categoryId] || []
}

function setItemsForCategory(data, categoryId, items) {
  if (categoryId === 'automations') {
    return { ...data, automations: items }
  }
  return {
    ...data,
    tech: {
      ...data.tech,
      [categoryId]: items,
    },
  }
}

export default function SkillsWorkflowManagementPage() {
  const [activeCategory, setActiveCategory] = useState('frontend')
  const [savedSnapshot, setSavedSnapshot] = useState(getSkillsData)
  const [draft, setDraft] = useState(getSkillsData)
  const [formState, setFormState] = useState(null)
  const [errors, setErrors] = useState({})
  const [searchQuery, setSearchQuery] = useState('')
  const [visibilityFilter, setVisibilityFilter] = useState('all')
  const [isSaving, setIsSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [confirmState, setConfirmState] = useState(null)
  const logoInputRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    fetchPortfolioSectionAsync('skills', getSkillsData)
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

  const currentList = useMemo(
    () => getItemsForCategory(draft, activeCategory),
    [draft, activeCategory],
  )

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return currentList.filter((item) => {
      if (visibilityFilter === 'visible' && item.visible === false) return false
      if (visibilityFilter === 'hidden' && item.visible !== false) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        (item.logoKey || '').toLowerCase().includes(q)
      )
    })
  }, [currentList, searchQuery, visibilityFilter])

  const handleCategoryChange = (catId) => {
    setActiveCategory(catId)
    setFormState(null)
    setErrors({})
  }

  const handleSave = async () => {
    if (isSaving) return
    try {
      setIsSaving(true)
      const saved = await savePortfolioSectionAsync(
        'skills',
        draft,
        saveSkillsData,
      )
      setDraft(saved)
      setSavedSnapshot(saved)
      setToast({
        type: 'success',
        message: 'Skills & Workflows saved and synced to the public marquee.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err?.message || 'Unable to save skills data to the server.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const openCreateForm = () => {
    setErrors({})
    setFormState({
      id: `skill-${Date.now()}`,
      name: '',
      category: activeCategory,
      logoKey: '',
      logoSrc: '',
      visible: true,
      isNew: true,
    })
  }

  const openEditForm = (item) => {
    setErrors({})
    setFormState({
      ...item,
      category: activeCategory,
      logoKey: item.logoKey || '',
      logoSrc: item.logoSrc || '',
      isNew: false,
    })
  }

  const handleLogoFileChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const dataUrl = await uploadMediaImage(file)
      setFormState((prev) => ({ ...prev, logoSrc: dataUrl }))
      setErrors((prev) => {
        const next = { ...prev }
        delete next.logo
        return next
      })
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        logo: err.message || 'Invalid logo image.',
      }))
    }
  }

  const submitForm = () => {
    const nextErrors = {}
    if (!formState.name.trim()) {
      nextErrors.name = 'Skill or tool name is required.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const record = {
      id: formState.id,
      name: formState.name.trim(),
      logoKey: formState.logoKey,
      logoSrc: formState.logoSrc,
      visible: formState.visible !== false,
    }

    const targetCategory = formState.category
    setDraft((prev) => {
      let nextData = prev
      if (!formState.isNew && targetCategory !== activeCategory) {
        const oldList = getItemsForCategory(prev, activeCategory).filter(
          (i) => i.id !== record.id,
        )
        nextData = setItemsForCategory(nextData, activeCategory, oldList)
      }

      const targetList = getItemsForCategory(nextData, targetCategory)
      const exists = targetList.some((i) => i.id === record.id)
      const updatedList = exists
        ? targetList.map((i) => (i.id === record.id ? record : i))
        : [...targetList, record]

      return setItemsForCategory(nextData, targetCategory, updatedList)
    })

    if (targetCategory !== activeCategory) {
      setActiveCategory(targetCategory)
    }
    setFormState(null)
    setErrors({})
    setToast({
      type: 'info',
      message: 'Skill staged. Click Save Changes to publish.',
    })
  }

  const moveItem = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= currentList.length) return
    const nextList = [...currentList]
    const [moved] = nextList.splice(index, 1)
    nextList.splice(targetIndex, 0, moved)
    setDraft((prev) => setItemsForCategory(prev, activeCategory, nextList))
  }

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === activeCategory)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="adm-editor-bar">
        <div>
          <h1 className="adm-page-title">Skills &amp; Workflow</h1>
          <p className="adm-page-subtitle">
            Manage Frontend, Backend, Tools, and Automation marquee items.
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

      <div className="adm-tabs" role="tablist" aria-label="Skill categories">
        {CATEGORIES.map((cat) => {
          const count = getItemsForCategory(draft, cat.id).length
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.id}
              className={`adm-tab-btn ${
                activeCategory === cat.id ? 'is-active' : ''
              }`}
              onClick={() => handleCategoryChange(cat.id)}
            >
              {cat.label} ({count})
            </button>
          )
        })}
      </div>

      <div className="adm-form-stack">
          <div className="adm-form-card">
            <div className="adm-form-card-head">
              <h2 className="adm-form-card-title">
                {activeCategoryMeta?.label} Items
              </h2>
              <button
                type="button"
                className="adm-btn-primary"
                onClick={openCreateForm}
              >
                <Plus size={14} />
                <span>
                  {activeCategory === 'automations'
                    ? 'Add Workflow Step'
                    : 'Add Skill'}
                </span>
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
                  placeholder="Search skills or tools..."
                />
              </div>

              <select
                className="adm-select"
                style={{ width: 'auto', minWidth: 120 }}
                value={visibilityFilter}
                onChange={(e) => setVisibilityFilter(e.target.value)}
                aria-label="Filter by visibility"
              >
                <option value="all">All Status</option>
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>

            {filteredList.length === 0 ? (
              <div className="adm-empty">
                <div className="adm-empty-icon" aria-hidden="true">
                  <Cpu size={17} />
                </div>
                <h3 className="adm-empty-title">
                  {currentList.length === 0
                    ? `No ${activeCategoryMeta?.label.toLowerCase()} items yet`
                    : 'No matching items'}
                </h3>
                <p className="adm-empty-desc">
                  {currentList.length === 0
                    ? 'Add skills or workflow tools to populate the horizontal marquee.'
                    : 'Try adjusting your search or visibility filter.'}
                </p>
              </div>
            ) : (
              <div className="adm-record-list">
                {filteredList.map((item) => {
                  const fullIndex = currentList.findIndex(
                    (i) => i.id === item.id,
                  )
                  return (
                    <div
                      key={item.id}
                      className={`adm-record-card ${
                        formState?.id === item.id ? 'is-editing' : ''
                      }`}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <div className="adm-skill-logo-box">
                          {item.logoSrc ? (
                            <img src={item.logoSrc} alt={item.name} />
                          ) : (
                            <SkillLogo id={item.logoKey || item.id} />
                          )}
                        </div>
                        <div className="adm-record-main">
                          <div className="adm-record-meta">
                            <span className="adm-pos-pill">
                              #{fullIndex + 1}
                            </span>
                            {item.visible === false && (
                              <span className="adm-badge">Hidden</span>
                            )}
                          </div>
                          <h3 className="adm-record-title">{item.name}</h3>
                        </div>
                      </div>

                      <div className="adm-social-controls">
                        <button
                          type="button"
                          className="adm-icon-btn"
                          disabled={fullIndex <= 0}
                          onClick={() => moveItem(fullIndex, -1)}
                          aria-label="Move item up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          disabled={fullIndex >= currentList.length - 1}
                          onClick={() => moveItem(fullIndex, 1)}
                          aria-label="Move item down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() =>
                            setDraft((prev) =>
                              setItemsForCategory(
                                prev,
                                activeCategory,
                                currentList.map((i) =>
                                  i.id === item.id
                                    ? { ...i, visible: i.visible === false }
                                    : i,
                                ),
                              ),
                            )
                          }
                          aria-label={
                            item.visible === false
                              ? 'Show skill'
                              : 'Hide skill'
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
                          onClick={() => openEditForm(item)}
                          aria-label="Edit skill"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() =>
                            setConfirmState({
                              title: 'Delete skill item?',
                              description: `Remove "${item.name}" from ${activeCategoryMeta?.label}?`,
                              confirmLabel: 'Delete Item',
                              onConfirm: () => {
                                setDraft((prev) =>
                                  setItemsForCategory(
                                    prev,
                                    activeCategory,
                                    currentList.filter((i) => i.id !== item.id),
                                  ),
                                )
                                if (formState?.id === item.id) {
                                  setFormState(null)
                                }
                                setConfirmState(null)
                              },
                            })
                          }
                          aria-label="Delete skill"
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
        title={formState?.isNew ? 'New Skill / Workflow' : 'Edit Skill / Workflow'}
        icon={Cpu}
        maxWidth={560}
        onClose={() => {
          setFormState(null)
          setErrors({})
        }}
      >
        {formState && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="skill-name">
                    Name
                  </label>
                  <input
                    id="skill-name"
                    type="text"
                    className={`adm-input ${errors.name ? 'has-error' : ''}`}
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g. React, Docker, n8n"
                  />
                  {errors.name && (
                    <p className="adm-error-text">{errors.name}</p>
                  )}
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="skill-cat">
                    Category
                  </label>
                  <select
                    id="skill-cat"
                    className="adm-select"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, category: e.target.value }))
                    }
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="skill-builtin">
                  Built-in Vector Logo (Optional)
                </label>
                <select
                  id="skill-builtin"
                  className="adm-select"
                  value={formState.logoKey}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, logoKey: e.target.value }))
                  }
                >
                  <option value="">None / Use uploaded logo</option>
                  {BUILTIN_LOGOS.filter(Boolean).map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adm-field">
                <label className="adm-label">Custom Logo Upload (Optional)</label>
                <div className="adm-image-box">
                  <div className="adm-skill-logo-box is-large">
                    {formState.logoSrc ? (
                      <img src={formState.logoSrc} alt={formState.name} />
                    ) : (
                      <SkillLogo id={formState.logoKey} />
                    )}
                  </div>

                  <div className="adm-image-actions">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFileChange}
                      style={{ display: 'none' }}
                    />
                    <button
                      type="button"
                      className="adm-btn-secondary"
                      onClick={() => logoInputRef.current?.click()}
                    >
                      <Upload size={14} />
                      <span>
                        {formState.logoSrc ? 'Replace Logo' : 'Upload Logo'}
                      </span>
                    </button>
                    {formState.logoSrc && (
                      <button
                        type="button"
                        className="adm-btn-ghost-danger"
                        onClick={() =>
                          setFormState((p) => ({ ...p, logoSrc: '' }))
                        }
                      >
                        <Trash2 size={14} />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
                {errors.logo && <p className="adm-error-text">{errors.logo}</p>}
              </div>

              <label className="adm-checkbox-row">
                <input
                  type="checkbox"
                  checked={formState.visible !== false}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, visible: e.target.checked }))
                  }
                />
                <span>Visible in marquee</span>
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
