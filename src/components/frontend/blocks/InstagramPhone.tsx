'use client'

import { type ReactNode, useEffect, useState } from 'react'

import { type MediaResource } from '@rinsly-com/site-core/ui'
import { Media } from '@/components/frontend/ui/Media'

import { validatePublicUrl } from '@/lib/env'
import { LogCode, logCode } from '@/lib/logCode'
import { instagramClientPostSchema } from '@/lib/instagramPost'
import { staticCdn } from '@/lib/staticCdn'

type Post = {
  permalink: string
  imageUrl: string
  caption: string | null
}

/**
 * Position of the Instagram post photo on the phone screen, as a fraction of
 * the phone-hand.png source (1280×1024). Measured from the artwork; retune here
 * if the phone image is ever replaced.
 */
const SCREEN = { left: '40.1%', top: '34.2%', width: '19.4%', height: '24.2%' } as const

/**
 * The phone image is laid out at 166.8% of its frame (max-w 560 / 762), so
 * the hint describes the image, not the frame: 560 × 1.668 ≈ 934px,
 * 762 × 1.668 ≈ 1271px, and 167vw while the frame is narrower than 560px.
 */
export const PHONE_SIZES = '(min-width: 768px) 1271px, (min-width: 560px) 934px, 167vw'

/** Base URL of the Payload API — empty same-origin in dev, the accp origin in
 *  the static build (same env the aanmelden form uses). */
const API_BASE = validatePublicUrl(
  'NEXT_PUBLIC_PAYLOAD_API_URL',
  process.env.NEXT_PUBLIC_PAYLOAD_API_URL,
)

/**
 * The hand-held phone in the social collage. Always renders the phone mockup
 * (`resource` or `fallbackSrc`); when `live` is on and the worker returns a
 * post, it overlays that post's image on the phone screen and links to it. Any
 * failure — integration unconfigured, network error, no posts — leaves the
 * static mockup exactly as-is.
 *
 * Uses `<Media>` so CMS uploads and the CDN design fallback both get a
 * sized srcset (the full phone-hand.png is 332 KB).
 */
export function InstagramPhone({
  resource,
  fallbackSrc = staticCdn('static-social-phone-hand.png'),
  phoneImage,
  live,
  handle,
}: {
  resource?: MediaResource
  fallbackSrc?: string
  phoneImage?: ReactNode
  live: boolean
  handle: string
}) {
  const [post, setPost] = useState<Post | null>(null)

  useEffect(() => {
    if (!live) return
    let cancelled = false
    void fetch(`${API_BASE}/api/instagram/latest`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data || typeof data !== 'object') return
        const parsed = instagramClientPostSchema.safeParse((data as { post?: unknown }).post)
        if (!parsed.success) {
          logCode('warn', LogCode.INSTAGRAM_CLIENT_PAYLOAD_INVALID)
          return
        }
        setPost({
          permalink: parsed.data.permalink,
          imageUrl: parsed.data.imageUrl,
          caption: parsed.data.caption ?? null,
        })
      })
      .catch(() => {
        logCode('warn', LogCode.INSTAGRAM_CLIENT_FETCH_FAILED)
      })
    return () => {
      cancelled = true
    }
  }, [live])

  return (
    <div className="relative mx-auto aspect-[762/694] w-full max-w-[560px] overflow-hidden md:max-w-[762px]">
      {/* Wrapper matches the full phone-hand.png box; the phone image fills it
          and post overlays are positioned as fractions of it. */}
      <div className="absolute left-[-33.4%] top-[-34.15%] h-[146.41%] w-[166.8%] max-w-none">
        {phoneImage ?? (
          <Media
            resource={resource}
            fallbackSrc={fallbackSrc}
            alt={`Telefoon met de Instagram-feed van ${handle}`}
            sizes={PHONE_SIZES}
            skeleton={false}
            className="absolute inset-0 h-full w-full"
          />
        )}
        {post && (
          <a
            href={post.permalink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Meest recente Instagram-post van ${handle}`}
            className="absolute block overflow-hidden"
            style={{
              left: SCREEN.left,
              top: SCREEN.top,
              width: SCREEN.width,
              height: SCREEN.height,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.imageUrl}
              alt={post.caption ?? `Instagram-post van ${handle}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </a>
        )}
      </div>
    </div>
  )
}
