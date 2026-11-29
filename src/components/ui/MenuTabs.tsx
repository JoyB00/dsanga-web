'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'

import { cn } from '@/lib/cn'

export type MenuCategory = {
  id: string
  label: string
  items: {
    id: number | string
    name: string
    description?: string | null
    note?: string | null
    price: string
    /** Small square photo (Media thumb size). */
    image?: string | null
    marker?: { 'data-unverified'?: '' }
  }[]
}

export type MenuBookStrings = {
  label: string
  previous: string
  next: string
  page: string
  of: string
  end: string
}

/** Items per book page; a longer category continues on the next page. */
const PER_PAGE = 5
const DESKTOP = '(min-width: 768px)'
// fill: the leaf holds its last frame until React removes it (otherwise it snaps back for a
// frame and the old page flashes).
const TURN = { duration: 750, easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)', fill: 'forwards' } as const

type Page = { cat: number; items: MenuCategory['items'] }
/** A page turn in progress: `single` = one page at a time (phones), otherwise a two-page spread. */
type Turn = { from: number; to: number; single: boolean }

const spreadOf = (page: number) => Math.floor(page / 2)

/** Two-page spreads from md up. The server renders the spread layout; phones switch after hydration. */
function useWide() {
  return useSyncExternalStore(
    (onChange) => {
      const query = matchMedia(DESKTOP)
      query.addEventListener('change', onChange)
      return () => query.removeEventListener('change', onChange)
    },
    () => matchMedia(DESKTOP).matches,
    () => true,
  )
}

/**
 * The menu as a book: two facing pages from md up, one page on phones. The category tabs
 * (WAI-ARIA tabs: arrow keys, Home, End) open the book at that category; the arrows below and a
 * swipe turn the pages. A page turn is one leaf rotating in 3D (transform only, composited);
 * with reduced motion the pages simply change.
 *
 * Every page stays in the DOM, stacked in one grid cell per side, so the book is as tall as its
 * longest page and never jumps in height; only the open pages are visible.
 */
