import { useEffect, useMemo, useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  Inbox,
  Mail,
  MailOpen,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import {
  fetchPortfolioSectionAsync,
  getContactMessages,
  getContactSettings,
  saveContactMessages,
  saveContactSettings,
  savePortfolioSectionAsync,
  useContactMessages,
} from '../../../shared/storage/portfolioStorage'
import ConfirmDialog from '../../components/dialogs/ConfirmDialog'
import ToastBanner from '../../components/ui/ToastBanner'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function formatTimestamp(iso) {
  if (!iso) return 'Unknown time'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function ContactManagementPage() {
  const [activeTab, setActiveTab] = useState('inbox')
  const messages = useContactMessages()
  const [selectedId, setSelectedId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [inboxFilter, setInboxFilter] = useState('active')

  const [savedSettings, setSavedSettings] = useState(getContactSettings)
  const [settingsDraft, setSettingsDraft] = useState(getContactSettings)

  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [confirmState, setConfirmState] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchPortfolioSectionAsync('contact-settings', getContactSettings),
      fetchPortfolioSectionAsync('contact-messages', getContactMessages),
    ])
      .then(([freshSettings]) => {
        if (cancelled || !freshSettings) return
        setSavedSettings(freshSettings)
        setSettingsDraft(freshSettings)
      })
      .catch(() => {
        // Offline or auth redirect handled by apiClient
      })
    return () => {
      cancelled = true
    }
  }, [])

  const unreadCount = useMemo(
    () => messages.filter((m) => !m.read && !m.archived).length,
    [messages],
  )

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return messages.filter((msg) => {
      if (inboxFilter === 'active' && msg.archived) return false
      if (inboxFilter === 'unread' && (msg.read || msg.archived)) return false
      if (inboxFilter === 'read' && (!msg.read || msg.archived)) return false
      if (inboxFilter === 'archived' && !msg.archived) return false
      if (!q) return true
      return (
        msg.name.toLowerCase().includes(q) ||
        msg.email.toLowerCase().includes(q) ||
        msg.subject.toLowerCase().includes(q) ||
        msg.message.toLowerCase().includes(q)
      )
    })
  }, [messages, searchQuery, inboxFilter])

  const selectedMessage = useMemo(
    () =>
      filteredMessages.find((m) => m.id === selectedId) ||
      filteredMessages[0] ||
      null,
    [filteredMessages, selectedId],
  )

  const hasUnsavedSettings = useMemo(
    () => JSON.stringify(settingsDraft) !== JSON.stringify(savedSettings),
    [settingsDraft, savedSettings],
  )

  const updateMessage = async (id, patch) => {
    const next = messages.map((m) => (m.id === id ? { ...m, ...patch } : m))
    try {
      await savePortfolioSectionAsync(
        'contact-messages',
        next,
        saveContactMessages,
      )
    } catch (err) {
      setToast({
        type: 'error',
        message: err?.message || 'Unable to update message on the server.',
      })
    }
  }

  const deleteMessage = async (id) => {
    const next = messages.filter((m) => m.id !== id)
    try {
      await savePortfolioSectionAsync(
        'contact-messages',
        next,
        saveContactMessages,
      )
      if (selectedId === id) setSelectedId(null)
      setToast({ type: 'info', message: 'Message deleted.' })
    } catch (err) {
      setToast({
        type: 'error',
        message: err?.message || 'Unable to delete message on the server.',
      })
    }
  }

  const handleSaveSettings = async () => {
    if (isSaving) return
    const nextErrors = {}
    if (!settingsDraft.heading.trim()) {
      nextErrors.heading = 'Heading is required.'
    }
    if (
      settingsDraft.email.trim() &&
      !EMAIL_REGEX.test(settingsDraft.email.trim())
    ) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setToast({
        type: 'error',
        message: 'Please fix validation errors before saving.',
      })
      return
    }

    try {
      setIsSaving(true)
      const normalizedSettings = {
        ...settingsDraft,
        heading: settingsDraft.heading.trim(),
        eyebrow: settingsDraft.eyebrow.trim(),
        email: settingsDraft.email.trim(),
        availability: settingsDraft.availability.trim(),
        location: settingsDraft.location.trim(),
        copyParagraphs: (settingsDraft.copyParagraphs || [])
          .map((p) => p.trim())
          .filter(Boolean),
      }
      const saved = await savePortfolioSectionAsync(
        'contact-settings',
        normalizedSettings,
        saveContactSettings,
      )
      setSettingsDraft(saved)
      setSavedSettings(saved)

      setErrors({})
      setToast({
        type: 'success',
        message: 'Contact settings saved.',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message: err?.message || 'Unable to save contact settings.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="adm-editor-bar">
        <div>
          <h1 className="adm-page-title">Contact Management</h1>
          <p className="adm-page-subtitle">
            Review portfolio form submissions and manage public contact details.
          </p>
        </div>

        {activeTab === 'settings' && (
          <div className="adm-editor-actions">
            {hasUnsavedSettings && (
              <span className="adm-unsaved-pill">
                <span className="adm-unsaved-dot" aria-hidden="true" />
                Unsaved changes
              </span>
            )}
            <button
              type="button"
              className="adm-btn-primary"
              disabled={!hasUnsavedSettings || isSaving}
              onClick={handleSaveSettings}
            >
              <Save size={14} />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        )}
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <div className="adm-tabs" role="tablist" aria-label="Contact sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'inbox'}
          className={`adm-tab-btn ${activeTab === 'inbox' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('inbox')}
        >
          Inbox ({unreadCount > 0 ? `${unreadCount} unread` : messages.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settings'}
          className={`adm-tab-btn ${
            activeTab === 'settings' ? 'is-active' : ''
          }`}
          onClick={() => setActiveTab('settings')}
        >
          Contact Settings
        </button>
      </div>

      {activeTab === 'inbox' ? (
        <div className="adm-split-grid">
          {/* Left: Message List */}
          <div className="adm-form-card">
            <div className="adm-toolbar">
              <div className="adm-search-wrap">
                <Search size={14} className="adm-search-icon" />
                <input
                  type="search"
                  className="adm-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sender, email, subject..."
                />
              </div>

              <select
                className="adm-select"
                style={{ width: 'auto', minWidth: 130 }}
                value={inboxFilter}
                onChange={(e) => setInboxFilter(e.target.value)}
                aria-label="Filter messages"
              >
                <option value="active">Active</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="adm-empty">
                <div className="adm-empty-icon" aria-hidden="true">
                  <Inbox size={17} />
                </div>
                <h3 className="adm-empty-title">
                  {messages.length === 0
                    ? 'No contact messages yet'
                    : 'No matching messages'}
                </h3>
                <p className="adm-empty-desc">
                  {messages.length === 0
                    ? 'Submissions sent through the public portfolio contact form will appear here.'
                    : 'Try adjusting your search query or message filter.'}
                </p>
              </div>
            ) : (
              <div className="adm-record-list">
                {filteredMessages.map((msg) => {
                  const isSelected = selectedMessage?.id === msg.id
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      className={`adm-record-card ${
                        isSelected ? 'is-editing' : ''
                      }`}
                      style={{ textAlign: 'left', cursor: 'pointer' }}
                      onClick={() => {
                        setSelectedId(msg.id)
                        if (!msg.read) {
                          updateMessage(msg.id, { read: true })
                        }
                      }}
                    >
                      <div className="adm-record-main">
                        <div className="adm-record-meta">
                          {!msg.read && (
                            <span className="adm-badge is-active">Unread</span>
                          )}
                          {msg.archived && (
                            <span className="adm-badge">Archived</span>
                          )}
                          <span className="adm-field-hint">
                            {formatTimestamp(msg.submittedAt)}
                          </span>
                        </div>
                        <h3 className="adm-record-title">{msg.subject}</h3>
                        <p className="adm-record-sub">
                          {msg.name} · {msg.email}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right: Message Details */}
          <div className="adm-form-card">
            {!selectedMessage ? (
              <div className="adm-empty">
                <div className="adm-empty-icon" aria-hidden="true">
                  <Mail size={17} />
                </div>
                <h3 className="adm-empty-title">No message selected</h3>
                <p className="adm-empty-desc">
                  Select a message from the inbox to view its full details.
                </p>
              </div>
            ) : (
              <>
                <div className="adm-form-card-head">
                  <div>
                    <h2 className="adm-form-card-title">
                      {selectedMessage.subject}
                    </h2>
                    <p className="adm-record-sub">
                      From {selectedMessage.name} (
                      <a
                        href={`mailto:${selectedMessage.email}`}
                        style={{ color: 'var(--adm-accent)' }}
                      >
                        {selectedMessage.email}
                      </a>
                      )
                    </p>
                  </div>

                  <div className="adm-social-controls">
                    <button
                      type="button"
                      className="adm-icon-btn"
                      onClick={() =>
                        updateMessage(selectedMessage.id, {
                          read: !selectedMessage.read,
                        })
                      }
                      title={
                        selectedMessage.read ? 'Mark as unread' : 'Mark as read'
                      }
                      aria-label={
                        selectedMessage.read ? 'Mark as unread' : 'Mark as read'
                      }
                    >
                      {selectedMessage.read ? (
                        <Mail size={14} />
                      ) : (
                        <MailOpen size={14} />
                      )}
                    </button>

                    <button
                      type="button"
                      className="adm-icon-btn"
                      onClick={() =>
                        updateMessage(selectedMessage.id, {
                          archived: !selectedMessage.archived,
                        })
                      }
                      title={selectedMessage.archived ? 'Unarchive' : 'Archive'}
                      aria-label={
                        selectedMessage.archived ? 'Unarchive' : 'Archive'
                      }
                    >
                      {selectedMessage.archived ? (
                        <ArchiveRestore size={14} />
                      ) : (
                        <Archive size={14} />
                      )}
                    </button>

                    <button
                      type="button"
                      className="adm-icon-btn"
                      onClick={() =>
                        setConfirmState({
                          title: 'Delete message?',
                          description: `Permanently delete "${selectedMessage.subject}" from ${selectedMessage.name}?`,
                          confirmLabel: 'Delete Message',
                          onConfirm: () => {
                            deleteMessage(selectedMessage.id)
                            setConfirmState(null)
                          },
                        })
                      }
                      title="Delete message"
                      aria-label="Delete message"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="adm-field-hint">
                  Submitted {formatTimestamp(selectedMessage.submittedAt)}
                </div>

                <div
                  style={{
                    whiteSpace: 'pre-wrap',
                    fontSize: '0.86rem',
                    lineHeight: 1.6,
                    color: 'var(--adm-text)',
                    padding: '12px',
                    borderRadius: 8,
                    background: 'var(--adm-surface-subtle)',
                    border: '1px solid var(--adm-border-subtle)',
                  }}
                >
                  {selectedMessage.message}
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="adm-split-grid">
          <div className="adm-form-card">
              <div className="adm-form-card-head">
                <h2 className="adm-form-card-title">Public Contact Copy</h2>
              </div>

              <div className="adm-field-row">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="con-eyebrow">
                    Eyebrow Label
                  </label>
                  <input
                    id="con-eyebrow"
                    type="text"
                    className="adm-input"
                    value={settingsDraft.eyebrow}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({
                        ...p,
                        eyebrow: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="con-heading">
                    Heading
                  </label>
                  <input
                    id="con-heading"
                    type="text"
                    className={`adm-input ${
                      errors.heading ? 'has-error' : ''
                    }`}
                    value={settingsDraft.heading}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({
                        ...p,
                        heading: e.target.value,
                      }))
                    }
                  />
                  {errors.heading && (
                    <p className="adm-error-text">{errors.heading}</p>
                  )}
                </div>
              </div>

              <div className="adm-field">
                <div className="adm-field-label-row">
                  <label className="adm-label">Introductory Paragraphs</label>
                  <button
                    type="button"
                    className="adm-btn-secondary"
                    onClick={() =>
                      setSettingsDraft((p) => ({
                        ...p,
                        copyParagraphs: [...(p.copyParagraphs || []), ''],
                      }))
                    }
                  >
                    <Plus size={13} />
                    <span>Add Paragraph</span>
                  </button>
                </div>

                <div className="adm-social-list">
                  {(settingsDraft.copyParagraphs || []).map((text, idx) => (
                    <div key={idx} className="adm-social-item">
                      <div className="adm-social-toolbar">
                        <span className="adm-field-hint">
                          Paragraph {idx + 1}
                        </span>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() =>
                            setSettingsDraft((p) => ({
                              ...p,
                              copyParagraphs: p.copyParagraphs.filter(
                                (_, i) => i !== idx,
                              ),
                            }))
                          }
                          aria-label="Remove paragraph"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <textarea
                        className="adm-textarea"
                        value={text}
                        onChange={(e) =>
                          setSettingsDraft((p) => ({
                            ...p,
                            copyParagraphs: p.copyParagraphs.map((v, i) =>
                              i === idx ? e.target.value : v,
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

          <div className="adm-form-card">
            <div className="adm-form-card-head">
              <h2 className="adm-form-card-title">
                Contact Information (Optional)
              </h2>
            </div>

            <div className="adm-field">
              <label className="adm-label" htmlFor="con-email">
                Public Email
              </label>
              <input
                id="con-email"
                type="email"
                className={`adm-input ${errors.email ? 'has-error' : ''}`}
                value={settingsDraft.email}
                onChange={(e) =>
                  setSettingsDraft((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="Optional public email address"
              />
              {errors.email && (
                <p className="adm-error-text">{errors.email}</p>
              )}
            </div>

            <div className="adm-field-row">
              <div className="adm-field">
                <label className="adm-label" htmlFor="con-avail">
                  Availability
                </label>
                <input
                  id="con-avail"
                  type="text"
                  className="adm-input"
                  value={settingsDraft.availability}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({
                      ...p,
                      availability: e.target.value,
                    }))
                  }
                  placeholder="Optional availability note"
                />
              </div>
              <div className="adm-field">
                <label className="adm-label" htmlFor="con-loc">
                  Location
                </label>
                <input
                  id="con-loc"
                  type="text"
                  className="adm-input"
                  value={settingsDraft.location}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({
                      ...p,
                      location: e.target.value,
                    }))
                  }
                  placeholder="Optional location"
                />
              </div>
            </div>
          </div>
        </div>
      )}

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
