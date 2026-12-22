import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { SiteHeader } from '@/components/frontend/SiteHeader'

afterEach(cleanup)

const header = {
  navItems: [{ id: 'a', link: undefined, label: 'Over ons', type: 'custom', url: '#over' }],
  cta: { label: 'Contact', type: 'custom', url: '#contact' },
  logo: null,
} as unknown as Parameters<typeof SiteHeader>[0]['header']

const toggle = () => screen.getByRole('button', { name: /Menu (openen|sluiten)/ })
const mobileNav = () => document.getElementById('mobile-menu')!

describe('SiteHeader mobile menu', () => {
  it('opens, locks page scroll and closes on backdrop tap', () => {
    render(<SiteHeader header={header} />)
    expect(mobileNav().getAttribute('aria-hidden')).toBe('true')

    fireEvent.click(toggle())
    expect(toggle().getAttribute('aria-expanded')).toBe('true')
    expect(mobileNav().getAttribute('aria-hidden')).toBe('false')
    expect(document.documentElement.style.overflow).toBe('hidden')

    fireEvent.click(screen.getByTestId('mobile-menu-backdrop'))
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('closes on Escape and returns focus to the toggle', () => {
    render(<SiteHeader header={header} />)
    fireEvent.click(toggle())
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle())
  })

  it('restores the previous overflow on unmount while open', () => {
    document.documentElement.style.overflow = 'clip'
    const { unmount } = render(<SiteHeader header={header} />)
    fireEvent.click(toggle())
    expect(document.documentElement.style.overflow).toBe('hidden')
    unmount()
    expect(document.documentElement.style.overflow).toBe('clip')
    document.documentElement.style.overflow = ''
  })
})
