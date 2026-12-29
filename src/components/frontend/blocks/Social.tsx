import Link from 'next/link'

import type { Page } from '@/payload-types'
import { InstagramPhone } from '@/components/frontend/blocks/InstagramPhone'

const PHONE_SIZES = '(min-width: 768px) 1271px, (min-width: 560px) 934px, 167vw'
import { SocialParallax } from '@/components/frontend/blocks/SocialParallax'
import { ArrowIcon } from '@/components/frontend/ui/ArrowIcon'
import { hrefFor } from '@/components/frontend/ui/CMSLink'
import { Eyebrow } from '@/components/frontend/ui/Eyebrow'
import { Icon } from '@/components/frontend/ui/Icon'
import { Media } from '@/components/frontend/ui/Media'
import { Section } from '@/components/frontend/ui/Section'
import { cmsText } from '@rinsly-com/site-core'
import { staticCdn } from '@/lib/staticCdn'

type Props = Extract<NonNullable<Page['layout']>[number], { blockType: 'social' }>

/**
 * "Samen in verbinding, ook online" — Instagram/social section.
 * Light-teal full-bleed band with a centered intro, a hand-held phone
 * collage surrounded by rotated snapshot photos, a hand-drawn arrow with
 * "Kijk achter de schermen!" and a teal @buro.jazz Instagram badge.
 */
export function Social(props: Props) {
  const title = cmsText(props.header?.title, 'Samen in verbinding, ook online')
  const eyebrow = cmsText(props.header?.eyebrow, 'Social Media')
  const handle = cmsText(props.handle, '@buro.jazz')
  const subtitle =
    props.header?.subtitle ??
    'We delen inzichten, verhalen en inspiratie uit onze dagelijkse praktijk.'
  const link = props.link
  const linkLabel = link?.label || 'Volg ons op Instagram'
  const resolvedHref = hrefFor(link)
  const linkUrl = resolvedHref === '#' ? 'https://www.instagram.com/buro.jazz' : resolvedHref
  const newTab = link?.newTab ?? true

  return (
    <div className="relative overflow-hidden bg-[#e5f6f7]">
      {/* Soft teal glow toward the top right, matching the design's blurred ellipse. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 85% -10%, rgba(81,194,204,0.28) 0%, rgba(81,194,204,0) 60%)',
        }}
      />

      <Section py="pt-16 pb-0 md:pt-28" className="relative">
        {/* Intro */}
        <div className="relative z-10 mx-auto flex max-w-[700px] flex-col items-center gap-6 text-center">
          <div className="inline-flex items-center gap-2.5 rounded-pill bg-brand/5 px-3 py-2.5 text-brand-text">
            <Icon name={props.header?.icon} fallback="IconBrandInstagram" size={14} />
            {eyebrow && <Eyebrow className="leading-none">{eyebrow}</Eyebrow>}
          </div>
          {title && (
            <h2 className="font-semibold text-[28px] leading-[1.2] tracking-[0.02em] text-black md:text-[40px]">
              {title}
            </h2>
          )}
          {subtitle && <p className="max-w-[549px] text-sm font-medium text-ink">{subtitle}</p>}
        </div>

        {/* Collage */}
        <div className="relative mt-10 md:mt-20">
          {/* Snapshots floating around the phone (+ the "Kijk achter de schermen!"
              callout), with scroll parallax */}
          <SocialParallax>
            <div data-parallax="-85" className="absolute left-[-2%] top-[8%] z-20 hidden w-[9%] sm:block">
              <Media
                resource={props.photos?.toys}
                fallbackSrc={staticCdn('static-social-photo-toys.jpg')}
                alt=""
                sizes="9vw"
                className="w-full rotate-2 rounded-[24px] shadow-[0px_3px_16px_0px_rgba(0,0,0,0.1)]"
              />
            </div>
            <div
              data-parallax="-62"
              className="absolute left-[8%] top-[16%] z-20 hidden w-[14%] sm:block"
            >
              <Media
                resource={props.photos?.gym}
                fallbackSrc={staticCdn('static-social-photo-gym.jpg')}
                alt=""
                sizes="14vw"
                className="aspect-[3/4] w-full -rotate-[15deg] rounded-[24px] shadow-[0px_3px_16px_0px_rgba(0,0,0,0.1)]"
              />
            </div>
            <div
              data-parallax="-48"
              className="absolute right-[13%] top-[17%] z-20 hidden w-[19%] sm:block"
            >
              <Media
                resource={props.photos?.boxing}
                fallbackSrc={staticCdn('static-social-photo-boxing.png')}
                alt=""
                sizes="19vw"
                className="w-full"
              />
            </div>
            <div
              data-parallax="-85"
              className="absolute right-[4%] top-[-4%] z-20 hidden w-[12%] sm:block"
            >
              <Media
                resource={props.photos?.figures}
                fallbackSrc={staticCdn('static-social-photo-figures.jpg')}
                alt=""
                sizes="12vw"
                className="aspect-[3/4] w-full rotate-[15deg] rounded-[24px] shadow-[0px_3px_16px_0px_rgba(0,0,0,0.1)]"
              />
            </div>
            <div
              data-parallax="-85"
              className="absolute right-[-2%] top-[24%] z-20 hidden w-[14%] flex-col items-center lg:flex"
            >
              <Media
                resource={props.photos?.arrow}
                fallbackSrc={staticCdn('static-social-arrow-doodle.svg')}
                alt=""
                fit="contain"
                sizes="(min-width: 1024px) 6vw, 1px"
                className="h-auto w-[40%] -scale-y-100 -rotate-[34deg]"
              />
              <p className="mt-3 text-center text-[20px] font-semibold leading-[1.2] tracking-[0.02em] text-black">
                Kijk <span className="text-brand-text">achter</span> de schermen!
              </p>
            </div>
          </SocialParallax>

          <InstagramPhone
            live={props.instagramLive ?? false}
            handle={handle}
            phoneImage={
              <Media
                resource={props.photos?.phone}
                fallbackSrc={staticCdn('static-social-phone-hand.png')}
                alt={`Telefoon met de Instagram-feed van ${handle}`}
                sizes={PHONE_SIZES}
                skeleton={false}
                className="absolute inset-0 h-full w-full"
              />
            }
          />

          {/* Fade the bottom of the collage into the section background. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[55%] bg-gradient-to-b from-transparent to-[#e5f6f7]"
          />

          {/* Instagram badge */}
          <Link
            href={linkUrl}
            target={newTab ? '_blank' : undefined}
            rel={newTab ? 'noopener noreferrer' : undefined}
            className="absolute bottom-[4%] left-1/2 z-30 block -translate-x-1/2 rounded-[24px] border border-ink/5 bg-brand p-3 shadow-[-34px_33px_47px_0px_rgba(81,194,204,0.15),-8px_8px_26px_0px_rgba(81,194,204,0.2)] transition-transform hover:scale-[1.03] md:left-[56%] md:translate-x-0"
            style={{
              backgroundImage:
                'radial-gradient(140% 140% at 15% 0%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 55%)',
            }}
          >
            <span className="flex w-[281px] items-center gap-6">
              <Media
                resource={props.photos?.instagram}
                fallbackSrc={staticCdn('static-social-instagram.svg')}
                alt="Instagram"
                fit="contain"
                sizes="60px"
                className="size-[60px] shrink-0"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                {handle && (
                  <span className="text-[20px] font-bold leading-normal text-ink">{handle}</span>
                )}
                <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                  {linkLabel}
                  <ArrowIcon />
                </span>
              </span>
            </span>
          </Link>
        </div>
      </Section>
    </div>
  )
}
