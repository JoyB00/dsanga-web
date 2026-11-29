'use client'

import { useCallback, useState, type ReactNode } from 'react'

import { Lightbox, type LightboxItem, type LightboxStrings } from './Lightbox'

/**
 * Makes server-rendered photos open the full-screen viewer: any button inside with
 * `data-lightbox="<index>"` opens `items[index]`. The photos themselves stay server components.
 */
export function PhotoLightbox({
  items,
  t,
  children,
}: {
  items: LightboxItem[]
  t: LightboxStrings
  children: ReactNode
}) {
  const [index, setIndex] = useState<number | null>(null)
  const onClose = useCallback(() => setIndex(null), [])
  return (
    <div
      onClick={(e) => {
        const trigger = (e.target as Element).closest<HTMLElement>('[data-lightbox]')
        if (trigger) setIndex(Number(trigger.dataset.lightbox))
      }}
    >
      {children}
      <Lightbox items={items} index={index} onIndexChange={setIndex} onClose={onClose} t={t} />
    </div>
  )
}
