import { useEffect, useState } from 'react'
import { PROJECTS } from '../../data/projects'
import {
  checkAdminSession,
  fetchFullPortfolio,
  fetchPortfolioResource,
  isApiConfigured,
  loginAdminRequest,
  logoutAdminRequest,
  postContactMessage,
  requestPasswordResetOtp,
  savePortfolioResource,
  updateAdminCredentialsRequest,
  verifyCurrentPasswordRequest,
  verifyPasswordResetOtp,
} from '../api/apiClient'
import {
  ABOUT_DEFAULTS,
  CONTACT_DEFAULTS,
  HERO_DEFAULTS,
  SETTINGS_DEFAULTS,
} from '../data/portfolioContentDefaults'
import {
  sortAcademicProjects,
  sortEducationAscending,
  sortExperiencesDescending,
} from '../rules/orderingRules'

const HERO_STORAGE_KEY = 'devfolio_hero_content_v1'
const ABOUT_STORAGE_KEY = 'devfolio_about_content_v1'
const EDUCATION_STORAGE_KEY = 'devfolio_education_records_v1'
const ACADEMIC_PROJECTS_STORAGE_KEY = 'devfolio_academic_projects_v1'
const CAREER_STORAGE_KEY = 'devfolio_career_records_v1'
const SKILLS_STORAGE_KEY = 'devfolio_skills_data_v1'
const PROJECTS_STORAGE_KEY = 'devfolio_projects_data_v1'
const CONTACT_SETTINGS_KEY = 'devfolio_contact_settings_v1'
const CONTACT_MESSAGES_KEY = 'devfolio_contact_messages_v1'
const PORTFOLIO_SETTINGS_KEY = 'devfolio_portfolio_settings_v1'
const ADMIN_CREDENTIALS_KEY = 'devfolio_admin_credentials_v1'
const CONTENT_EVENT = 'devfolio:content-updated'

const EMPTY_SKILLS_DATA = {
  tech: {
    frontend: [],
    backend: [],
    tools: [],
  },
  automations: [],
}

/**
 * In-memory cache populated by hydratePortfolioFromApi() and section saves.
 * Ensures immediate reactivity across hooks and reduces localStorage dependency.
 */
const memoryCache = {
  hero: undefined,
  about: undefined,
  education: undefined,
  academicProjects: undefined,
  career: undefined,
  skills: undefined,
  projects: undefined,
  contactSettings: undefined,
  contactMessages: undefined,
  settings: undefined,
}

let hasHydratedFromApi = false
let hydrationPromise = null

function readStoredJson(key) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeStoredJson(key, value, { dispatch = true } = {}) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota / privacy mode errors when memory cache is active
  }
  if (dispatch) {
    window.dispatchEvent(new CustomEvent(CONTENT_EVENT, { detail: { key } }))
  }
}

function normalizeHero(stored) {
  if (!stored || typeof stored !== 'object') {
    return {
      ...HERO_DEFAULTS,
      socialLinks: HERO_DEFAULTS.socialLinks.map((item) => ({ ...item })),
    }
  }
  return {
    ...HERO_DEFAULTS,
    ...stored,
    socialLinks: Array.isArray(stored.socialLinks)
      ? stored.socialLinks.map((item) => ({ ...item }))
      : HERO_DEFAULTS.socialLinks.map((item) => ({ ...item })),
  }
}

function normalizeAbout(stored) {
  if (!stored || typeof stored !== 'object') {
    return {
      ...ABOUT_DEFAULTS,
      bioParagraphs: [...ABOUT_DEFAULTS.bioParagraphs],
    }
  }
  return {
    ...ABOUT_DEFAULTS,
    ...stored,
    bioParagraphs: Array.isArray(stored.bioParagraphs)
      ? [...stored.bioParagraphs]
      : [...ABOUT_DEFAULTS.bioParagraphs],
  }
}

function normalizeSkills(stored) {
  if (!stored || typeof stored !== 'object') {
    return {
      tech: { frontend: [], backend: [], tools: [] },
      automations: [],
    }
  }
  return {
    tech: {
      frontend: Array.isArray(stored.tech?.frontend)
        ? [...stored.tech.frontend]
        : [],
      backend: Array.isArray(stored.tech?.backend)
        ? [...stored.tech.backend]
        : [],
      tools: Array.isArray(stored.tech?.tools) ? [...stored.tech.tools] : [],
    },
    automations: Array.isArray(stored.automations)
      ? [...stored.automations]
      : [],
  }
}

