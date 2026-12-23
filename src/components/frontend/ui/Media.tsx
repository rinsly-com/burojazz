import type { ComponentProps } from 'react'

import { Img, Media as CoreMedia, resolveMedia, srcWidthFromSizes } from '@rinsly-com/site-core/ui'

import { isStaticCdnRaster, staticCdnSrc, staticCdnSrcSet } from '@/lib/staticCdn'

type MediaProps = ComponentProps<typeof CoreMedia>

/**
 * Core `Media` serves `fallbackSrc` as-is, so a CDN design fallback would
 * ship one full-size file. Static CDN rasters get a sized srcset instead.
 */
export function Media(props: MediaProps) {
  const { resource, fallbackSrc } = props
  if (resolveMedia(resource)?.url || !fallbackSrc || !isStaticCdnRaster(fallbackSrc)) {
    return <CoreMedia {...props} />
  }
  const {
    alt = '',
    className,
    fit = 'cover',
    style,
    sizes = '100vw',
    priority = false,
    skeleton = true,
  } = props
  const width = srcWidthFromSizes(sizes)
  const opaqueCover = fit === 'cover' && !/\.png$/i.test(fallbackSrc)
  return (
    <Img
      src={staticCdnSrc(fallbackSrc, width)}
      srcSet={staticCdnSrcSet(fallbackSrc, width)}
      sizes={sizes}
      alt={alt}
      {...(className ? { className } : {})}
      style={{ objectFit: fit, objectPosition: '50% 50%', ...style }}
      priority={priority}
      placeholder={skeleton && opaqueCover ? 'skeleton' : 'none'}
    />
  )
}
