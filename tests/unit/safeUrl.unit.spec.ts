import { describe, expect, it } from 'vitest'

import { isSafeUrl, validateSafeUrl } from '@/lib/safeUrl'
import { hrefFor } from '../../src/components/frontend/ui/CMSLink'

const unsafe = [
  'javascript:alert(1)',
  ' JavaScript:alert(1)',
  'data:text/html,<script>alert(1)<\/script>',
  'vbscript:msgbox(1)',
  '//evil.example',
  '/\\evil.example',
  '/\t/evil.example',
  '/\n/evil.example',
  'java\tscript:alert(1)',
  '\u0000javascript:alert(1)',
]
const safe = ['https://example.com', 'http://example.com', 'mailto:a@b.nl', 'tel:+31612345678', '/aanmelden', '#contact']

describe('isSafeUrl', () => {
  it.each(unsafe)('rejects %s', (url) => expect(isSafeUrl(url)).toBe(false))
  it.each(safe)('accepts %s', (url) => expect(isSafeUrl(url)).toBe(true))
})

describe('validateSafeUrl', () => {
  it('returns an error message for unsafe URLs', () => {
    expect(validateSafeUrl('javascript:alert(1)')).toEqual(expect.any(String))
    expect(validateSafeUrl('data:text/html,x')).toEqual(expect.any(String))
  })
  it('accepts empty and safe values', () => {
    expect(validateSafeUrl('')).toBe(true)
    expect(validateSafeUrl(null)).toBe(true)
    expect(validateSafeUrl('https://instagram.com/burojazz')).toBe(true)
  })
})

describe('hrefFor external', () => {
  it.each(unsafe)('falls back to # for %s', (url) => {
    expect(hrefFor({ type: 'external', url })).toBe('#')
  })
})
