import { useEffect, useMemo, useRef, useState } from 'react'
import { LayoutGroup, MotionConfig } from 'motion/react'
import { ArrowLeft, ArrowUpDown, Check, ChevronDown, Search, X } from 'lucide-react'
import AnimatedProjectCard from '../components/AnimatedProjectCard'
import { navigateTo } from '../shared/utils/navigation'
import { useProjectsData } from '../shared/storage/portfolioStorage'

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'newest', label: 'Newest to Oldest' },
  { value: 'oldest', label: 'Oldest to Newest' },
  { value: 'az', label: 'A-Z' },
  { value: 'za', label: 'Z-A' },
]

export default function AllProjectsPage() {
  const storedProjects = useProjectsData()
  const projects = useMemo(
    () =>
      (Array.isArray(storedProjects) ? storedProjects : []).filter(
        (p) => p && p.visible !== false,
      ),
    [storedProjects],
  )
  const [expandedId, setExpandedId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTech, setSelectedTech] = useState('All')
  const [sortBy, setSortBy] = useState('recommended')
  const [sortOpen, setSortOpen] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const sortRef = useRef(null)
  const techRef = useRef(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    if (!sortOpen && !techOpen) return undefined

    const handleClickOutside = (event) => {
      if (sortRef.current && !sortRef.current.contains(event.target)) {
        setSortOpen(false)
      }
      if (techRef.current && !techRef.current.contains(event.target)) {
        setTechOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSortOpen(false)
        setTechOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [sortOpen, techOpen])

  const mainTechOptions = useMemo(() => {
    const techSet = new Set()
    projects.forEach((project) => {
      const tech = project.mainTech?.trim()
      if (tech) {
        techSet.add(tech)
      }
    })
    return Array.from(techSet).sort((a, b) => a.localeCompare(b))
  }, [projects])

  const techColumns = useMemo(() => {
    const total = mainTechOptions.length
    if (total === 0) return []
    const colCount = Math.max(1, Math.ceil(total / 10))
    const perCol = Math.ceil(total / colCount)
    const cols = []
    for (let i = 0; i < total; i += perCol) {
      cols.push(mainTechOptions.slice(i, i + perCol))
    }
    return cols
  }, [mainTechOptions])

  const activeTech =
    selectedTech !== 'All' && !mainTechOptions.includes(selectedTech)
      ? 'All'
      : selectedTech

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const matches = projects.filter((project) => {
      const title = String(project.title || '').toLowerCase()
      const matchesTitle = !query || title.includes(query)
      const mainTech =
        typeof project.mainTech === 'string' ? project.mainTech.trim() : ''
      const matchesTech = activeTech === 'All' || mainTech === activeTech
      return matchesTitle && matchesTech
    })

    if (sortBy === 'recommended') {
      return matches
    }

    return [...matches].sort((a, b) => {
      if (sortBy === 'az') {
        return String(a.title || '').localeCompare(String(b.title || ''))
      }
      if (sortBy === 'za') {
        return String(b.title || '').localeCompare(String(a.title || ''))
      }
      const dateA = Date.parse(a.uploadedAt || '') || 0
      const dateB = Date.parse(b.uploadedAt || '') || 0
      return sortBy === 'oldest' ? dateA - dateB : dateB - dateA
    })
  }, [projects, searchQuery, activeTech, sortBy])

  const handleToggle = (id) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedTech('All')
    setSortBy('recommended')
    setExpandedId(null)
    setSortOpen(false)
    setTechOpen(false)
  }

  const currentSortLabel =
    SORT_OPTIONS.find((option) => option.value === sortBy)?.label || 'Sort'

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    activeTech !== 'All' ||
    sortBy !== 'recommended'

  return (
    <MotionConfig reducedMotion="user">
      <section className="page-section all-projects-page">
        <div className="section-inner">
          <a
            href="/#projects"
            className="projects-back-link"
            onClick={(e) => {
              e.preventDefault()
              navigateTo('/#projects')
            }}
          >
            <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Back to Home</span>
          </a>

          <div className="projects-header-row">
            <div>
              <h1 className="section-heading">All Projects</h1>
            </div>
          </div>

          {projects.length > 0 && (
            <div className="projects-toolbar">
              <div className="projects-controls-row">
                <div className="projects-search-group">
                  <div className="projects-search-wrap">
                    <Search
                      size={16}
                      strokeWidth={1.8}
                      className="projects-search-icon"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      className="projects-search-input"
                      placeholder="Search projects by title..."
                      aria-label="Search projects by title"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="projects-search-clear"
                        aria-label="Clear search"
                        onClick={() => setSearchQuery('')}
                      >
                        <X size={14} strokeWidth={2} aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {mainTechOptions.length > 0 && (
                    <div ref={techRef} className="projects-tech-menu-wrap">
                      <button
                        type="button"
                        className={`projects-filter-trigger${techOpen ? ' is-open' : ''}`}
                        aria-label="Filter by main tech stack"
                        aria-expanded={techOpen}
                        aria-haspopup="menu"
                        onClick={() => setTechOpen((prev) => !prev)}
                      >
                        <span>
                          {activeTech === 'All' ? 'All Tech Stacks' : activeTech}
                        </span>
                        <ChevronDown
                          size={15}
                          strokeWidth={1.8}
                          className="projects-filter-chevron"
                          aria-hidden="true"
                        />
                      </button>

                      {techOpen && (
                        <div
                          className="projects-tech-dropdown"
                          role="menu"
                          aria-label="Main tech stack options"
                        >
                          <button
                            type="button"
                            role="menuitemradio"
                            aria-checked={activeTech === 'All'}
                            className={`projects-tech-option projects-tech-option-all${activeTech === 'All' ? ' is-selected' : ''}`}
                            onClick={() => {
                              setSelectedTech('All')
                              setExpandedId(null)
                              setTechOpen(false)
                            }}
                          >
                            <span>All Tech Stacks</span>
                            {activeTech === 'All' && (
                              <Check
                                size={14}
                                strokeWidth={2}
                                aria-hidden="true"
                              />
                            )}
                          </button>

                          <div className="projects-tech-columns">
                            {techColumns.map((column, colIdx) => (
                              <div
                                key={colIdx}
                                className="projects-tech-column"
                              >
                                {column.map((tech) => {
                                  const isSelected = activeTech === tech
                                  return (
                                    <button
                                      key={tech}
                                      type="button"
                                      role="menuitemradio"
                                      aria-checked={isSelected}
                                      className={`projects-tech-option${isSelected ? ' is-selected' : ''}`}
                                      onClick={() => {
                                        setSelectedTech(tech)
                                        setExpandedId(null)
                                        setTechOpen(false)
                                      }}
                                    >
                                      <span>{tech}</span>
                                      {isSelected && (
                                        <Check
                                          size={14}
                                          strokeWidth={2}
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                  )
                                })}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div ref={sortRef} className="projects-sort-menu-wrap">
                  <button
                    type="button"
                    className={`projects-sort-icon-btn${sortOpen ? ' is-open' : ''}`}
                    aria-label={`Sort projects: ${currentSortLabel}`}
                    title={`Sort: ${currentSortLabel}`}
                    aria-expanded={sortOpen}
                    aria-haspopup="menu"
                    onClick={() => setSortOpen((prev) => !prev)}
                  >
                    <ArrowUpDown size={16} strokeWidth={1.8} aria-hidden="true" />
                  </button>

                  {sortOpen && (
                    <ul
                      className="projects-sort-dropdown"
                      role="menu"
                      aria-label="Sort projects"
                    >
                      {SORT_OPTIONS.map((option) => {
                        const isSelected = sortBy === option.value
                        return (
                          <li key={option.value} role="none">
                            <button
                              type="button"
                              role="menuitemradio"
                              aria-checked={isSelected}
                              className={`projects-sort-option${isSelected ? ' is-selected' : ''}`}
                              onClick={() => {
                                setSortBy(option.value)
                                setSortOpen(false)
                              }}
                            >
                              <span>{option.label}</span>
                              {isSelected && (
                                <Check
                                  size={14}
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {projects.length === 0 ? (
            <div className="section-empty-state" role="status">
              <p className="section-empty-title">No projects published yet.</p>
              <p className="section-empty-subtitle">
                Real case studies and shipped builds will be exhibited here once
                published.
              </p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="section-empty-state" role="status">
              <p className="section-empty-title">
                No matching projects found.
              </p>
              <p className="section-empty-subtitle">
                Try adjusting your search query or selected tech stack filter.
              </p>
              {hasActiveFilter && (
                <div>
                  <button
                    type="button"
                    className="projects-reset-btn"
                    onClick={handleResetFilters}
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </div>
          ) : (
            <LayoutGroup>
              <div className="mosaic-grid">
                {filteredProjects.map((project, index) => (
                  <AnimatedProjectCard
                    key={project.id}
                    project={project}
                    index={index}
                    isExpanded={expandedId === project.id}
                    onToggle={handleToggle}
                  />
                ))}
              </div>
            </LayoutGroup>
          )}
        </div>
      </section>
    </MotionConfig>
  )
}
