const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export function parseYearMonth(value) {
  if (!value) return 0
  const [yearStr, monthStr] = String(value).split('-')
  const year = Number.parseInt(yearStr, 10) || 0
  const month = Number.parseInt(monthStr, 10) || 1
  return year * 12 + month
}

export function formatYearMonth(value) {
  if (!value) return ''
  const [yearStr, monthStr] = String(value).split('-')
  const year = Number.parseInt(yearStr, 10)
  if (!year) return String(value)
  if (!monthStr) return String(year)
  const monthIdx = Number.parseInt(monthStr, 10) - 1
  const monthLabel = MONTH_NAMES[monthIdx]
  return monthLabel ? `${monthLabel} ${year}` : String(year)
}

export function formatDurationRange(startDate, endDate, isPresent) {
  const startLabel = formatYearMonth(startDate)
  if (!startLabel) return ''
  if (isPresent) return `${startLabel} – Present`
  const endLabel = formatYearMonth(endDate)
  return endLabel ? `${startLabel} – ${endLabel}` : startLabel
}

export function isValidYearMonthRange(startDate, endDate, isPresent) {
  if (!startDate) return false
  if (isPresent) return true
  if (!endDate) return true
  return parseYearMonth(endDate) >= parseYearMonth(startDate)
}

/**
 * Career / Experience ordering rule:
 * Preserves existing descending startDate ordering, then createdAt descending.
 */
export function sortExperiencesDescending(items) {
  return [...items].sort((a, b) => {
    const startDiff = parseYearMonth(b.startDate) - parseYearMonth(a.startDate)
    if (startDiff !== 0) return startDiff
    const createdA = Date.parse(a.createdAt || '') || 0
    const createdB = Date.parse(b.createdAt || '') || 0
    return createdB - createdA
  })
}

/**
 * Academic Education Timeline ordering rule:
 * Ascending chronological order (oldest -> latest/current) so the rightmost
 * milestone on the horizontal About timeline is the latest or ongoing one.
 */
export function sortEducationAscending(items) {
  return [...items].sort((a, b) => {
    if (Boolean(a.isCurrent) !== Boolean(b.isCurrent)) {
      return a.isCurrent ? 1 : -1
    }
    const startDiff = parseYearMonth(a.startDate) - parseYearMonth(b.startDate)
    if (startDiff !== 0) return startDiff
    const endDiff = parseYearMonth(a.endDate) - parseYearMonth(b.endDate)
    if (endDiff !== 0) return endDiff
    const createdA = Date.parse(a.createdAt || '') || 0
    const createdB = Date.parse(b.createdAt || '') || 0
    return createdA - createdB
  })
}

/**
 * Academic Projects hierarchical ordering rule:
 * Year descending -> Semester descending -> createdAt descending.
 */
export function sortAcademicProjects(items) {
  return [...items].sort((a, b) => {
    const yearA = Number.parseInt(a.academicYear, 10) || 0
    const yearB = Number.parseInt(b.academicYear, 10) || 0
    if (yearB !== yearA) return yearB - yearA

    const semA = Number.parseInt(a.semester, 10) || 0
    const semB = Number.parseInt(b.semester, 10) || 0
    if (semB !== semA) return semB - semA

    const createdA = Date.parse(a.createdAt || '') || 0
    const createdB = Date.parse(b.createdAt || '') || 0
    return createdB - createdA
  })
}
