'use client'

import Link from 'next/link'
import { type ReactNode, useState } from 'react'

import { Button } from '@rinsly-com/ui/button'
import { Tabs } from '@rinsly-com/ui/tabs'
import { cmsText } from '@rinsly-com/site-core'

import type { Page } from '@/payload-types'
import { ArrowIcon } from '@/components/frontend/ui/ArrowIcon'
import { hrefFor, type LinkFields } from '@/components/frontend/ui/CMSLink'
import { Modal } from '@/components/frontend/ui/Modal'
import { staticCdn } from '@/lib/staticCdn'

type ServicesBlock = Extract<NonNullable<Page['layout']>[number], { blockType: 'services' }>
/** A service card as stored in the CMS — the source of the `details` shape. */
type CMSServiceCard = NonNullable<NonNullable<ServicesBlock['tabs']>[number]['cards']>[number]

type CardData = {
  number?: string | null
  title?: string | null
  description?: string | null
  link?: LinkFields | null
  id?: string | null
  /** Raw read-more rich text; Services.tsx renders it into `detailsNode`. */
  details?: CMSServiceCard['details']
  /** Tabler icon component name from the CMS (e.g. "IconHeart"). */
  icon?: string | null
  /**
   * Server-rendered icon element for the white circle, injected by the parent
   * server component (Services.tsx). Kept as a node so the Tabler icon barrel
   * stays server-side and no icon JS ships to the browser.
   */
  iconNode?: ReactNode
  /**
   * Server-rendered `details` rich text, injected by Services.tsx the same way
   * as `iconNode` so the lexical renderer never ships to the browser. When set,
   * the card's read-more link opens the dialog instead of navigating.
   */
  detailsNode?: ReactNode
}

export type TabData = {
  label?: string | null
  cards?: CardData[] | null
  id?: string | null
}

const READ_MORE_CLASSES =
  'inline-flex items-center gap-2.5 text-sm font-medium text-ink transition-opacity hover:opacity-80'

