import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'
import { NawaSanga } from './NawaSanga'

/**
 * Card ornaments shared by every card on the site, so they speak one visual language: a faint Nawa Sanga
 * watermark, a gold seal on the water line, a short gold rule and a gold frame on hover. All decorative.
 * The card needs `group relative` (and `lift-card` for the hover lift, see globals.css).
 */
type Tone = 'light' | 'dark'

/**
 * Faint Nawa Sanga in the bottom-right corner; turns a little on hover. Put it first in a `relative` box and
 * make the content after it `relative`, or pass `behind` and give the card `isolate` instead.
 */
export function CardWatermark({
  tone = 'light',
  size = 'md',
  behind,
}: {
  tone?: Tone
  size?: 'sm' | 'md'
  behind?: boolean
}) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]', behind && '-z-10')}
    >
      <NawaSanga
        className={cn(
          'absolute transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:rotate-45',
          size === 'md' ? '-right-10 -bottom-12 size-40 @min-[15rem]:size-44' : '-right-8 -bottom-10 size-28',
          tone === 'dark' ? 'text-accent-on-dark opacity-[0.12]' : 'text-accent opacity-[0.14]',
        )}
      />
    </div>
  )
}

/**
 * Gold seal with an icon, sitting on the water line between photo and panel. Place it inside the panel
 * (`relative`): it centres on the panel's top edge. `ring` matches the panel colour.
 */
export function CardSeal({ tone = 'light', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'absolute top-0 right-3 z-10 inline-flex size-10 -translate-y-[65%] items-center justify-center rounded-full bg-accent-on-dark text-primary ring-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:rotate-12 @min-[15rem]:right-5 @min-[15rem]:size-12 [&>svg]:size-5 @min-[15rem]:[&>svg]:size-6',
        tone === 'dark'
          ? 'shadow-[0_6px_16px_rgb(0_0_0/0.35)] ring-primary'
          : 'shadow-[0_6px_16px_rgb(31_42_36/0.18)] ring-surface',
      )}
    >
      {children}
    </span>
  )
}

/** Short gold line under a card title. */
export function GoldRule({ tone = 'light', className }: { tone?: Tone; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative block h-0.5 w-8 shrink-0 rounded-full @min-[15rem]:w-10',
        tone === 'dark' ? 'bg-accent-on-dark/70' : 'bg-accent/70',
        className,
      )}
    />
  )
}

/** Gold frame drawn inside the card on hover and keyboard focus. Put it last in the card. */
export function CardFrame({ tone = 'light' }: { tone?: Tone }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 z-20 rounded-[inherit] ring-1 ring-transparent transition-[box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ring-inset group-focus-within:ring-2',
        tone === 'dark'
          ? 'group-hover:ring-accent-on-dark/70 group-focus-within:ring-accent-on-dark'
          : 'group-hover:ring-accent/60 group-focus-within:ring-accent',
      )}
    />
  )
}
