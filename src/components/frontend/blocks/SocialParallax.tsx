'use client'

import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { type ReactNode, useRef } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export function SocialParallax({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 640px) and (prefers-reduced-motion: no-preference)', () => {
        const layers = gsap.utils.toArray<HTMLElement>('[data-parallax]', scope.current)
        const trigger = scope.current?.parentElement ?? scope.current
        const tweens = layers.map((el) =>
          gsap.to(el, {
            y: Number(el.dataset.parallax),
            ease: 'none',
            scrollTrigger: {
              trigger,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }),
        )
        return () => tweens.forEach((t) => t.scrollTrigger?.kill())
      })
      return () => mm.revert()
    },
    { scope },
  )

  return (
    <div ref={scope} className="contents">
      {children}
    </div>
  )
}

export default SocialParallax
