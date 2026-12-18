import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import type { Media } from '@/payload-types'
import { CmsImage } from './CmsImage'
import { NawaSanga } from './NawaSanga'
import { WaveEdge } from './WaveEdge'

/**
 * Experience card (layout v3): photo with a water-line edge over a green panel. On the photo a glass
 * category chip and an editorial number; in the panel a faint Nawa Sanga ornament and a gold arrow button.
 * Hover lifts the card, draws a gold frame, fills the button and turns the ornament a little.
 * The whole card is one link named by its title, so it must not contain other buttons or links.
 */
export function WaveCard({
  href,
  image,
  title,
  text,
  badge,
  index,
  kicker,
  icon,
  cta,
  ...marker
}: {
  href: string
  image?: Media | number | null
  title: string
  text?: string | null
  /** e.g. "Coming soon"; takes the number's place. */
  badge?: string
  /** Position in the list, shown as 01, 02… */
  index?: number
  /** Category on the chip, e.g. "Pool". */
  kicker?: string
  /** Small icon on the chip (decorative). */
  icon?: ReactNode
  /** Label beside the arrow, e.g. "Explore". */
  cta?: string
  /** F-15 staging marker, from temp(doc). */
  'data-unverified'?: ''
}) {
  const number = index === undefined ? null : String(index + 1).padStart(2, '0')
  return (
    <Link
      {...marker}
      href={href}
      className="lift-card group relative isolate flex h-full flex-col overflow-hidden rounded-card bg-primary text-white no-underline hover:text-white"
    >
      <div className="zoom-media relative overflow-hidden text-primary">
        {/* Phones: a card that fills the row turns landscape instead of very tall. */}
        <CmsImage
          media={image}
          placeholder={title}
          sizes="(min-width: 1024px) 25vw, 50vw"
          className="aspect-square w-full @min-[14rem]:aspect-[4/5] @min-[30rem]:aspect-[4/3] @min-[48rem]:aspect-[21/9] max-sm:@min-[20rem]:aspect-[3/2]"
        />
        {(kicker || number || badge) && (
          <div
            aria-hidden={!badge}
            className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-linear-to-b from-foreground/60 to-transparent p-2.5 pb-10 @min-[15rem]:p-4 @min-[15rem]:pb-14"
          >
            {kicker ? (
              <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/25 bg-foreground/55 px-2 py-1 text-[11px] font-bold tracking-[0.14em] text-white uppercase @min-[15rem]:px-3 @min-[15rem]:py-1.5">
                {icon && <span className="shrink-0 text-accent-on-dark [&>svg]:size-3.5">{icon}</span>}
                <span className="truncate @max-[12rem]:sr-only">{kicker}</span>
              </span>
            ) : (
              <span />
            )}
            {badge ? (
              <span className="badge-soon shrink-0">{badge}</span>
            ) : (
              number && (
                <span className="font-display-italic shrink-0 text-[22px] leading-none text-white [text-shadow:0_2px_12px_rgb(0_0_0/0.5)] @max-[12rem]:hidden @min-[15rem]:text-[28px]">
                  {number}
                </span>
              )
            )}
          </div>
        )}
        <WaveEdge className="h-8 @min-[15rem]:h-12" />
      </div>

      <div className="relative -mt-px flex flex-1 flex-col gap-1 overflow-hidden bg-primary px-4 pt-1 pb-4 @min-[15rem]:px-5 @min-[15rem]:pb-5">
        <NawaSanga className="pointer-events-none absolute -right-10 -bottom-12 size-40 text-accent-on-dark opacity-[0.13] transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:rotate-45 @min-[15rem]:size-48" />
        <h3 className="relative text-[20px] leading-tight text-white @min-[15rem]:text-[25px]">{title}</h3>
        {text && <p className="relative hidden text-small text-white/80 @min-[15rem]:mb-3 @min-[15rem]:block">{text}</p>}
        <div className="relative mt-auto flex items-center justify-between gap-3 pt-3 @min-[15rem]:border-t @min-[15rem]:border-white/12 @min-[15rem]:pt-4">
          {cta && (
            <span className="text-[12px] font-bold tracking-[0.18em] text-accent-on-dark uppercase @max-[15rem]:hidden">
              {cta}
            </span>
          )}
          <span
            aria-hidden="true"
            className="ml-auto inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-accent-on-dark/60 text-accent-on-dark transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:border-accent-on-dark group-hover:bg-accent-on-dark group-hover:text-primary group-focus-visible:bg-accent-on-dark group-focus-visible:text-primary @min-[15rem]:size-10"
          >
            <ArrowRight className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:translate-x-0.5 @min-[15rem]:size-5" />
          </span>
        </div>
      </div>

      {/* Gold frame on hover / keyboard focus */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] ring-1 ring-accent-on-dark/0 transition-[box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ring-inset group-hover:ring-accent-on-dark/70 group-focus-visible:ring-2 group-focus-visible:ring-accent-on-dark"
      />
    </Link>
  )
}
