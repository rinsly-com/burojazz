import { describe, expect, it } from 'vitest'

import { jsonForScript } from '@/components/frontend/JsonLd'

describe('jsonForScript', () => {
  it('cannot close the script element', () => {
    const html = jsonForScript({ email: '<\/script><script>alert(1)<\/script>' })
    expect(html).not.toMatch(/[<>]/)
    expect(JSON.parse(html)).toEqual({ email: '<\/script><script>alert(1)<\/script>' })
  })
  it('escapes & and the JS line separators', () => {
    const value = 'a & b \u2028 c \u2029 d'
    const html = jsonForScript({ value })
    expect(html).not.toMatch(/[&\u2028\u2029]/)
    expect(html).toContain('\\u0026')
    expect(html).toContain('\\u2028')
    expect(html).toContain('\\u2029')
    expect(JSON.parse(html)).toEqual({ value })
  })
})
