import { ArrowRight, Clock, PartyPopper, Users, Waves, Wind } from 'lucide-react'
import Link from 'next/link'

import { href, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { cn } from '@/lib/cn'
import { inclusionIcon, packagePrice, PRODUCT_ROUTE } from '@/lib/packages'
import { temp } from '@/lib/verification'
import type { Package } from '@/payload-types'
import { CmsImage } from '../ui/CmsImage'
import { CardFrame, CardSeal, CardWatermark, GoldRule } from '../ui/Ornaments'
import { WaveEdge } from '../ui/WaveEdge'
import { WhatsAppButton } from '../ui/WhatsAppButton'
import { TierBadge } from './TierBadge'

/** Inclusions listed on a card; the rest is on the detail page. */
const SHOWN = 4

function ProductIcon({ product }: { product: Package['product'] }) {
  if (product === 'swing') return <Wind strokeWidth={1.9} />
  if (product === 'space-event') return <PartyPopper strokeWidth={1.9} />
  return <Waves strokeWidth={1.9} />
}

type Props = {
  pkg: Package
  locale: Locale
  whatsapp?: string | null
  /** Product name for the WhatsApp message, e.g. "D’Sanga Pool". */
  topic: string
  /** Heading level: h3 under a section title (default), h2 when the card list is the page's main list. */
  as?: 'h2' | 'h3'
}

/**
 * Package card (Pool, Bali Swing, Space Event): photo with tier and badge, name, price, who it suits,
 * the first inclusions, then "View package" (detail page) and a WhatsApp booking button.
 */
export function PackageCard({ pkg, locale, whatsapp, topic, as: Title = 'h3' }: Props) {
  const t = getDictionary(locale)
  const detail = href(PRODUCT_ROUTE[pkg.product], locale, undefined, pkg.slug)
  const price = packagePrice(pkg, locale)
  const inclusions = pkg.inclusions ?? []
  return (
    <article
      {...temp(pkg)}
      className={cn(
        // text-foreground: the card stays readable on dark sections (Events), which set white text.
        'lift-card lift-light group relative flex h-full flex-col overflow-hidden rounded-media bg-surface text-foreground',
        pkg.tier && `tier-card tier-${pkg.tier}`,
      )}
    >
      <div className="relative text-surface">
        <Link
          href={detail}
          tabIndex={-1}
          aria-hidden="true"
          className="zoom-media relative block overflow-hidden"
        >
          <CmsImage
            media={pkg.image}
            placeholder={pkg.name}
            size="card"
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="aspect-[4/3] w-full @min-[30rem]:aspect-[16/9]"
          />
          <span className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
            {pkg.tier ? <TierBadge tier={pkg.tier} label={t.packages.tiers[pkg.tier]} /> : <span />}
            {pkg.badge && (
              <span className="rounded-full bg-accent-on-dark px-3 py-1 text-caption font-extrabold text-foreground shadow-raised">
                {pkg.badge}
              </span>
            )}
          </span>
        </Link>
        <WaveEdge className="h-9" />
      </div>

      <div className="relative -mt-px flex flex-1 flex-col gap-3 bg-surface px-5 pt-3 pb-5 md:px-6 md:pb-6">
        <CardWatermark />
        <CardSeal>
          <ProductIcon product={pkg.product} />
        </CardSeal>
        <div className="relative flex flex-col gap-1">
          <Title className="pr-12 text-[26px] leading-[1.1]">
            <Link href={detail} className="text-foreground no-underline hover:text-primary">
              {pkg.name}
            </Link>
          </Title>
          {pkg.tagline && <p className="text-small text-muted-foreground">{pkg.tagline}</p>}
          <GoldRule className="mt-1.5" />
        </div>

        <p className="relative flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-[30px] leading-none font-bold text-primary lining-nums">
            {price || t.packages.askPrice}
          </span>
          {price && pkg.priceUnit && (
            <span className="text-small font-semibold text-muted-foreground">{pkg.priceUnit}</span>
          )}
        </p>

        {(pkg.suitableFor || pkg.duration) && (
          <ul className="relative flex flex-wrap gap-2 text-caption font-bold text-primary">
            {pkg.suitableFor && (
              <li className="inline-flex items-center gap-1.5 rounded-full bg-highlight px-3 py-1">
                <Users className="size-3.5" aria-hidden="true" />
                {pkg.suitableFor}
              </li>
            )}
            {pkg.duration && (
              <li className="inline-flex items-center gap-1.5 rounded-full bg-highlight px-3 py-1">
                <Clock className="size-3.5" aria-hidden="true" />
                {pkg.duration}
              </li>
            )}
          </ul>
        )}

        {inclusions.length > 0 && (
          <ul className="relative flex flex-col gap-2 border-t border-border pt-3 text-small">
            {inclusions.slice(0, SHOWN).map((item) => {
              const Icon = inclusionIcon(item.label)
              return (
                <li key={item.id ?? item.label} className="flex items-start gap-2.5">
                  <Icon className="mt-0.5 size-4 shrink-0 text-accent-text" aria-hidden="true" />
                  {item.label}
                </li>
              )
            })}
            {inclusions.length > SHOWN && (
              <li className="pl-6.5 font-bold text-primary">
                {t.packages.moreIncluded.replace('{n}', String(inclusions.length - SHOWN))}
              </li>
            )}
          </ul>
        )}

        <div className="relative mt-auto flex flex-wrap gap-2 pt-3 [&>*]:grow [&>*]:basis-40">
          <Link href={detail} className="btn-primary">
            {t.packages.viewPackage}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <WhatsAppButton
            number={whatsapp}
            locale={locale}
            topic={`${topic} – ${pkg.name}`}
            intent="booking"
            askPrice={!price}
            label="WhatsApp"
            context={pkg.name}
            variant="outline"
          />
        </div>
      </div>
      <CardFrame />
    </article>
  )
}
