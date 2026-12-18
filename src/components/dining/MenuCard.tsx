import {
  Bean,
  CakeSlice,
  Coffee,
  Cookie,
  CupSoda,
  IceCreamCone,
  Smile,
  UtensilsCrossed,
} from 'lucide-react'

import { CardFrame, CardSeal, CardWatermark, GoldRule } from '@/components/ui/Ornaments'
import { WavePhoto } from '@/components/ui/WavePhoto'
import { cn } from '@/lib/cn'
import type { Media, MenuItem } from '@/payload-types'

type Kind = 'ice-cream' | 'iced' | 'brew' | 'hot' | 'mains' | 'snacks' | 'kids' | 'desserts' | 'drinks'

/**
 * Seal icon: by category, and for coffee by kind of drink. Iced is read from the name only
 * ("hot or iced" in a description stays hot).
 */
function kindOf(category: MenuItem['category'], name: string, description: string): Kind {
  const text = `${name} ${description}`
  if (/affogato|ice cream|es krim/i.test(text)) return 'ice-cream'
  if (category !== 'coffee') return category
  if (/^es\b|\biced\b|mont blanc/i.test(name)) return 'iced'
  if (/v60|manual|brew|seduh|kopi bali|single-origin/i.test(text)) return 'brew'
  return 'hot'
}

function KindIcon({ kind }: { kind: Kind }) {
  const props = { strokeWidth: 1.9 }
  switch (kind) {
    case 'ice-cream':
      return <IceCreamCone {...props} />
    case 'iced':
    case 'drinks':
      return <CupSoda {...props} />
    case 'brew':
      return <Bean {...props} />
    case 'hot':
      return <Coffee {...props} />
    case 'snacks':
      return <Cookie {...props} />
    case 'kids':
      return <Smile {...props} />
    case 'desserts':
      return <CakeSlice {...props} />
    default:
      return <UtensilsCrossed {...props} />
  }
}

/**
 * Menu card (guest favourites on cream, coffee on the dark section): photo with the water-line edge, an
 * editorial number, a gold seal with an icon for the dish or drink, a short gold rule and a faint Nawa Sanga
 * ornament. Lifts with a gold frame on hover, like the experience cards on Home.
 */
export function MenuCard({
  tone = 'light',
  category,
  name,
  description,
  note,
  price,
  image,
  index,
  className,
  ...marker
}: {
  tone?: 'light' | 'dark'
  category: MenuItem['category']
  name: string
  description?: string | null
  note?: string | null
  /** Formatted price; empty when hidden. */
  price?: string
  image?: Media | number | null
  index: number
  className?: string
  /** F-15 staging marker, from temp(doc). */
  'data-unverified'?: ''
}) {
  const dark = tone === 'dark'
  return (
    <li
      {...marker}
      className={cn(
        'lift-card group relative @container isolate flex flex-col overflow-hidden rounded-card',
        dark ? 'border border-white/12 bg-primary' : 'lift-light bg-surface',
        className,
      )}
    >
      <WavePhoto
        media={image}
        placeholder={name}
        edge={dark ? 'text-primary' : 'text-surface'}
        className="aspect-square @min-[15rem]:aspect-[4/3] @min-[28rem]:aspect-[16/10] @min-[48rem]:aspect-[21/9]"
        sizes="(min-width: 1024px) 33vw, 50vw"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 flex justify-end bg-linear-to-b from-foreground/55 to-transparent p-2.5 pb-8 @min-[15rem]:p-4 @min-[15rem]:pb-12"
        >
          <span className="font-display-italic text-[20px] leading-none text-white [text-shadow:0_2px_12px_rgb(0_0_0/0.5)] @min-[15rem]:text-[26px]">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>
      </WavePhoto>

      <div
        className={cn(
          'relative -mt-px flex flex-1 flex-col gap-1 px-3.5 pt-3 pb-4 @min-[15rem]:gap-1.5 @min-[15rem]:px-5 @min-[15rem]:pb-5',
          dark ? 'bg-primary' : 'bg-surface',
        )}
      >
        <CardWatermark tone={tone} />
        <CardSeal tone={tone}>
          <KindIcon kind={kindOf(category, name, description ?? '')} />
        </CardSeal>
        <div className="relative flex flex-col gap-0.5 pr-11 @min-[15rem]:pr-14">
          <h3
            className={cn(
              'text-[18px] leading-tight font-bold @min-[15rem]:text-[22px]',
              dark ? 'text-white' : 'text-foreground',
            )}
          >
            {name}
          </h3>
          {price && (
            <strong className={cn('whitespace-nowrap', dark ? 'text-accent-on-dark' : 'text-primary')}>{price}</strong>
          )}
        </div>
        <GoldRule tone={tone} className="my-0.5" />
        {description && (
          <p
            className={cn(
              'relative text-caption @min-[15rem]:text-small',
              dark ? 'text-white/75' : 'text-muted-foreground',
            )}
          >
            {description}
          </p>
        )}
        {note && (
          <span
            className={cn(
              'relative mt-auto pt-1 text-caption font-semibold',
              dark ? 'text-accent-on-dark' : 'text-accent-text',
            )}
          >
            {note}
          </span>
        )}
      </div>

      <CardFrame tone={tone} />
    </li>
  )
}
