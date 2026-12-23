import { describe, expect, it } from 'vitest'

import { headerSafeSubject } from '@/lib/email'

describe('headerSafeSubject', () => {
  it('strips CR/LF so no header can be injected', () => {
    const subject = headerSafeSubject('Nieuwe aanmelding — Jip\r\nBcc: evil@example.com')
    expect(subject).not.toMatch(/[\r\n]/)
    expect(subject).toBe('Nieuwe aanmelding — Jip Bcc: evil@example.com')
  })
  it('strips other control and line-separator characters', () => {
    expect(headerSafeSubject('a\u0000b\u2028c\u0085d')).toBe('a b c d')
  })
  it('caps the length at 200', () => {
    expect(headerSafeSubject('x'.repeat(500))).toHaveLength(200)
  })
})