function normalizeContactSettings(stored) {
  if (!stored || typeof stored !== 'object') {
    return {
      ...CONTACT_DEFAULTS,
      copyParagraphs: [...CONTACT_DEFAULTS.copyParagraphs],
    }
  }
  return {
    ...CONTACT_DEFAULTS,
    ...stored,
    copyParagraphs: Array.isArray(stored.copyParagraphs)
      ? [...stored.copyParagraphs]
      : [...CONTACT_DEFAULTS.copyParagraphs],
  }
}

function normalizePortfolioSettings(stored) {
  if (!stored || typeof stored !== 'object') {
    return {
      ...SETTINGS_DEFAULTS,
      general: { ...SETTINGS_DEFAULTS.general },
      appearance: { ...SETTINGS_DEFAULTS.appearance },
      adminAppearance: { ...SETTINGS_DEFAULTS.adminAppearance },
      layout: {
        sections: SETTINGS_DEFAULTS.layout.sections.map((s) => ({ ...s })),
      },
      animations: { ...SETTINGS_DEFAULTS.animations },
      seo: { ...SETTINGS_DEFAULTS.seo },
    }
  }
  return {
    general: { ...SETTINGS_DEFAULTS.general, ...(stored.general || {}) },
    appearance: {
      ...SETTINGS_DEFAULTS.appearance,
      ...(stored.appearance || {}),
    },
    adminAppearance: {
      ...SETTINGS_DEFAULTS.adminAppearance,
      ...(stored.adminAppearance || {}),
    },
    layout: {
      sections: Array.isArray(stored.layout?.sections)
        ? stored.layout.sections.map((s) =>
            s.id === 'experience'
              ? { ...s, id: 'career', label: 'Career' }
              : { ...s },
          )
        : SETTINGS_DEFAULTS.layout.sections.map((s) => ({ ...s })),
    },
    animations: {
      ...SETTINGS_DEFAULTS.animations,
      ...(stored.animations || {}),
    },
    seo: { ...SETTINGS_DEFAULTS.seo, ...(stored.seo || {}) },
  }
}

function applyCachedResource(resourceKey, value, { dispatch = true } = {}) {
  const key = String(resourceKey || '').trim().toLowerCase()
  if (key === 'hero') {
    const normalized = normalizeHero(value)
    memoryCache.hero = normalized
    writeStoredJson(HERO_STORAGE_KEY, normalized, { dispatch })
    return normalized
  }
  if (key === 'about') {
    const normalized = normalizeAbout(value)
    memoryCache.about = normalized
    writeStoredJson(ABOUT_STORAGE_KEY, normalized, { dispatch })
    return normalized
  }
  if (key === 'education') {
    const sorted = sortEducationAscending(Array.isArray(value) ? value : [])
    memoryCache.education = sorted
    writeStoredJson(EDUCATION_STORAGE_KEY, sorted, { dispatch })
    return sorted
  }
  if (key === 'career') {
    const sorted = sortExperiencesDescending(Array.isArray(value) ? value : [])
    memoryCache.career = sorted
    writeStoredJson(CAREER_STORAGE_KEY, sorted, { dispatch })
    return sorted
  }
  if (key === 'skills') {
    const normalized = normalizeSkills(value)
    memoryCache.skills = normalized
    writeStoredJson(SKILLS_STORAGE_KEY, normalized, { dispatch })
    return normalized
  }
  if (key === 'projects') {
    const list = Array.isArray(value) ? [...value] : []
    memoryCache.projects = list
    writeStoredJson(PROJECTS_STORAGE_KEY, list, { dispatch })
    return list
  }
  if (key === 'contact-settings' || key === 'contactsettings') {
    const normalized = normalizeContactSettings(value)
    memoryCache.contactSettings = normalized
    writeStoredJson(CONTACT_SETTINGS_KEY, normalized, { dispatch })
    return normalized
  }
  if (key === 'contact-messages' || key === 'contactmessages') {
    const list = Array.isArray(value) ? [...value] : []
    memoryCache.contactMessages = list
    writeStoredJson(CONTACT_MESSAGES_KEY, list, { dispatch })
    return list
  }
  if (key === 'settings' || key === 'portfoliosettings') {
    const normalized = normalizePortfolioSettings(value)
    memoryCache.settings = normalized
    writeStoredJson(PORTFOLIO_SETTINGS_KEY, normalized, { dispatch })
    return normalized
  }
  return value
}

