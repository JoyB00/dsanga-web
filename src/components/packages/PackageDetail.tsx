import type { Metadata } from 'next'
import { ArrowLeft, Clock, Info, Users } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { href, localeFromParams, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { asMedia } from '@/lib/media'
import { inclusionIcon, packagePrice, PRODUCT_ROUTE } from '@/lib/packages'
import { getSiteSettings } from '@/lib/payload'
import { getExperience, getPackage, getPackages, type PackageProduct } from '@/lib/queries'
import { pageMetadata } from '@/lib/seo'
import { temp } from '@/lib/verification'
import type { Package } from '@/payload-types'
import { CardWatermark, GoldRule } from '../ui/Ornaments'
import { PageHero } from '../ui/PageHero'
import { PhotoMosaic } from '../ui/PhotoMosaic'
import { RichText } from '../ui/RichText'
import { Section, SectionHeader } from '../ui/Section'
import { WhatsAppButton, WhatsAppNotice } from '../ui/WhatsAppButton'
import { PackageList } from './PackageList'
import { TierBadge } from './TierBadge'

export type PackageParams = { params: Promise<{ locale: string; slug: string }> }

/** Experience record that holds each product's page (title used in crumbs and WhatsApp messages). */
const EXPERIENCE: Record<PackageProduct, string> = { pool: 'pool', swing: 'swing', 'space-event': 'space-event' }

async function load(product: PackageProduct, params: PackageParams['params']) {
  const locale = await localeFromParams(params)
  const { slug } = await params
  const [pkg, experience] = await Promise.all([
    getPackage(product, slug, locale),
    getExperience(EXPERIENCE[product], locale),
  ])
  const t = getDictionary(locale)
  const productName = experience?.title || t.nav[PRODUCT_ROUTE[product]]
  return { locale, slug, pkg, productName, t }
}

export async function packageMetadata(product: PackageProduct, params: PackageParams['params']): Promise<Metadata> {
  const { locale, slug, pkg, productName } = await load(product, params)
  if (!pkg) return {}
  return pageMetadata({
    key: PRODUCT_ROUTE[product],
    sub: slug,
    locale,
    title: `${pkg.name} · ${productName}`,
    description: pkg.summary || pkg.tagline,
    image: pkg.image,
  })
}

/** Booking box: price, who it suits, duration and the WhatsApp button. Sticky beside the content on wide screens. */
function BookingCard({
  pkg,
  locale,
  whatsapp,
  topic,
}: {
  pkg: Package
  locale: Locale
  whatsapp?: string | null
  topic: string
}) {
  const t = getDictionary(locale)
  const price = packagePrice(pkg, locale)
  const facts = [
    pkg.suitableFor && { Icon: Users, label: t.packages.suitableFor, value: pkg.suitableFor },
    pkg.duration && { Icon: Clock, label: t.packages.duration, value: pkg.duration },
  ].filter((x): x is { Icon: typeof Users; label: string; value: string } => Boolean(x))
  return (
    <aside
      {...temp(pkg)}
      className={`group relative isolate flex flex-col gap-5 overflow-hidden rounded-media bg-surface p-6 shadow-raised md:p-7 ${pkg.tier ? `tier-card tier-${pkg.tier}` : ''}`}
    >
      <CardWatermark behind />
      {pkg.tier && <TierBadge tier={pkg.tier} label={t.packages.tiers[pkg.tier]} className="self-start" />}
      <div>
        <p className="text-caption font-bold tracking-[0.16em] text-accent-text uppercase">{t.packages.price}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-[42px] leading-none font-bold text-primary lining-nums">
            {price || t.packages.askPrice}
          </span>
          {price && pkg.priceUnit && <span className="font-semibold text-muted-foreground">{pkg.priceUnit}</span>}
        </p>
      </div>
      {facts.length > 0 && (
        <dl className="grid gap-3 border-y border-border py-4">
          {facts.map(({ Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-highlight text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-caption text-muted-foreground">{label}</dt>
                <dd className="font-bold">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
      <WhatsAppButton
        number={whatsapp}
        locale={locale}
        topic={topic}
        intent="booking"
        askPrice={!price}
        label={t.packages.bookPackage}
        className="w-full"
      />
      <p className="text-caption text-muted-foreground">{t.packages.priceNote}</p>
    </aside>
  )
}

/**
 * Package detail page (Pool, Bali Swing, Space Event): photo hero, booking box, what is included with icons,
 * the longer description, practical notes, three booking steps and the other packages of the same product.
 */
export async function PackageDetail({ product, params }: { product: PackageProduct; params: PackageParams['params'] }) {
  const { locale, pkg, productName, t } = await load(product, params)
  if (!pkg) notFound()
  const route = PRODUCT_ROUTE[product]
  const [settings, siblings] = await Promise.all([
    getSiteSettings(locale).catch(() => null),
    getPackages(product, locale),
  ])
  const wa = settings?.whatsappNumber
  const topic = `${productName} – ${pkg.name}`
  const price = packagePrice(pkg, locale)
  const inclusions = pkg.inclusions ?? []
  const notes = pkg.goodToKnow ?? []
  const gallery = asMedia(pkg.gallery)
  // Same list first (e.g. the other couple packages), then the rest.
  const others = siblings
    .filter((p) => p.id !== pkg.id)
    .sort((a, b) => Number(b.group === pkg.group) - Number(a.group === pkg.group))
    .slice(0, 3)
  const eyebrow =
    product === 'pool'
      ? pkg.group === 'couple'
        ? t.packages.poolCoupleEyebrow
        : t.packages.poolEntryEyebrow
      : product === 'swing'
        ? t.packages.swingEyebrow
        : t.packages.spaceEyebrow

  return (
    <>
      <PageHero
        {...temp(pkg)}
        crumbs={[
          { label: t.nav.home, href: href('home', locale) },
          { label: productName, href: href(route, locale) },
          { label: pkg.name },
        ]}
        eyebrow={eyebrow}
        title={pkg.name}
        tagline={pkg.tagline}
        intro={pkg.summary}
        image={pkg.image}
        actions={
          <>
            <WhatsAppButton
              number={wa}
              locale={locale}
              topic={topic}
              intent="booking"
              askPrice={!price}
              label={t.cta.bookViaWhatsApp}
            />
            <a href="#included" className="btn-glass">
              {t.packages.included}
            </a>
          </>
        }
      />

      <Section id="included">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:order-last">
            <BookingCard pkg={pkg} locale={locale} whatsapp={wa} topic={topic} />
          </div>

          <div className="flex min-w-0 flex-col gap-12">
            {inclusions.length > 0 && (
              <div className="flex flex-col gap-6">
                <SectionHeader center={false} eyebrow={t.packages.included} title={t.packages.includedTitle} />
                <ul data-stagger className="grid gap-3 sm:grid-cols-2">
                  {inclusions.map((item) => {
                    const Icon = inclusionIcon(item.label)
                    return (
                      <li
                        key={item.id ?? item.label}
                        className="group relative isolate flex items-center gap-4 overflow-hidden rounded-card border border-accent/20 bg-surface px-4 py-4 shadow-card"
                      >
                        <CardWatermark size="sm" behind />
                        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-highlight text-primary">
                          <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <span className="font-bold">{item.label}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            {pkg.description && <RichText data={pkg.description} className="about-story gap-5 text-body-lg" />}

            {notes.length > 0 && (
              <div className="rounded-card border-l-4 border-accent bg-surface-alt p-6">
                <h2 className="mb-4 flex items-center gap-2 text-[26px] leading-tight">
                  <Info className="size-6 text-accent-text" aria-hidden="true" />
                  {t.packages.goodToKnow}
                </h2>
                <ul className="flex flex-col gap-2.5">
                  {notes.map((note) => (
                    <li key={note.id ?? note.text} className="flex gap-3 text-muted-foreground">
                      <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                      {note.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </Section>

      {gallery.length >= 4 && (
        <Section tone="white" className="!pt-0">
          <PhotoMosaic photos={gallery} lightbox={t.gallery} />
        </Section>
      )}

      {/* How to book: three steps, then the button */}
      <Section tone="alt">
        <SectionHeader eyebrow={t.packages.howToBook} title={t.packages.howToBookTitle} />
        <ol data-stagger className="grid gap-5 md:grid-cols-3">
          {t.packages.steps.map((step, i) => (
            <li
              key={step.title}
              className="group relative isolate flex flex-col gap-2 overflow-hidden rounded-card bg-surface p-6 shadow-card"
            >
              <CardWatermark behind />
              <span className="font-display text-[44px] leading-none font-bold text-accent lining-nums" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="text-[22px] leading-tight">{step.title}</h3>
              <GoldRule />
              <p className="text-small text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-col items-center gap-3 text-center">
          <WhatsAppButton
            number={wa}
            locale={locale}
            topic={topic}
            intent="booking"
            askPrice={!price}
            label={t.packages.bookPackage}
          />
          <WhatsAppNotice locale={locale} />
        </div>
      </Section>

      {others.length > 0 && (
        <Section>
          <SectionHeader
            center={false}
            eyebrow={productName}
            title={t.packages.otherTitle}
            action={
              <Link href={href(route, locale)} className="btn-outline">
                <ArrowLeft className="size-5" aria-hidden="true" />
                {t.packages.allPackages.replace('{name}', productName)}
              </Link>
            }
          />
          <PackageList packages={others} locale={locale} whatsapp={wa} topic={productName} />
        </Section>
      )}
    </>
  )
}
