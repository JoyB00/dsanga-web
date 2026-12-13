import type { Locale } from '@/i18n/config'
import { cn } from '@/lib/cn'
import { fillGrid } from '@/lib/fillGrid'
import type { Package } from '@/payload-types'
import { PackageCard } from './PackageCard'

/** Package cards in a full grid (no empty slots, whatever number is published). */
export function PackageList({
  packages,
  locale,
  whatsapp,
  topic,
  max = 3,
  as,
}: {
  packages: Package[]
  locale: Locale
  whatsapp?: string | null
  topic: string
  /** Cards per row on wide screens. */
  max?: 2 | 3 | 4
  as?: 'h2' | 'h3'
}) {
  if (!packages.length) return null
  const layout = fillGrid(packages.length, { sm: 2, lg: max })
  return (
    <ul data-stagger className={cn(layout.grid, 'gap-5 md:gap-6')}>
      {packages.map((pkg, i) => (
        <li key={pkg.id} className={cn('@container', layout.item(i))}>
          <PackageCard pkg={pkg} locale={locale} whatsapp={whatsapp} topic={topic} as={as} />
        </li>
      ))}
    </ul>
  )
}
