import { IMAGE_QUALITY, SRCSET_WIDTHS } from '@rinsly-com/site-core/lib/image'

export const STATIC_CDN_BASE = 'https://cdn.rinsly.com/burojazz'

/** Design assets live in R2 under flat `static-*` keys because the media CDN rejects `/` in keys. */
export function staticCdn(key: string): string {
  return `${STATIC_CDN_BASE}/${key}`
}

export function isStaticCdnRaster(src: string): boolean {
  return src.startsWith(`${STATIC_CDN_BASE}/`) && /\.(?:jpe?g|png|webp)$/i.test(src)
}

function widthsUpTo(maxWidth: number): number[] {
  const next = SRCSET_WIDTHS.find((w) => w >= maxWidth) ?? SRCSET_WIDTHS[SRCSET_WIDTHS.length - 1]
  return SRCSET_WIDTHS.filter((w) => w <= next)
}

export function staticCdnSrc(url: string, width: number): string {
  const widths = widthsUpTo(width)
  return `${url}?w=${String(widths[widths.length - 1])}&q=${String(IMAGE_QUALITY)}`
}

export function staticCdnSrcSet(url: string, maxWidth: number): string {
  return widthsUpTo(maxWidth)
    .map((w) => `${url}?w=${String(w)}&q=${String(IMAGE_QUALITY)} ${String(w)}w`)
    .join(', ')
}