/**
 * Hydrates the in-memory cache and localStorage mirror from the backend API.
 * Deduplicates concurrent calls and gracefully falls back to local/default data if offline.
 */
export async function hydratePortfolioFromApi({
  includeMessages = false,
  force = false,
} = {}) {
  if (!isApiConfigured) return null
  if (hydrationPromise && !force) return hydrationPromise

  const isAdminSessionRoute =
    typeof window !== 'undefined' &&
    window.location.pathname.startsWith('/admin') &&
    window.location.pathname !== '/admin/login'

  hydrationPromise = (async () => {
    try {
      const payload = await fetchFullPortfolio()
      if (payload && typeof payload === 'object') {
        if (payload.hero) applyCachedResource('hero', payload.hero, { dispatch: false })
        if (payload.about) applyCachedResource('about', payload.about, { dispatch: false })
        if (Array.isArray(payload.education)) {
          applyCachedResource('education', payload.education, { dispatch: false })
        }
        if (Array.isArray(payload.career)) {
          applyCachedResource('career', payload.career, { dispatch: false })
        }
        if (payload.skills) applyCachedResource('skills', payload.skills, { dispatch: false })
        if (Array.isArray(payload.projects)) {
          applyCachedResource('projects', payload.projects, { dispatch: false })
        }
        if (payload.contactSettings) {
          applyCachedResource('contact-settings', payload.contactSettings, { dispatch: false })
        }
        if (payload.settings) {
          applyCachedResource('settings', payload.settings, { dispatch: false })
        }
      }

      if (includeMessages || isAdminSessionRoute) {
        try {
          const messages = await fetchPortfolioResource('contact-messages')
          if (Array.isArray(messages)) {
            applyCachedResource('contact-messages', messages, { dispatch: false })
          }
        } catch {
          // Ignore if not authenticated yet
        }
      }

      hasHydratedFromApi = true
      window.dispatchEvent(new CustomEvent(CONTENT_EVENT, { detail: { key: '*' } }))
      return payload
    } catch {
      // Offline / API unreachable: fall back gracefully to localStorage + defaults
      hasHydratedFromApi = true
      return null
    } finally {
      hydrationPromise = null
    }
  })()

  return hydrationPromise
}

export function getHeroContent() {
  if (memoryCache.hero !== undefined) return normalizeHero(memoryCache.hero)
  return normalizeHero(readStoredJson(HERO_STORAGE_KEY))
}

export function saveHeroContent(data) {
  return applyCachedResource('hero', data)
}

export function resetHeroContent() {
  memoryCache.hero = undefined
  window.localStorage.removeItem(HERO_STORAGE_KEY)
  window.dispatchEvent(
    new CustomEvent(CONTENT_EVENT, { detail: { key: HERO_STORAGE_KEY } }),
  )
}

export function getAboutContent() {
  if (memoryCache.about !== undefined) return normalizeAbout(memoryCache.about)
  return normalizeAbout(readStoredJson(ABOUT_STORAGE_KEY))
}

export function saveAboutContent(data) {
  return applyCachedResource('about', data)
}

export function resetAboutContent() {
  memoryCache.about = undefined
  window.localStorage.removeItem(ABOUT_STORAGE_KEY)
  window.dispatchEvent(
    new CustomEvent(CONTENT_EVENT, { detail: { key: ABOUT_STORAGE_KEY } }),
  )
}

export function getEducationRecords() {
  if (memoryCache.education !== undefined) {
    return sortEducationAscending(memoryCache.education)
  }
  const stored = readStoredJson(EDUCATION_STORAGE_KEY)
  const list = Array.isArray(stored) ? stored : []
  return sortEducationAscending(list)
}

export function saveEducationRecords(items) {
  return applyCachedResource('education', items)
}

