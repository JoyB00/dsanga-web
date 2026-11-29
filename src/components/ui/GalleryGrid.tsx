'use client'

import Image from 'next/image'
import { useCallback, useMemo, useState } from 'react'

import { cn } from '@/lib/cn'
import { Lightbox, type LightboxStrings } from './Lightbox'

export type GalleryItem = {
  id: number | string
  src: string
  thumb: string
  alt: string
  caption?: string | null
  /** Width / height, so the viewer can size each photo before it loads. */
  ratio?: number
  category?: string | null
  /** F-15 staging marker, computed on the server. */
  marker?: { 'data-unverified'?: '' }
}

type Strings = LightboxStrings & {
  filterLabel: string
  all: string
  categories: Record<string, string>
  open: string
}

/**
 * F-04 gallery: category filter + full-screen photo viewer (Lightbox.tsx).
 */
export function GalleryGrid({ items, t }: { items: GalleryItem[]; t: Strings }) {
  const [filter, setFilter] = useState<string>('all')
  const [index, setIndex] = useState<number | null>(null)

  const categories = useMemo(
    () => Object.keys(t.categories).filter((key) => items.some((item) => item.category === key)),
    [items, t.categories],
  )
  const visible = useMemo(() => (filter === 'all' ? items : items.filter((i) => i.category === filter)), [items, filter])
  const slides = useMemo(
    () =>
      visible.map(({ id, src, alt, caption, ratio, category }) => ({
        id,
        src,
        alt,
        caption,
        ratio,
        label: category ? t.categories[category] : null,
      })),
    [visible, t.categories],
  )
  const open = (i: number) => setIndex(i)
  const onClose = useCallback(() => setIndex(null), [])

  return (
    <div className="flex flex-col gap-6">
      {categories.length > 1 && (
        <div role="group" aria-label={t.filterLabel} className="flex flex-wrap gap-2">
          {['all', ...categories].map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                'min-h-touch cursor-pointer rounded-full border-2 px-5 text-small font-bold transition-colors',
                filter === key
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-input-border bg-surface text-foreground hover:border-primary',
              )}
            >
              {key === 'all' ? t.all : t.categories[key]}
            </button>
          ))}
        </div>
      )}

      <ul data-stagger className="columns-2 gap-3 md:columns-3 md:gap-4 lg:columns-4">
        {visible.map((item, i) => (
          <li key={item.id} {...item.marker} className="mb-3 break-inside-avoid md:mb-4">
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={`${t.open}: ${item.alt}`}
              className={cn(
                'group relative block w-full cursor-zoom-in overflow-hidden rounded-card bg-placeholder',
                // Same staggered rhythm as the Home photo mosaic.
                i % 4 === 0 || i % 4 === 3 ? 'aspect-[3/4]' : 'aspect-[4/3]',
              )}
            >
              <Image
                src={item.thumb}
                alt=""
                fill
                loading={i < 4 ? 'eager' : 'lazy'}
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>

      <Lightbox
        items={slides}
        index={index}
        onIndexChange={setIndex}
        onClose={onClose}
        t={t}
      />
    </div>
  )
}
