import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Media } from '../../src/components/frontend/ui/Media'
import { staticCdn, staticCdnSrc, staticCdnSrcSet } from '../../src/lib/staticCdn'

const CARD = 'https://cdn.rinsly.com/burojazz/static-vacancies-card-3.jpg'

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    return statSync(full).isDirectory()
      ? sourceFiles(full)
      : /\.(tsx?|css)$/.test(name)
        ? [full]
        : []
  })
}

describe('static design images on the media CDN', () => {
  it('builds flat CDN keys', () => {
    expect(staticCdn('static-footer-social-1.svg')).toBe(
      'https://cdn.rinsly.com/burojazz/static-footer-social-1.svg',
    )
  })

  it('only requests CDN-allowlisted widths at q=75', () => {
    expect(staticCdnSrc(CARD, 700)).toBe(`${CARD}?w=828&q=75`)
    expect(staticCdnSrc(CARD, 5000)).toBe(`${CARD}?w=2048&q=75`)
    expect(staticCdnSrcSet(CARD, 828)).toBe(`${CARD}?w=640&q=75 640w, ${CARD}?w=828&q=75 828w`)
  })

  it('renders a CDN raster fallback with srcset and sizes', () => {
    const { container } = render(<Media resource={null} fallbackSrc={CARD} sizes="400px" alt="" />)
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe(`${CARD}?w=828&q=75`)
    expect(img.getAttribute('srcset')).toBe(`${CARD}?w=640&q=75 640w, ${CARD}?w=828&q=75 828w`)
    expect(img.getAttribute('sizes')).toBe('400px')
  })

  it('passes CDN SVG fallbacks through untransformed', () => {
    const logo = staticCdn('static-footer-logo.svg')
    const { container } = render(
      <Media resource={null} fallbackSrc={logo} alt="" skeleton={false} />,
    )
    expect(container.querySelector('img')!.getAttribute('src')).toBe(logo)
  })

  it('leaves no rendered component pointing at local /images/ assets', () => {
    const root = path.resolve(import.meta.dirname, '../../src/components')
    const offenders = sourceFiles(root).filter((file) =>
      readFileSync(file, 'utf8').includes('/images/'),
    )
    expect(offenders).toEqual([])
  })
})