export function MenuTabs({ categories, t }: { categories: MenuCategory[]; t: MenuBookStrings }) {
  const pages = useMemo<Page[]>(
    () =>
      categories.flatMap((cat, i) => {
        const chunks: Page[] = []
        for (let start = 0; start < Math.max(cat.items.length, 1); start += PER_PAGE) {
          chunks.push({ cat: i, items: cat.items.slice(start, start + PER_PAGE) })
        }
        return chunks
      }),
    [categories],
  )
  const firstPage = useMemo(() => categories.map((_, i) => pages.findIndex((p) => p.cat === i)), [categories, pages])

  const [page, setPage] = useState(0)
  const [turn, setTurn] = useState<Turn | null>(null)
  const tabs = useRef<Array<HTMLButtonElement | null>>([])
  const leaf = useRef<HTMLDivElement>(null)
  const swipe = useRef<number | null>(null)
  const baseId = useId()
  const wide = useWide()

  useLayoutEffect(() => {
    const el = leaf.current
    if (!turn || !el) return
    const forward = turn.to > turn.from
    // Spread forward: the right page turns over to the left. Back: the left page turns to the right.
    // One page (phones): forward lifts the page away; back lays the previous page down on top.
    const [a, b] = turn.single
      ? forward ? [0, -180] : [-180, 0]
      : forward ? [0, -180] : [0, 180]
    const flip = el.animate([{ transform: `rotateY(${a}deg)` }, { transform: `rotateY(${b}deg)` }], TURN)
    const shades = [...el.querySelectorAll<HTMLElement>('[data-shade]')].map((s) =>
      s.animate([{ opacity: 0 }, { opacity: 0.28 }, { opacity: 0 }], TURN),
    )
    // The leaf holds its last frame (fill: forwards), which already shows the new page; React then
    // removes it and swaps the pages underneath in one commit, so no frame shows the old page.
    flip.onfinish = () => setTurn(null)
    return () => {
      flip.cancel()
      shades.forEach((s) => s.cancel())
    }
  }, [turn])

  if (!pages.length) return null
  const last = pages.length - 1
  const active = pages[page].cat

  const go = (target: number) => {
    const to = Math.min(Math.max(target, 0), last)
    if (to === page) return
    const single = !wide
    setPage(to)
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || (!single && spreadOf(to) === spreadOf(page))
    setTurn(still ? null : { from: page, to, single })
  }
  const step = (dir: 1 | -1) => {
    if (wide) go((spreadOf(page) + dir) * 2)
    else go(page + dir)
  }

  const focusTab = (index: number) => {
    const next = (index + categories.length) % categories.length
    go(firstPage[next])
    tabs.current[next]?.focus()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowRight') focusTab(index + 1)
    else if (e.key === 'ArrowLeft') focusTab(index - 1)
    else if (e.key === 'Home') focusTab(0)
    else if (e.key === 'End') focusTab(categories.length - 1)
    else return
    e.preventDefault()
  }

  const onPointerDown = (e: PointerEvent) => {
    swipe.current = e.pointerType === 'mouse' ? null : e.clientX
  }
  const onPointerUp = (e: PointerEvent) => {
    const start = swipe.current
    swipe.current = null
    if (start === null) return
    const dx = e.clientX - start
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1)
  }

  // Which pages lie open while a leaf is turning; the leaf carries the pages in between.
  const forward = turn ? turn.to > turn.from : false
  const openPage = turn?.single && !forward ? turn.from : page
  let left = spreadOf(page) * 2
  let right = left + 1
  if (turn && !turn.single) {
    if (forward) left = spreadOf(turn.from) * 2
    else right = spreadOf(turn.from) * 2 + 1
  }
  const leafPages = !turn
    ? null
    : turn.single
      ? { front: forward ? turn.from : turn.to, back: null }
      : forward
        ? { front: spreadOf(turn.from) * 2 + 1, back: spreadOf(turn.to) * 2 }
        : { front: spreadOf(turn.from) * 2, back: spreadOf(turn.to) * 2 + 1 }

  const renderPage = (index: number | null, side: 'left' | 'right') =>
    index !== null && index <= last ? (
      <BookPage page={pages[index]} category={categories[pages[index].cat]} number={index + 1} side={side} />
    ) : (
      <EndPage text={t.end} side={side} />
    )

  const spread = spreadOf(page)
  const spreadPages = `${spread * 2 + 1}${spread * 2 + 1 < pages.length ? `–${spread * 2 + 2}` : ''}`

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label={t.label} className="flex flex-wrap gap-2">
        {categories.map((cat, i) => (
          <button
            key={cat.id}
            ref={(el) => {
              tabs.current[i] = el
            }}
            id={`${baseId}-tab-${cat.id}`}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls={`${baseId}-panel`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => go(firstPage[i])}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'min-h-touch cursor-pointer rounded-full border-2 px-5 text-small font-bold transition-colors',
              i === active
                ? 'border-primary bg-primary text-on-primary'
                : 'border-input-border bg-surface text-foreground hover:border-primary',
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${categories[active].id}`}
        className="flex flex-col gap-4"
      >
        <div className="relative max-md:overflow-x-clip md:pb-2">
          {/* Page edges under the book */}
          <div aria-hidden="true" className="absolute inset-x-2 top-2 -bottom-1.5 rounded-card bg-surface-alt shadow-card md:bottom-0.5" />
          <div
            className="relative grid touch-pan-y rounded-card shadow-raised md:grid-cols-2"
            style={{ perspective: '2400px' }}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
          >
            {(['left', 'right'] as const).map((side) => (
              <div
                key={side}
                className={cn(
                  'grid max-md:col-start-1 max-md:row-start-1',
                  side === 'left' ? 'md:col-start-1' : 'md:col-start-2',
                )}
              >
                {pages.map((_, i) =>
                  i % 2 === (side === 'left' ? 0 : 1) ? (
                    <div
                      key={i}
                      className={cn(
                        '[grid-area:1/1]',
                        i === (side === 'left' ? left : right) ? 'md:visible' : 'md:invisible',
                        i === openPage ? 'max-md:visible' : 'max-md:invisible',
                      )}
                    >
                      {renderPage(i, side)}
                    </div>
                  ) : null,
                )}
                {side === 'right' && pages.length % 2 === 1 && (
                  <div className={cn('[grid-area:1/1] max-md:hidden', right === pages.length ? 'visible' : 'invisible')}>
                    <EndPage text={t.end} side="right" />
                  </div>
                )}
              </div>
            ))}

            {turn && leafPages && (
              <div
                ref={leaf}
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-y-0 [transform-style:preserve-3d]',
                  turn.single
                    ? 'inset-x-0 origin-left'
                    : forward
                      ? 'right-0 left-1/2 origin-left'
                      : 'right-1/2 left-0 origin-right',
                )}
              >
                <div className="absolute inset-0 [backface-visibility:hidden]">
                  {renderPage(leafPages.front, turn.single || forward ? 'right' : 'left')}
                  <div data-shade className="absolute inset-0 rounded-card bg-foreground opacity-0" />
                </div>
                <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  {leafPages.back === null ? (
                    <div className="h-full rounded-card bg-surface" />
                  ) : (
                    renderPage(leafPages.back, forward ? 'left' : 'right')
                  )}
                  <div data-shade className="absolute inset-0 rounded-card bg-foreground opacity-0" />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={wide ? spreadOf(page) === 0 : page === 0}
            aria-label={t.previous}
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-input-border bg-surface text-foreground transition-colors hover:border-primary disabled:cursor-default disabled:opacity-40 disabled:hover:border-input-border"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <p aria-live="polite" className="min-w-32 text-center text-small font-semibold text-muted-foreground tabular-nums">
            <span className="md:hidden">
              {t.page} {page + 1} {t.of} {pages.length}
            </span>
            <span className="max-md:hidden">
              {t.page} {spreadPages} {t.of} {pages.length}
            </span>
          </p>
          <button
            type="button"
            onClick={() => step(1)}
            disabled={wide ? spreadOf(page) === spreadOf(last) : page === last}
            aria-label={t.next}
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-input-border bg-surface text-foreground transition-colors hover:border-primary disabled:cursor-default disabled:opacity-40 disabled:hover:border-input-border"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}

/** Paper, rounded on the outer edge, shaded towards the spine (phones: the spine is on the left). */
function Paper({ side, children }: { side: 'left' | 'right'; children: ReactNode }) {
  return (
    <div
      className={cn(
        'relative h-full overflow-hidden bg-surface max-md:rounded-card',
        side === 'left' ? 'md:rounded-l-card' : 'md:rounded-r-card',
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(0_0_0/0.07),transparent_7%)]',
          side === 'left' && 'md:bg-[linear-gradient(to_left,rgb(0_0_0/0.08),transparent_9%)]',
          side === 'right' && 'md:bg-[linear-gradient(to_right,rgb(0_0_0/0.08),transparent_9%)]',
        )}
      />
      {/* Thin double gold frame, as on a printed menu */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-[14px] border border-accent/45 md:inset-3.5"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[15px] rounded-[10px] border border-accent/25 md:inset-[19px]"
      />
      {children}
    </div>
  )
}

function Ornament() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-2 text-accent">
      <span className="h-px w-10 bg-current" />
      <span className="size-1.5 rotate-45 bg-current" />
      <span className="h-px w-10 bg-current" />
    </div>
  )
}

function BookPage({
  page,
  category,
  number,
  side,
}: {
  page: Page
  category: MenuCategory
  number: number
  side: 'left' | 'right'
}) {
  return (
    <Paper side={side}>
      <div className="relative flex h-full flex-col px-6 py-8 sm:px-9 md:px-10 md:py-10 lg:px-14">
        <p className="text-center text-caption font-semibold tracking-[0.3em] text-muted-foreground uppercase">
          D’Sanga
        </p>
        <h3 className="mt-2 text-center font-display text-display-lg text-foreground">{category.label}</h3>
        <div className="mt-3">
          <Ornament />
        </div>
        <ul className="mt-8 flex flex-col gap-5">
          {page.items.map((item) => (
            <li key={item.id} {...item.marker} className="flex items-start gap-3.5 sm:gap-4">
              {item.image && (
                <Image
                  src={item.image}
                  alt=""
                  width={160}
                  height={160}
                  sizes="80px"
                  // Every page is already in the DOM; eager keeps the turning leaf's copies instant (cached).
                  loading="eager"
                  className="size-14 shrink-0 rounded-full object-cover shadow-[0_0_0_2px_var(--ds-color-accent-on-dark),0_6px_14px_rgb(60_40_10/0.18)] sm:size-[72px]"
                />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                <span className="font-bold text-foreground">{item.name}</span>
                <span aria-hidden="true" className="hidden min-w-6 flex-1 -translate-y-1 border-b-2 border-dotted border-input-border/70 sm:block" />
                {item.price && (
                  <span className="font-bold whitespace-nowrap text-primary sm:text-foreground">{item.price}</span>
                )}
              </div>
              {item.description && <span className="text-small text-muted-foreground">{item.description}</span>}
              {item.note && <span className="text-caption text-accent-text">{item.note}</span>}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-auto pt-10 text-center text-caption text-muted-foreground tabular-nums">— {number} —</p>
      </div>
    </Paper>
  )
}

/** Closing page opposite the last page of an odd-length menu. */
function EndPage({ text, side }: { text: string; side: 'left' | 'right' }) {
  return (
    <Paper side={side}>
      <div className="flex h-full min-h-64 flex-col items-center justify-center gap-4 p-10 text-center">
        <Ornament />
        <p className="font-display-italic text-h3 text-muted-foreground">{text}</p>
        <Ornament />
      </div>
    </Paper>
  )
}
