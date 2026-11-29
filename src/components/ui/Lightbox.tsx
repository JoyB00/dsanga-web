'use client'

import { ChevronLeft, ChevronRight, Maximize, Minimize, X, ZoomIn, ZoomOut } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'

import { cn } from '@/lib/cn'

export type LightboxItem = {
  id: number | string
  src: string
  alt: string
  caption?: string | null
  /** Width / height; photos without it are shown as 4:3. */
  ratio?: number
  /** Small label next to the counter, e.g. the photo category. */
  label?: string | null
}

export type LightboxStrings = {
  close: string
  previous: string
  next: string
  of: string
  zoomIn: string
  zoomOut: string
  fullscreen: string
  exitFullscreen: string
}

/** Shortest distance from the current photo, so the carousel wraps around in both directions. */
function offset(i: number, current: number, count: number) {
  let d = (((i - current) % count) + count) % count
  if (d > count / 2) d -= count
  return d
}

/**
 * Full-screen photo viewer: the current photo in the middle, its neighbours peeking in dimmed at
 * the sides, counter and tools on top, caption below. A native modal <dialog>, so focus stays
 * inside and Esc closes it (focus then returns to the photo that opened it). ← / → or a swipe
 * move between photos; clicking the photo zooms in at that point.
 */
export function Lightbox({
  items,
  index,
  onIndexChange,
  onClose,
  t,
}: {
  items: LightboxItem[]
  /** Open on this photo; null keeps the viewer closed. */
  index: number | null
  onIndexChange: (index: number) => void
  onClose: () => void
  t: LightboxStrings
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<{ w: number; h: number } | null>(null)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [canFullscreen, setCanFullscreen] = useState(false)
  // Where the last move started: a photo that jumps across the carousel (wrapping around) skips
  // the slide animation instead of flying over the current photo.
  const [shown, setShown] = useState(index)
  const [from, setFrom] = useState(index)
  if (index !== shown) {
    setFrom(shown)
    setShown(index)
    setZoom(null)
  }

  const count = items.length
  const current = index === null ? null : items[index]

  const isOpen = index !== null
  // Layout effects: the dialog opens and the stage is measured before the first paint.
  useLayoutEffect(() => {
    const el = dialog.current
    if (!el) return
    if (isOpen && !el.open) el.showModal()
    if (!isOpen && el.open) el.close()
  }, [isOpen])
  useLayoutEffect(() => {
    const el = stage.current
    if (!isOpen || !el) return
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [isOpen])

  // Each photo is sized to its own shape, so neighbours always sit a fixed gap from the current one.
  const wide = (box?.w ?? 0) >= 768
  const pad = wide ? 16 : 8
  const gap = wide ? 32 : 16
  const slideH = Math.max((box?.h ?? 0) - pad * 2, 0)
  const widthAt = (d: number) => {
    if (!box || index === null) return 0
    const ratio = items[(((index + d) % count) + count) % count]?.ratio || 4 / 3
    return Math.min(box.w * (wide ? 0.7 : 0.84), slideH * ratio)
  }
  const centreAt = (d: number) => {
    let x = 0
    for (let k = 1; k <= Math.abs(d); k++) {
      const step = widthAt(Math.sign(d) * (k - 1)) / 2 + gap + widthAt(Math.sign(d) * k) / 2
      x += Math.sign(d) * step
    }
    return x
  }

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    setCanFullscreen(Boolean(document.fullscreenEnabled))
    const onFullscreen = () => setFullscreen(document.fullscreenElement === el)
    el.addEventListener('close', onClose)
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => {
      el.removeEventListener('close', onClose)
      document.removeEventListener('fullscreenchange', onFullscreen)
    }
  }, [onClose])

  const step = (delta: number) => {
    if (index !== null && count > 1) onIndexChange((index + delta + count) % count)
  }
  const close = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    dialog.current?.close()
  }
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else void dialog.current?.requestFullscreen().catch(() => {})
  }

  const zoomPoint = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }
  }
  const onPhotoClick = (e: MouseEvent<HTMLElement>) => setZoom(zoom ? null : zoomPoint(e))
  // While zoomed, the mouse pans the photo.
  const onPhotoMove = (e: PointerEvent<HTMLElement>) => {
    if (zoom && e.pointerType === 'mouse') setZoom(zoomPoint(e))
  }

  const onPointerDown = (e: PointerEvent) => {
    swipe.current = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e: PointerEvent) => {
    const start = swipe.current
    swipe.current = null
    if (!start || zoom) return
    const dx = e.clientX - start.x
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - start.y)) step(dx < 0 ? 1 : -1)
  }

  const iconButton =
    'inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white'
  const arrow =
    'absolute top-1/2 z-10 inline-flex size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/30 text-white/85 transition-colors hover:bg-white/15 hover:text-white md:size-14 md:bg-transparent'

  return (
    <dialog
      ref={dialog}
      aria-label={current?.alt}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        else if (e.key === 'ArrowLeft') step(-1)
      }}
      className="lightbox on-dark m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-white backdrop:bg-[rgb(14_16_13/0.92)] backdrop:backdrop-blur-sm"
    >
      {current && index !== null && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-4 py-2 md:px-6 md:py-3">
            <p className="text-small tracking-wide text-white/85">
              <span aria-hidden="true" className="tabular-nums">
                {index + 1} / {count}
              </span>
              <span className="sr-only">
                {index + 1} {t.of} {count}
              </span>
              {current.label && <span className="ml-3 text-white/55 uppercase">{current.label}</span>}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom(zoom ? null : { x: 50, y: 50 })}
                aria-label={zoom ? t.zoomOut : t.zoomIn}
                className={iconButton}
              >
                {zoom ? <ZoomOut className="size-5" aria-hidden="true" /> : <ZoomIn className="size-5" aria-hidden="true" />}
              </button>
              {canFullscreen && (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={fullscreen ? t.exitFullscreen : t.fullscreen}
                  className={cn(iconButton, 'max-sm:hidden')}
                >
                  {fullscreen ? <Minimize className="size-5" aria-hidden="true" /> : <Maximize className="size-5" aria-hidden="true" />}
                </button>
              )}
              <button type="button" onClick={close} aria-label={t.close} className={iconButton}>
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={stage}
            className="relative min-h-0 flex-1 touch-pan-y overflow-hidden"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onClick={(e) => e.target === e.currentTarget && close()}
          >
            {box && items.map((item, i) => {
              const d = offset(i, index, count)
              if (Math.abs(d) > 2) return null
              const jump = from !== null && Math.abs(d - offset(i, from, count)) > 1
              const isCurrent = d === 0
              const style: CSSProperties = {
                top: pad,
                height: slideH,
                width: widthAt(d),
                transform: `translateX(calc(-50% + ${centreAt(d).toFixed(1)}px)) scale(${isCurrent ? 1 : 0.92})`,
                opacity: isCurrent ? 1 : Math.abs(d) === 1 ? 0.35 : 0,
                transition: jump ? 'none' : undefined,
              }
              return (
                <div
                  key={item.id}
                  aria-hidden={!isCurrent}
                  style={style}
                  onClick={isCurrent ? undefined : () => step(d)}
                  className={cn(
                    'absolute left-1/2 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
                    !isCurrent && Math.abs(d) === 1 && 'cursor-pointer',
                    Math.abs(d) === 2 && 'pointer-events-none',
                  )}
                >
                  <div
                    className={cn('relative size-full overflow-hidden', isCurrent && (zoom ? 'cursor-zoom-out' : 'cursor-zoom-in'))}
                    onClick={isCurrent ? onPhotoClick : undefined}
                    onPointerMove={isCurrent ? onPhotoMove : undefined}
                  >
                    <Image
                      src={item.src}
                      alt={isCurrent ? item.alt : ''}
                      fill
                      sizes="(min-width: 768px) 70vw, 84vw"
                      draggable={false}
                      style={
                        isCurrent && zoom
                          ? { transform: 'scale(2)', transformOrigin: `${zoom.x}% ${zoom.y}%` }
                          : undefined
                      }
                      className="object-contain transition-transform duration-300 select-none motion-reduce:transition-none"
                    />
                  </div>
                </div>
              )
            })}

            {count > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label={t.previous} className={cn(arrow, 'left-2 md:left-6')}>
                  <ChevronLeft className="size-7 md:size-9" strokeWidth={1.25} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => step(1)} aria-label={t.next} className={cn(arrow, 'right-2 md:right-6')}>
                  <ChevronRight className="size-7 md:size-9" strokeWidth={1.25} aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <p aria-live="polite" className="min-h-14 px-6 py-4 text-center text-body font-semibold text-white/90">
            {current.caption || current.alt}
          </p>
        </div>
      )}
    </dialog>
  )
}
