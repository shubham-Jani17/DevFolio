const MAX_IMAGE_BYTES = 2 * 1024 * 1024

export function isValidLinkUrl(value) {
  const trimmed = String(value || '').trim()
  if (!trimmed) return false
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) {
    return trimmed.length > 1
  }
  if (trimmed.startsWith('mailto:')) {
    return /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function readImageFileAsDataUrl(file, allowedTypes = null) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'))
      return
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'))
      return
    }
    if (
      Array.isArray(allowedTypes) &&
      allowedTypes.length > 0 &&
      !allowedTypes.includes(file.type)
    ) {
      reject(new Error('Please select a .png or .jpeg image file.'))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error('Image size must be 2 MB or smaller for local storage.'))
      return
    }

    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read the image file.'))
    reader.readAsDataURL(file)
  })
}

export const MIN_PASSWORD_LENGTH = 8
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Validates an email address and returns an error message or empty string.
 */
export function validateEmail(email, { required = true } = {}) {
  const value = String(email || '').trim()
  if (!value) {
    return required ? 'Email address is required.' : ''
  }
  if (!EMAIL_REGEX.test(value)) {
    return 'Enter a valid email address.'
  }
  return ''
}

/**
 * Validates password strength and returns an error message or empty string.
 */
export function validatePassword(password, { required = true } = {}) {
  const value = String(password || '')
  if (!value) {
    return required ? 'Password is required.' : ''
  }
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  return ''
}

/**
 * Validates that password and confirmation match.
 */
export function validatePasswordMatch(password, confirmPassword) {
  if (!password && !confirmPassword) return ''
  if (confirmPassword !== password) {
    return 'Passwords do not match.'
  }
  return ''
}
