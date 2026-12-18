import type { ReactNode } from 'react'

import type { Media } from '@/payload-types'
import { cn } from '@/lib/cn'
import { CmsImage } from './CmsImage'
import { WaveEdge } from './WaveEdge'

/**
 * Photo with the water-line edge for the top of a card. The panel below needs `relative -mt-px` and the
 * matching background: bg-surface by default, bg-primary with edge="text-primary" on dark sections.
 */
export function WavePhoto({
  media,
  placeholder,
  sizes,
  className = 'aspect-[16/10]',
  edge = 'text-surface',
  children,
}: {
  media?: Media | number | null
  placeholder: string
  sizes: string
  className?: string
  /** Colour of the panel below, as a text-* class (the wave fills with currentColor). */
  edge?: string
  /** Badges placed on the photo. */
  children?: ReactNode
}) {
  return (
    <div className={cn('relative', edge)}>
      <div className="zoom-media overflow-hidden">
        <CmsImage
          media={media}
          placeholder={placeholder}
          size="card"
          sizes={sizes}
          className={cn('w-full', className)}
        />
      </div>
      <WaveEdge className="h-9" />
      {children}
    </div>
  )
}
