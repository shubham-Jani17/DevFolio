import { navigateTo } from './navigation'
import { readImageFileAsDataUrl } from './validation'

const RAW_API_URL = import.meta.env.VITE_API_URL || ''

/**
 * Centralized backend API base URL.
 * Falls back to same-origin relative '/api' paths (handled by Vite dev proxy locally).
 */
export const API_BASE_URL = String(RAW_API_URL).trim().replace(/\/+$/, '')
export const isApiConfigured = Boolean(API_BASE_URL)
const ADMIN_TOKEN_STORAGE_KEY = 'devfolio_admin_token'

export function getAdminToken() {
  try {
    return typeof window !== 'undefined'
      ? window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || ''
      : ''
  } catch {
    return ''
  }
}

export function setAdminToken(token) {
  try {
    if (typeof window !== 'undefined' && token) {
      window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, String(token))
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

export function clearAdminToken() {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

export function buildApiUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath
}

export async function apiRequest(path, options = {}) {
  const { body, headers = {}, skipAuthRedirect = false, ...rest } = options
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const token = getAdminToken()

  const response = await fetch(buildApiUrl(path), {
    credentials: 'include',
    ...rest,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token && !headers.Authorization ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: isFormData || body === undefined ? body : JSON.stringify(body),
  })

  if (response.status === 401) {
    clearAdminToken()
    if (
      !skipAuthRedirect &&
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/admin') &&
      window.location.pathname !== '/admin/login'
    ) {
      navigateTo('/admin/login', { replace: true })
    }
  }

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`
    try {
      const payload = await response.json()
      if (payload?.message || payload?.detail) {
        errorMessage = payload.message || payload.detail
      }
    } catch {
      // Ignore non-JSON error payloads
    }
    const error = new Error(errorMessage)
    error.status = response.status
    throw error
  }

  if (response.status === 204) return null
  return response.json()
}

export async function loginAdminRequest({ email, password }) {
  const result = await apiRequest('/api/admin/login', {
    method: 'POST',
    body: { email, password },
    skipAuthRedirect: true,
  })
  if (result?.token) {
    setAdminToken(result.token)
  }
  return result
}

export async function logoutAdminRequest() {
  try {
    return await apiRequest('/api/admin/logout', {
      method: 'POST',
      skipAuthRedirect: true,
    })
  } finally {
    clearAdminToken()
  }
}

export async function checkAdminSession() {
  return apiRequest('/api/admin/me', {
    method: 'GET',
    skipAuthRedirect: true,
  })
}

export async function verifyCurrentPasswordRequest(currentPassword) {
  return apiRequest('/api/admin/verify-password', {
    method: 'POST',
    body: { currentPassword },
    skipAuthRedirect: true,
  })
}

export async function requestPasswordResetOtp(email) {
  return apiRequest('/api/admin/send-otp', {
    method: 'POST',
    body: email ? { email } : {},
    skipAuthRedirect: true,
  })
}

export async function verifyPasswordResetOtp({ email, otp }) {
  return apiRequest('/api/admin/verify-otp', {
    method: 'POST',
    body: { ...(email ? { email } : {}), otp },
    skipAuthRedirect: true,
  })
}

export async function updateAdminCredentialsRequest({ email, newPassword, otp }) {
  return apiRequest('/api/admin/credentials', {
    method: 'PUT',
    body: {
      ...(email ? { email } : {}),
      ...(newPassword ? { newPassword } : {}),
      ...(otp ? { otp } : {}),
    },
  })
}

export async function confirmPasswordReset({ email, otp, newPassword }) {
  return apiRequest('/api/admin/auth/reset-password', {
    method: 'POST',
    body: { email, otp, newPassword },
    skipAuthRedirect: true,
  })
}

export async function fetchFullPortfolio() {
  return apiRequest('/api/portfolio', {
    method: 'GET',
  })
}

export async function fetchPortfolioResource(resourceKey) {
  return apiRequest(`/api/portfolio/${encodeURIComponent(resourceKey)}`, {
    method: 'GET',
  })
}

export async function savePortfolioResource(resourceKey, payload) {
  return apiRequest(`/api/portfolio/${encodeURIComponent(resourceKey)}`, {
    method: 'PUT',
    body: payload,
  })
}

export async function postContactMessage(payload) {
  return apiRequest('/api/contact/messages', {
    method: 'POST',
    body: payload,
  })
}

/**
 * Uploads an image file to the backend media endpoint when configured.
 * Falls back to a size-capped Data URL in frontend-only mode.
 */
export async function uploadMediaImage(file, allowedTypes = null) {
  if (!isApiConfigured) {
    return readImageFileAsDataUrl(file, allowedTypes)
  }

  const formData = new FormData()
  formData.append('file', file)
  const result = await apiRequest('/api/media/upload', {
    method: 'POST',
    body: formData,
  })
  if (!result?.url) {
    throw new Error('Media upload response did not include an image URL.')
  }
  return result.url.startsWith('/') ? buildApiUrl(result.url) : result.url
}
