const SAFE_SCHEME = /^(https?:|mailto:|tel:)/i

export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim()
  if (trimmed.startsWith('#')) return true
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//') && !trimmed.startsWith('/\\')
  return SAFE_SCHEME.test(trimmed)
}

export function validateSafeUrl(value: unknown): true | string {
  if (value == null || value === '') return true
  if (typeof value === 'string' && isSafeUrl(value)) return true
  return 'Use an https://, http://, mailto:, tel: or /relative URL or #anchor.'
}