export function getAcademicProjects() {
  if (memoryCache.academicProjects !== undefined) {
    return sortAcademicProjects(memoryCache.academicProjects)
  }
  const stored = readStoredJson(ACADEMIC_PROJECTS_STORAGE_KEY)
  const list = Array.isArray(stored) ? stored : []
  return sortAcademicProjects(list)
}

export function saveAcademicProjects(items) {
  const sorted = sortAcademicProjects(Array.isArray(items) ? items : [])
  memoryCache.academicProjects = sorted
  writeStoredJson(ACADEMIC_PROJECTS_STORAGE_KEY, sorted)
  return sorted
}

export function getCareerRecords() {
  if (memoryCache.career !== undefined) {
    return sortExperiencesDescending(memoryCache.career)
  }
  const stored = readStoredJson(CAREER_STORAGE_KEY)
  const list = Array.isArray(stored) ? stored : []
  return sortExperiencesDescending(list)
}

export function saveCareerRecords(items) {
  return applyCachedResource('career', items)
}

export function getSkillsData() {
  if (memoryCache.skills !== undefined) return normalizeSkills(memoryCache.skills)
  return normalizeSkills(readStoredJson(SKILLS_STORAGE_KEY))
}

export function saveSkillsData(data) {
  return applyCachedResource('skills', data)
}

export function getProjectsData() {
  if (memoryCache.projects !== undefined) return [...memoryCache.projects]
  const stored = readStoredJson(PROJECTS_STORAGE_KEY)
  if (Array.isArray(stored)) {
    return [...stored]
  }
  return Array.isArray(PROJECTS) ? [...PROJECTS] : []
}

export function saveProjectsData(items) {
  return applyCachedResource('projects', items)
}

export function getContactSettings() {
  if (memoryCache.contactSettings !== undefined) {
    return normalizeContactSettings(memoryCache.contactSettings)
  }
  return normalizeContactSettings(readStoredJson(CONTACT_SETTINGS_KEY))
}

export function saveContactSettings(data) {
  return applyCachedResource('contact-settings', data)
}

export function getContactMessages() {
  if (memoryCache.contactMessages !== undefined) {
    return [...memoryCache.contactMessages]
  }
  const stored = readStoredJson(CONTACT_MESSAGES_KEY)
  return Array.isArray(stored) ? [...stored] : []
}

export function saveContactMessages(items) {
  return applyCachedResource('contact-messages', items)
}

export function addContactMessage(entry) {
  const current = getContactMessages()
  const record = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: String(entry.name || '').trim(),
    email: String(entry.email || '').trim(),
    subject: String(entry.subject || '').trim(),
    message: String(entry.message || '').trim(),
    submittedAt: new Date().toISOString(),
    read: false,
    archived: false,
  }
  const next = [record, ...current]
  saveContactMessages(next)
  return record
}

export function getPortfolioSettings() {
  if (memoryCache.settings !== undefined) {
    return normalizePortfolioSettings(memoryCache.settings)
  }
  return normalizePortfolioSettings(readStoredJson(PORTFOLIO_SETTINGS_KEY))
}

export function savePortfolioSettings(settings) {
  return applyCachedResource('settings', settings)
}

export function exportAllPortfolioData() {
  return {
    exportedAt: new Date().toISOString(),
    version: 1,
    hero: getHeroContent(),
    about: getAboutContent(),
    education: getEducationRecords(),
    academicProjects: getAcademicProjects(),
    career: getCareerRecords(),
    skills: getSkillsData(),
    projects: getProjectsData(),
    contactSettings: getContactSettings(),
    contactMessages: getContactMessages(),
    settings: getPortfolioSettings(),
  }
}

export function importAllPortfolioData(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid backup file format.')
  }
  if (payload.hero) saveHeroContent(payload.hero)
  if (payload.about) saveAboutContent(payload.about)
  if (Array.isArray(payload.education)) saveEducationRecords(payload.education)
  if (Array.isArray(payload.academicProjects)) {
    saveAcademicProjects(payload.academicProjects)
  }
  if (Array.isArray(payload.career)) saveCareerRecords(payload.career)
  if (payload.skills) saveSkillsData(payload.skills)
  if (Array.isArray(payload.projects)) saveProjectsData(payload.projects)
  if (payload.contactSettings) saveContactSettings(payload.contactSettings)
  if (Array.isArray(payload.contactMessages)) {
    saveContactMessages(payload.contactMessages)
  }
  if (payload.settings) savePortfolioSettings(payload.settings)
}

