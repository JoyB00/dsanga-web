'use client'

import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, type PointerEvent } from 'react'

import { trackEvent } from '@/lib/analytics'
import { cn } from '@/lib/cn'
import { WaveEdge } from './ui/WaveEdge'
import { WhatsAppIcon } from './WhatsAppIcon'

export type WelcomeSlide = {
  id: string
  title: string
  category: string | null
  summary: string | null
  image: string | null
  imageAlt: string
  price: string | null
  originalPrice: string | null
  priceUnit: string | null
  saving: string | null
  validUntil: string
  /** End of the last valid day, ISO with offset. */
  endsAt: string
  whatsapp: string | null
  isNew: boolean
}

type Strings = {
  eyebrow: string
  eyebrowNew: string
  endsIn: string
  units: { d: string; h: string; m: string; s: string }
  allOffers: string
  close: string
  previous: string
  next: string
  slide: string
  label: string
  play: string
  pause: string
  book: string
}

/** Offer ids this browser has already been shown; a new offer shows the popup again. */
const STORAGE = 'dsanga_offers_seen'
/** Let the visitor see the page first. */
const DELAY = 3000
const AUTOPLAY = 7000
const CONSENT_BANNER = '[data-consent-banner]'

function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE) ?? '[]')
  } catch {
    return []
  }
}
function writeSeen(ids: string[]) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify([...new Set([...readSeen(), ...ids])].slice(-50)))
  } catch {
    // Private mode or blocked storage: the popup may show again next visit, which is fine.
  }
}

/**
 * Welcome popup with the newest offers (first visit, and again only when a new offer is published).
 * - Opens 3 s after the page loads, after the cookie banner has been answered, never over another
 *   dialog, never on the Offers page itself, never in automated browsers. `?offer-preview` forces it
 *   (handy for checking a new offer).
 * - Nothing is loaded until it opens: the photos and countdown only render inside the open dialog.
 * - Native modal <dialog>: focus stays inside, Esc / backdrop / × close it. Several offers rotate
 *   every 7 s (pause button; hover and focus pause too); arrows, dots and swipe move between them.
 */
