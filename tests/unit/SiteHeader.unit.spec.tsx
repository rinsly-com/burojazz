import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let mockPathname = '/'
vi.mock('next/navigation', () => ({ usePathname: () => mockPathname }))

import { SiteHeader } from '@/components/frontend/SiteHeader'

type ChangeListener = (e: { matches: boolean }) => void
let mediaListeners: ChangeListener[] = []
let desktopMatches = false

beforeEach(() => {
  mediaListeners = []
  desktopMatches = false
  mockPathname = '/'
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    get matches() {
      return desktopMatches
    },
    addEventListener: (_: string, l: ChangeListener) => mediaListeners.push(l),
    removeEventListener: (_: string, l: ChangeListener) => {
      mediaListeners = mediaListeners.filter((x) => x !== l)
    },
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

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
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.overscrollBehavior).toBe('none')

    fireEvent.click(screen.getByTestId('mobile-menu-backdrop'))
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.documentElement.style.overflow).toBe('')
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.overscrollBehavior).toBe('')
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

  it('closes and unlocks scroll when the viewport grows to desktop', () => {
    render(<SiteHeader header={header} />)
    fireEvent.click(toggle())
    expect(mediaListeners).toHaveLength(1)
    act(() => {
      desktopMatches = true
      mediaListeners.forEach((l) => l({ matches: true }))
    })
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.body.style.overflow).toBe('')
    expect(mediaListeners).toHaveLength(0)
  })

  it('lets taps on the header gutter reach the backdrop', () => {
    render(<SiteHeader header={header} />)
    const pill = toggle().closest('.pointer-events-auto')
    expect(pill).not.toBeNull()
    expect(pill!.parentElement!.className).toContain('pointer-events-none')
  })

  it('closes and unlocks scroll when the home logo is clicked', () => {
    render(<SiteHeader header={header} />)
    fireEvent.click(toggle())
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.click(screen.getByRole('link', { name: 'Buro J.A.Z.Z. home' }))
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.documentElement.style.overflow).toBe('')
    expect(document.body.style.overflow).toBe('')
  })

  it('closes and unlocks scroll when the route changes while open', () => {
    const { rerender } = render(<SiteHeader header={header} />)
    fireEvent.click(toggle())
    expect(document.documentElement.style.overflow).toBe('hidden')
    mockPathname = '/vacatures'
    rerender(<SiteHeader header={header} />)
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.documentElement.style.overflow).toBe('')
    expect(document.body.style.overflow).toBe('')
  })
})