export function resetAllPortfolioData() {
  Object.keys(memoryCache).forEach((k) => {
    memoryCache[k] = undefined
  })
  const keys = [
    HERO_STORAGE_KEY,
    ABOUT_STORAGE_KEY,
    EDUCATION_STORAGE_KEY,
    ACADEMIC_PROJECTS_STORAGE_KEY,
    CAREER_STORAGE_KEY,
    SKILLS_STORAGE_KEY,
    PROJECTS_STORAGE_KEY,
    CONTACT_SETTINGS_KEY,
    CONTACT_MESSAGES_KEY,
    PORTFOLIO_SETTINGS_KEY,
    ADMIN_CREDENTIALS_KEY,
  ]
  keys.forEach((key) => window.localStorage.removeItem(key))
  window.dispatchEvent(new CustomEvent(CONTENT_EVENT, { detail: { key: '*' } }))
}

/**
 * Async service: submits a contact message to the backend when configured,
 * falling back to localStorage in frontend-only mode.
 */
export async function submitContactMessageAsync(entry) {
  const payload = {
    name: String(entry.name || '').trim(),
    email: String(entry.email || '').trim(),
    subject: String(entry.subject || '').trim(),
    message: String(entry.message || '').trim(),
  }

  if (isApiConfigured) {
    return postContactMessage(payload)
  }

  return addContactMessage(payload)
}

/**
 * Async service: loads a portfolio section from the backend API when configured,
 * updating the in-memory cache + localStorage mirror and falling back to localGetter if offline.
 */
export async function fetchPortfolioSectionAsync(resourceKey, localGetter) {
  if (isApiConfigured) {
    try {
      const remote = await fetchPortfolioResource(resourceKey)
      return applyCachedResource(resourceKey, remote)
    } catch (err) {
      if (err?.status === 401) throw err
      return localGetter()
    }
  }
  return localGetter()
}

/**
 * Async service: persists a portfolio section to the backend API when configured,
 * and mirrors to the in-memory cache + localStorage for immediate UI reactivity.
 */
export async function savePortfolioSectionAsync(
  resourceKey,
  data,
  localSaver,
) {
  if (isApiConfigured) {
    const saved = await savePortfolioResource(resourceKey, data)
    return localSaver(saved ?? data)
  }
  return localSaver(data)
}

/**
 * Local credential store (used only when VITE_API_URL is not configured).
 */
export function getAdminCredentials() {
  const stored = readStoredJson(ADMIN_CREDENTIALS_KEY)
  if (!stored || typeof stored !== 'object') {
    return {
      email: '',
      password: '',
      updatedAt: null,
    }
  }
  return {
    email: String(stored.email || ''),
    password: String(stored.password || ''),
    updatedAt: stored.updatedAt || null,
  }
}

export function saveAdminCredentials(creds) {
  const next = {
    email: String(creds.email || '').trim(),
    password: String(creds.password || ''),
    updatedAt: new Date().toISOString(),
  }
  writeStoredJson(ADMIN_CREDENTIALS_KEY, next)
  return next
}

const LOCAL_OTP_TTL_MS = 5 * 60 * 1000
let pendingLocalOtp = null

/**
 * Async service: sends a 6-digit OTP to the registered admin email.
 */
export async function sendAdminOtp(email) {
  const targetEmail = String(email || '').trim()

  if (isApiConfigured) {
    const res = await requestPasswordResetOtp(targetEmail || undefined)
    return { mode: 'api', email: res?.email || targetEmail, previewOtp: '' }
  }

  if (!targetEmail) {
    throw new Error('No registered admin email is configured.')
  }

  const code = String(Math.floor(100000 + Math.random() * 900000))
  pendingLocalOtp = {
    email: targetEmail.toLowerCase(),
    code,
    expiresAt: Date.now() + LOCAL_OTP_TTL_MS,
  }
  return { mode: 'local', email: targetEmail, previewOtp: code }
}

/**
 * Async service: verifies a 6-digit OTP for the registered admin email.
 */
