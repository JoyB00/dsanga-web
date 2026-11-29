import type { Media } from '@/payload-types'
import { cn } from '@/lib/cn'
import { mediaSrc } from '@/lib/media'
import { temp } from '@/lib/verification'
import { CmsImage } from './CmsImage'
import type { LightboxStrings } from './Lightbox'
import { PhotoLightbox } from './PhotoLightbox'

/** Tall, wide, wide, tall, … so every column ends at the same height (2 columns on phones, 4 from md). */
const isTall = (index: number) => index % 4 === 0 || index % 4 === 3

/**
 * Staggered photo wall under the packages (layout v3). Phones show the first four photos.
 * With `lightbox` strings, each photo opens the full-screen viewer (same as the Gallery page).
 */
export function PhotoMosaic({
  photos,
  columns = 4,
  lightbox,
}: {
  photos: Media[]
  columns?: 2 | 4
  lightbox?: LightboxStrings & { open: string }
}) {
  // Full rows of four only: an incomplete last row would leave uneven columns.
  if (photos.length < 4) return null
  // Four photos in four columns: one row of equal cards.
  const oneRow = columns === 4 && photos.length < 8
  const items = photos.slice(0, photos.length >= 8 ? 8 : 4)
  // Viewer slides: only photos that have a file (others show the sand placeholder).
  const slides = items.flatMap((m) => {
    const src = mediaSrc(m.sizes?.hero?.url || m.url, m.updatedAt)
    if (!src) return []
    const ratio = m.width && m.height ? m.width / m.height : undefined
    return [{ id: m.id, src, alt: m.alt, caption: m.caption, ratio }]
  })

  const list = (
    <ul className={cn('columns-2 gap-3 md:gap-4', columns === 4 && 'md:columns-4')}>
      {items.map((m, index) => {
        const image = (
          <CmsImage
            media={m}
            placeholder=""
            size="card"
            sizes="(min-width: 768px) 25vw, 50vw"
            className={cn('w-full', isTall(index) ? 'aspect-[3/4]' : 'aspect-[4/3]', oneRow && 'md:aspect-[4/5]')}
          />
        )
        const slide = slides.findIndex((s) => s.id === m.id)
        return (
          <li
            key={m.id}
            {...temp(m)}
            className={cn('group mb-3 break-inside-avoid md:mb-4', index >= 4 && 'max-md:hidden')}
          >
            {lightbox && slide >= 0 ? (
              <button
                type="button"
                data-lightbox={slide}
                aria-label={`${lightbox.open}: ${m.alt}`}
                className="zoom-media block w-full cursor-zoom-in overflow-hidden rounded-card"
              >
                {image}
              </button>
            ) : (
              <div className="zoom-media overflow-hidden rounded-card">{image}</div>
            )}
          </li>
        )
      })}
    </ul>
  )

  if (!lightbox || !slides.length) return list
  return (
    <PhotoLightbox items={slides} t={lightbox}>
      {list}
    </PhotoLightbox>
  )
}