function ServiceCard({
  card,
  index,
  onOpenDetails,
}: {
  card: CardData
  index: number
  /** Set when the card has `details` rich text — opens the dialog. */
  onOpenDetails?: () => void
}) {
  return (
    <article className="relative flex w-full flex-col gap-[42px] overflow-hidden rounded-3xl bg-brand p-8 md:w-[calc(50%-12px)] lg:w-[calc((100%-48px)/3)]">
      {/* Decorative blurred blob shine (per design) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={staticCdn('static-services-blob-shine.svg')}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -left-1/4 top-1/2 w-[180%] max-w-none rotate-[147deg] select-none"
      />
      <div className="relative flex w-full flex-col gap-8">
        <div className="flex w-full items-start justify-between gap-9">
          <div
            className="flex size-[60px] shrink-0 items-center justify-center rounded-full bg-white text-brand-text"
            aria-hidden="true"
          >
            {card.iconNode}
          </div>
          <p className="text-xl font-bold text-ink">
            {card.number ?? String(index + 1).padStart(2, '0')}
          </p>
        </div>
        <div className="flex flex-col gap-3 text-ink">
          <h3 className="text-lg font-bold leading-[1.5]">{card.title ?? ''}</h3>
          <p className="text-sm font-medium leading-[1.5]">{card.description ?? ''}</p>
        </div>
        {onOpenDetails ? (
          <Button
            type="button"
            onClick={onOpenDetails}
            className={`self-start ${READ_MORE_CLASSES}`}
          >
            {cmsText(card.link?.label, 'Lees verder')}
            <ArrowIcon />
          </Button>
        ) : (
          <Link
            href={hrefFor(card.link)}
            target={card.link?.newTab ? '_blank' : undefined}
            rel={card.link?.newTab ? 'noopener noreferrer' : undefined}
            className={READ_MORE_CLASSES}
          >
            {cmsText(card.link?.label, 'Lees verder')}
            <ArrowIcon />
          </Link>
        )}
      </div>
      {/* Watermark logo bottom-right */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={staticCdn('static-services-card-logo.svg')}
        alt=""
        aria-hidden="true"
        className="relative ml-auto size-[88px] opacity-25"
      />
    </article>
  )
}

const DETAILS_TITLE_ID = 'service-details-title'

/**
 * Whether a card's read-more opens the dialog instead of navigating. Cards
 * carry read-more content (`details`) far more often than a real destination,
 * so the dialog is the default: only a card with an actual link target and no
 * read-more content navigates away.
 */
function opensDialog(card: CardData): boolean {
  return Boolean(card.detailsNode) || hrefFor(card.link) === '#'
}

/**
 * Interactive tab switcher for the Services block. Clicking a tab pill shows
 * that tab's service cards; clicking the read-more link of a card that has
 * `details` rich text opens it in a dialog. Client component (owns the
 * active-tab and open-card state); the surrounding section header and each
 * card's icon + details rich text stay server-rendered in Services.tsx.
 */
export function ServicesTabs({ tabs }: { tabs: TabData[] }) {
  const [active, setActive] = useState(0)
  const [openCard, setOpenCard] = useState<number | null>(null)
  const activeTab = tabs[active] ?? tabs[0]
  const cards = activeTab?.cards ?? []
  const detailsCard = openCard === null ? null : (cards[openCard] ?? null)

  return (
    <div className="w-full">
      <Tabs.Root
        value={active}
        onValueChange={(value) => {
          setActive(value as number)
          setOpenCard(null)
        }}
        className="flex w-full flex-col gap-6 md:gap-12"
      >
        <Tabs.List className="flex flex-wrap justify-center gap-3 md:gap-6">
          {tabs.map((tab, i) => (
            <Tabs.Tab
              key={tab.id ?? i}
              value={i}
              onClick={() => setOpenCard(null)}
              className={(state) =>
                state.active
                  ? 'flex items-center rounded-[14px] bg-brand px-[18px] py-4 text-sm font-medium text-ink transition-colors md:py-6'
                  : 'flex items-center rounded-[14px] border border-ink/5 bg-white px-[18px] py-4 text-sm font-medium text-ink transition-colors hover:bg-brand/5 md:py-6'
              }
            >
              {tab.label ?? ''}
            </Tabs.Tab>
          ))}
        </Tabs.List>

        {tabs.map((tab, tabIndex) => (
          <Tabs.Panel
            key={tab.id ?? tabIndex}
            value={tabIndex}
            className="flex w-full flex-wrap justify-center gap-6"
          >
            {(tab.cards ?? []).map((card, i) => (
              <ServiceCard
                key={card.id ?? i}
                card={card}
                index={i}
                onOpenDetails={opensDialog(card) ? () => setOpenCard(i) : undefined}
              />
            ))}
          </Tabs.Panel>
        ))}
      </Tabs.Root>

      {/* Read-more dialog for the card that has `details` rich text.
          Outside the tab panels so switching tabs does not unmount it before
          the close state lands. */}
      <Modal
        open={detailsCard !== null}
        onClose={() => setOpenCard(null)}
        labelledBy={DETAILS_TITLE_ID}
        className="w-[min(720px,calc(100vw-2rem))] rounded-3xl bg-white p-0"
      >
        {detailsCard && (
          <div className="flex flex-col gap-6 pr-10">
            {/* items-center, not items-start: the icon sits in a fixed 60px
                circle while the title is 1–3 lines, so top-aligning left the
                title riding high against the circle. */}
            <div className="flex items-center gap-4">
              <div
                className="flex size-[60px] shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand-text"
                aria-hidden="true"
              >
                {detailsCard.iconNode}
              </div>
              <h2
                id={DETAILS_TITLE_ID}
                className="text-xl font-bold leading-[1.3] text-black md:text-2xl"
              >
                {detailsCard.title ?? ''}
              </h2>
            </div>
            {/* Until an editor fills the card's read-more rich text, show the
                short card description so the dialog is never empty. */}
            <div className="rich-text text-sm font-medium leading-[1.6] text-ink">
              {detailsCard.detailsNode ?? <p>{detailsCard.description ?? ''}</p>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