export async function verifyAdminOtp({ email, otp }) {
  const targetEmail = String(email || '').trim().toLowerCase()
  const cleanedOtp = String(otp || '').trim()

  if (!cleanedOtp) {
    throw new Error('Enter the 6-digit OTP sent to your email.')
  }

  if (isApiConfigured) {
    await verifyPasswordResetOtp({
      email: targetEmail || undefined,
      otp: cleanedOtp,
    })
    return true
  }

  if (!pendingLocalOtp || pendingLocalOtp.email !== targetEmail) {
    throw new Error('No active OTP request found. Please resend OTP.')
  }
  if (Date.now() > pendingLocalOtp.expiresAt) {
    throw new Error('OTP has expired. Please click Resend OTP.')
  }
  if (cleanedOtp !== pendingLocalOtp.code) {
    throw new Error('Invalid OTP. Please check the code and try again.')
  }

  return true
}

/**
 * Async service: verifies the current password against backend or local store.
 */
export async function verifyCurrentAdminPassword(currentPassword) {
  const value = String(currentPassword || '')
  if (!value) {
    throw new Error('Enter your current password.')
  }

  if (isApiConfigured) {
    await verifyCurrentPasswordRequest(value)
    return true
  }

  const stored = getAdminCredentials()
  if (value !== stored.password) {
    throw new Error('Current password is incorrect.')
  }
  return true
}

/**
 * Async service: updates admin email and/or password.
 */
export async function updateAdminCredentialsAsync({ email, newPassword, otp }) {
  if (isApiConfigured) {
    return updateAdminCredentialsRequest({
      email: email ? String(email).trim() : undefined,
      newPassword: newPassword ? String(newPassword) : undefined,
      otp: otp ? String(otp).trim() : undefined,
    })
  }

  const current = getAdminCredentials()
  const nextEmail = String(email || current.email || '').trim()
  const nextPassword = newPassword ? String(newPassword) : current.password

  pendingLocalOtp = null
  return saveAdminCredentials({
    email: nextEmail,
    password: nextPassword,
  })
}

/**
 * Async service: authenticates admin sign-in via backend or stored credentials.
 */
export async function authenticateAdminAsync({ email, password }) {
  const trimmedEmail = String(email || '').trim()
  const rawPassword = String(password || '')

  if (isApiConfigured) {
    return loginAdminRequest({ email: trimmedEmail, password: rawPassword })
  }

  const stored = getAdminCredentials()
  if (
    trimmedEmail.toLowerCase() !== stored.email.toLowerCase() ||
    rawPassword !== stored.password
  ) {
    throw new Error('Invalid administrator email or password.')
  }
  return { ok: true, email: stored.email }
}

export async function checkAdminSessionAsync() {
  if (!isApiConfigured) {
    const stored = getAdminCredentials()
    return { ok: true, email: stored.email || '' }
  }
  return checkAdminSession()
}

export async function logoutAdminAsync() {
  if (!isApiConfigured) return { ok: true }
  return logoutAdminRequest()
}

function useSyncedStorage(getter) {
  const [value, setValue] = useState(getter)

  useEffect(() => {
    const sync = () => setValue(getter())
    window.addEventListener(CONTENT_EVENT, sync)
    window.addEventListener('storage', sync)

    if (isApiConfigured && !hasHydratedFromApi && !hydrationPromise) {
      hydratePortfolioFromApi()
    }

    return () => {
      window.removeEventListener(CONTENT_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [getter])

  return value
}

export function useHeroContent() {
  return useSyncedStorage(getHeroContent)
}

export function useAboutContent() {
  return useSyncedStorage(getAboutContent)
}

export function useEducationRecords() {
  return useSyncedStorage(getEducationRecords)
}

export function useAcademicProjects() {
  return useSyncedStorage(getAcademicProjects)
}

export function useCareerRecords() {
  return useSyncedStorage(getCareerRecords)
}

export function useSkillsData() {
  return useSyncedStorage(getSkillsData)
}

export function useProjectsData() {
  return useSyncedStorage(getProjectsData)
}

export function useContactSettings() {
  return useSyncedStorage(getContactSettings)
}

export function useContactMessages() {
  return useSyncedStorage(getContactMessages)
}

export function usePortfolioSettings() {
  return useSyncedStorage(getPortfolioSettings)
}

export { EMPTY_SKILLS_DATA }