export function WelcomeOfferDialog({
  slides,
  offersHref,
  t,
}: {
  slides: WelcomeSlide[]
  offersHref: string
  t: Strings
}) {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hold, setHold] = useState(false)
  const [reduced, setReduced] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const swipe = useRef<number | null>(null)
  const pathname = usePathname()
  const titleId = useId()
  const count = slides.length
  const current = slides[index]

  // Decide once per page load whether to show it.
  useEffect(() => {
    const force = new URLSearchParams(location.search).has('offer-preview')
    if (!force) {
      if (navigator.webdriver || pathname === offersHref) return
      const seen = readSeen()
      if (slides.every((s) => seen.includes(s.id))) return
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    let observer: MutationObserver | undefined
    const show = () => {
      // Wait for the cookie choice; a modal on top would make the banner unreachable.
      if (document.querySelector(CONSENT_BANNER)) {
        observer = new MutationObserver(() => {
          if (document.querySelector(CONSENT_BANNER)) return
          observer?.disconnect()
          timer = setTimeout(show, 800)
        })
        observer.observe(document.body, { childList: true, subtree: true })
        return
      }
      if (document.querySelector('dialog[open]')) {
        timer = setTimeout(show, 2000)
        return
      }
      setReduced(matchMedia('(prefers-reduced-motion: reduce)').matches)
      setOpen(true)
      writeSeen(slides.map((s) => s.id))
      trackEvent('promo_popup_view', { offer: slides[0]?.title })
    }
    timer = setTimeout(show, force ? 300 : DELAY)
    return () => {
      clearTimeout(timer)
      observer?.disconnect()
    }
    // Once per load: the layout (and this component) stays mounted across page navigations.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const el = dialog.current
    if (!open || !el || el.open) return
    el.showModal()
    // Focus the dialog itself, not its first control (no stray focus ring on a carousel dot).
    el.focus()
  }, [open])

  const close = useCallback(() => {
    if (reduced) {
      dialog.current?.close()
      setOpen(false)
      return
    }
    setClosing(true)
    setTimeout(() => {
      dialog.current?.close()
      setOpen(false)
      setClosing(false)
    }, 220)
  }, [reduced])

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count])

  // Auto-rotate several offers.
  const autoplay = open && count > 1 && !paused && !hold && !reduced
  useEffect(() => {
    if (!autoplay) return
    const timer = setTimeout(() => go(index + 1), AUTOPLAY)
    return () => clearTimeout(timer)
  }, [autoplay, index, go])

  const onPointerDown = (e: PointerEvent) => {
    swipe.current = e.pointerType === 'mouse' ? null : e.clientX
  }
  const onPointerUp = (e: PointerEvent) => {
    const start = swipe.current
    swipe.current = null
    if (start === null || count < 2) return
    const dx = e.clientX - start
    if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1))
  }

  if (!count) return null

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-closing={closing || undefined}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => e.target === dialog.current && close()}
      onKeyDown={(e) => {
        if (count < 2) return
        if (e.key === 'ArrowRight') go(index + 1)
        else if (e.key === 'ArrowLeft') go(index - 1)
      }}
      className="welcome-offer m-auto outline-none max-h-[min(92dvh,46rem)] w-[min(100vw-1.5rem,58rem)] max-w-none overflow-hidden rounded-media bg-surface p-0 text-foreground shadow-[0_30px_80px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(12_24_18/0.62)] backdrop:backdrop-blur-[3px]"
    >
      {open && current && (
        <div
          className="flex max-h-[inherit] flex-col overflow-y-auto overscroll-contain md:grid md:min-h-[37rem] md:grid-cols-[1.05fr_1fr] md:overflow-hidden"
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setHold(false)}
          onFocus={() => setHold(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
          aria-roledescription={count > 1 ? 'carousel' : undefined}
          aria-label={t.label}
        >
          {/* Photo side */}
          <div
            className="relative aspect-[16/11] max-h-[38dvh] w-full shrink-0 touch-pan-y overflow-hidden bg-primary text-surface md:aspect-auto md:max-h-none md:min-h-[32rem]"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
          >
            {slides.map((slide, i) =>
              slide.image ? (
                <div
                  key={slide.id}
                  aria-hidden={i !== index}
                  className={cn(
                    'absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none',
                    i === index ? 'opacity-100' : 'opacity-0',
                  )}
                >
                  <Image
                    src={slide.image}
                    alt={i === index ? slide.imageAlt : ''}
                    fill
                    loading="eager"
                    sizes="(min-width: 768px) 480px, 100vw"
                    className={cn('object-cover', i === index && 'wo-kenburns')}
                  />
                </div>
              ) : null,
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-[rgb(0_0_0/0.45)] via-transparent via-45% to-[rgb(0_0_0/0.15)]"
            />

            {current.saving && (
              <span
                key={`save-${current.id}`}
                className="wo-stamp wo-sheen absolute top-4 left-4 flex size-24 -rotate-12 flex-col items-center justify-center overflow-hidden rounded-full bg-accent-on-dark text-center leading-tight font-extrabold text-foreground shadow-raised md:top-6 md:left-6 md:size-28"
              >
                <Sparkles className="mb-0.5 size-4" aria-hidden="true" />
                <span className="px-2 text-[13px] md:text-[15px]">{current.saving}</span>
              </span>
            )}

            {count > 1 && (
              <div className="absolute inset-x-3 bottom-7 flex items-center justify-between gap-3 sm:inset-x-4 sm:bottom-9 md:bottom-6 md:left-6">
                <div className="flex items-center gap-2">
                  {slides.map((slide, i) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => go(i)}
                      aria-label={t.slide.replace('{i}', String(i + 1)).replace('{n}', String(count))}
                      aria-current={i === index}
                      className="group/dot inline-flex h-11 cursor-pointer items-center"
                    >
                      <span
                        className={cn(
                          'relative block h-1.5 overflow-hidden rounded-full bg-white/45 transition-all duration-300',
                          i === index ? 'w-10' : 'w-4 group-hover/dot:bg-white/75',
                        )}
                      >
                        {i === index && (
                          <span
                            key={`${index}-${autoplay}`}
                            className={cn('absolute inset-0 origin-left rounded-full bg-white', autoplay && 'wo-progress')}
                            style={{ animationDuration: `${AUTOPLAY}ms` }}
                          />
                        )}
                      </span>
                    </button>
                  ))}
                  {!reduced && (
                    <button
                      type="button"
                      onClick={() => setPaused((p) => !p)}
                      aria-label={paused ? t.play : t.pause}
                      className="ml-1 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/45"
                    >
                      {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
                    </button>
                  )}
                </div>
                {/* Phones: dots and swipe (the arrows would sit under the close button when scrolled). */}
                <div className="flex gap-2 max-sm:hidden">
                  <button
                    type="button"
                    onClick={() => go(index - 1)}
                    aria-label={t.previous}
                    className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/90 text-foreground shadow-raised transition-transform hover:scale-105 active:scale-95"
                  >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(index + 1)}
                    aria-label={t.next}
                    className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/90 text-foreground shadow-raised transition-transform hover:scale-105 active:scale-95"
                  >
                    <ChevronRight className="size-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
            <WaveEdge className="h-7 md:hidden" />
          </div>

          {/* Text side: re-keyed per offer so its lines rise in again. On phones the buttons stay
              pinned to the bottom while the text scrolls on short screens. */}
          <div
            key={current.id}
            aria-live={hold || paused || reduced ? 'polite' : 'off'}
            className="flex shrink-0 flex-col gap-3.5 px-5 pt-2 pb-6 sm:gap-4 sm:px-6 sm:pb-7 md:shrink md:overflow-y-auto md:px-10 md:py-10"
          >
            <span className="wo-in inline-flex items-center gap-1.5 self-start rounded-full bg-tint-mint px-3.5 py-1.5 text-caption font-bold tracking-[0.14em] text-primary uppercase">
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
              {current.isNew ? t.eyebrowNew : t.eyebrow}
            </span>
            <div className="wo-in flex flex-col gap-1.5" style={{ animationDelay: '60ms' }}>
              {current.category && (
                <span className="text-caption font-bold tracking-[0.16em] text-accent-text uppercase">
                  {current.category}
                </span>
              )}
              <h2 id={titleId} className="text-[26px] leading-[1.08] sm:text-[30px] md:text-[38px]">
                {current.title}
              </h2>
            </div>
            {current.summary && (
              <p className="wo-in line-clamp-3 text-muted-foreground" style={{ animationDelay: '120ms' }}>
                {current.summary}
              </p>
            )}

            <Countdown endsAt={current.endsAt} label={t.endsIn} units={t.units} fallback={current.validUntil} />

            {current.price && (
              <p className="wo-in flex flex-wrap items-baseline gap-x-3 gap-y-1" style={{ animationDelay: '240ms' }}>
                {current.originalPrice && (
                  <s className="text-body text-muted-foreground">{current.originalPrice}</s>
                )}
                <strong className="font-display text-[34px] leading-none text-primary lining-nums sm:text-[40px] md:text-[46px]">
                  {current.price}
                </strong>
                {current.priceUnit && <span className="text-small text-muted-foreground">{current.priceUnit}</span>}
              </p>
            )}

            <div className="wo-in mt-auto flex flex-col flex-wrap gap-2.5 pt-2 sm:flex-row [&>*]:whitespace-nowrap max-md:sticky max-md:bottom-0 max-md:-mx-5 max-md:-mb-6 max-md:bg-surface max-md:px-5 max-md:pt-4 max-md:pb-5 max-md:shadow-[0_-12px_16px_-12px_rgb(0_0_0/0.12)] sm:max-md:-mx-6 sm:max-md:-mb-7 sm:max-md:px-6" style={{ animationDelay: '300ms' }}>
              {current.whatsapp && (
                <a
                  href={current.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex-1 justify-center"
                  onClick={() => trackEvent('promo_popup_click', { offer: current.title, target: 'whatsapp' })}
                >
                  <WhatsAppIcon className="size-5" />
                  {t.book}
                </a>
              )}
              <Link
                href={offersHref}
                onClick={() => {
                  trackEvent('promo_popup_click', { offer: current.title, target: 'offers' })
                  close()
                }}
                className={cn(current.whatsapp ? 'btn-outline' : 'btn-primary', 'flex-1 justify-center')}
              >
                {t.allOffers}
                <ArrowRight className="size-5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={close}
        aria-label={t.close}
        className="absolute top-3 right-3 z-10 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/90 text-foreground shadow-raised backdrop-blur-sm transition-transform hover:rotate-90 hover:bg-white motion-reduce:transition-none"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </dialog>
  )
}

/** Days / hours / minutes / seconds until the offer ends; just the end date when it is months away. */
function Countdown({
  endsAt,
  label,
  units,
  fallback,
}: {
  endsAt: string
  label: string
  units: Strings['units']
  fallback: string
}) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const left = Math.max(0, Date.parse(endsAt) - now)
  const days = Math.floor(left / 86_400_000)
  if (!left || days > 60) {
    return (
      <p className="wo-in text-small font-semibold text-muted-foreground" style={{ animationDelay: '180ms' }}>
        {fallback}
      </p>
    )
  }
  const parts = [
    [days, units.d],
    [Math.floor(left / 3_600_000) % 24, units.h],
    [Math.floor(left / 60_000) % 60, units.m],
    [Math.floor(left / 1000) % 60, units.s],
  ] as const
  return (
    <div className="wo-in flex flex-col gap-2" style={{ animationDelay: '180ms' }}>
      <span className="text-caption font-bold tracking-[0.14em] text-muted-foreground uppercase">{label}</span>
      {/* Read once as the end date; the ticking numbers are hidden from screen readers. */}
      <span className="sr-only">{fallback}</span>
      <div aria-hidden="true" className="flex gap-1.5 sm:gap-2">
        {parts.map(([value, unit]) => (
          <span
            key={unit}
            className="flex min-w-13 flex-1 flex-col items-center rounded-xl bg-surface-alt px-1.5 py-2 sm:max-w-18 shadow-[inset_0_0_0_1px_var(--ds-color-border)]"
          >
            <span key={value} className="wo-tick font-display text-[22px] leading-none sm:text-[26px] font-bold text-primary lining-nums tabular-nums">
              {String(value).padStart(2, '0')}
            </span>
            <span className="mt-1 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">{unit}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
