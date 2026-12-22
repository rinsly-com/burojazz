const SAFE_SCHEME = /^(https?:|mailto:|tel:)/i

export function isSafeUrl(url: string): boolean {
  // Browsers strip tab/LF/CR anywhere and C0 controls/space at the ends before parsing.
  const trimmed = url.replace(/[\t\n\r]/g, '').replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '')
  if (trimmed.startsWith('#')) return true
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//') && !trimmed.startsWith('/\\')
  return SAFE_SCHEME.test(trimmed)
}

export function validateSafeUrl(value: unknown): true | string {
  if (value == null || value === '') return true
  if (typeof value === 'string' && isSafeUrl(value)) return true
  return 'Use an https://, http://, mailto:, tel: or /relative URL or #anchor.'
}
