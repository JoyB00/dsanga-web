import type { Metadata } from 'next'
import { ArrowRight, Clock, GraduationCap, MapPin, Music, Palette, Store, Users } from 'lucide-react'
import Link from 'next/link'

import { CmsImage } from '@/components/ui/CmsImage'
import { PackageList } from '@/components/packages/PackageList'
import { CardFrame, CardSeal, CardWatermark, GoldRule } from '@/components/ui/Ornaments'
import { WavePhoto } from '@/components/ui/WavePhoto'
import type { Event } from '@/payload-types'
import { href, isHiddenRoute, localeFromParams } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { cn } from '@/lib/cn'
import { formatDate, formatTime } from '@/lib/format'
import { getPageHead } from '@/lib/pageHead'
import { getSiteSettings } from '@/lib/payload'
import { getPackages, getPastEvents, getUpcomingEvents } from '@/lib/queries'
import { PageHero } from '@/components/ui/PageHero'
import { Section, SectionHeader } from '@/components/ui/Section'
import { Panel } from '@/components/ui/InfoCard'
import { WhatsAppButton, WhatsAppNotice } from '@/components/ui/WhatsAppButton'
import { eventPrice } from '@/lib/price'
import { pageMetadata } from '@/lib/seo'
import { temp } from '@/lib/verification'
import { fillGrid } from '@/lib/fillGrid'

type Props = { params: Promise<{ locale: string }> }

/** Seal icon on an event card, by category. */
function EventIcon({ category }: { category: Event['category'] }) {
  const props = { strokeWidth: 1.9 }
  if (category === 'class') return <GraduationCap {...props} />
  if (category === 'workshop') return <Palette {...props} />
  if (category === 'music') return <Music {...props} />
  if (category === 'market') return <Store {...props} />
  return <Users {...props} />
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await localeFromParams(params)
  const head = await getPageHead('events', locale)
  return pageMetadata({
    key: 'events',
    locale,
    title: head.title,
    description: head.intro || head.tagline,
    image: head.image,
  })
}

/**
 * Events (spec-layout-v2 §6.2). Upcoming events are photo cards with a date badge on the photo; the details
 * and the "Join via WhatsApp" button sit below the photo, because a button cannot live inside a card link.
 * Past events move to the archive automatically (F-13).
 */
export default async function EventsPage({ params }: Props) {
  const locale = await localeFromParams(params)
  const t = getDictionary(locale)
  const head = await getPageHead('events', locale)
  const [upcoming, past, packages, settings] = await Promise.all([
    getUpcomingEvents(locale, 20),
    getPastEvents(locale, 8),
    getPackages('space-event', locale),
    getSiteSettings(locale).catch(() => null),
  ])
  const wa = settings?.whatsappNumber
  const part = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    formatDate(iso, locale, { day: undefined, month: undefined, year: undefined, ...opts })

  return (
    <>
      <PageHero
        {...temp(head)}
        crumbs={[{ label: t.nav.home, href: href('home', locale) }, { label: head.title }]}
        title={head.title}
        tagline={head.tagline}
        intro={head.intro}
        image={head.image}
        next="alt"
        actions={
          <>
            <a href="#upcoming" className="btn-primary">
              {t.cta.viewSchedule}
            </a>
            {packages.length > 0 && (
              <a href="#private" className="btn-glass">
                {t.events.privateEyebrow}
              </a>
            )}
          </>
        }
      />

      <Section id="upcoming" tone="alt">
        <SectionHeader
          center={false}
          eyebrow={t.events.upcomingEyebrow}
          title={t.events.upcomingTitle}
          action={
            isHiddenRoute('offers') ? undefined : (
              <Link href={href('offers', locale)} className="btn-outline">
                {t.events.offersLink}
                <ArrowRight className="size-5" aria-hidden="true" />
              </Link>
            )
          }
        />
        {upcoming.length === 0 ? (
          <Panel>
            <p className="text-muted-foreground">{t.events.noUpcoming}</p>
          </Panel>
        ) : (
          <ul data-stagger className={cn(fillGrid(upcoming.length, { sm: 2, lg: 3 }).grid, 'gap-6')}>
            {upcoming.map((ev, i) => (
              <li
                key={ev.id}
                {...temp(ev)}
                className={cn(
                  'lift-card lift-light group relative @container flex flex-col overflow-hidden rounded-card bg-surface',
                  fillGrid(upcoming.length, { sm: 2, lg: 3 }).item(i),
                )}
              >
                <WavePhoto
                  media={ev.image}
                  placeholder={ev.title}
                  className="aspect-[16/10] @min-[40rem]:aspect-[21/9]"
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                >
                  <div className="absolute top-4 left-4 flex w-16 flex-col items-center rounded-2xl bg-surface py-1.5 text-primary shadow-raised">
                    <span className="text-[12px] font-bold uppercase">
                      {part(ev.startsAt, { weekday: 'short' })}
                    </span>
                    <span className="font-display text-[30px] leading-none font-bold">
                      {part(ev.startsAt, { day: 'numeric' })}
                    </span>
                    <span className="text-[12px] font-bold uppercase">
                      {part(ev.startsAt, { month: 'short' })}
                    </span>
                  </div>
                </WavePhoto>
                <div className="relative -mt-px flex flex-1 flex-col gap-2 bg-surface px-5 pt-3 pb-5">
                  <CardWatermark />
                  <CardSeal>
                    <EventIcon category={ev.category} />
                  </CardSeal>
                  <span className="relative flex items-center gap-1.5 pr-12 text-caption font-bold tracking-[0.12em] text-accent-text uppercase">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {t.events.categories[ev.category]} · {formatTime(ev.startsAt, locale)}
                    {ev.endsAt ? `–${formatTime(ev.endsAt, locale)}` : ''}
                  </span>
                  <h3 className="relative text-[24px] leading-tight font-bold text-foreground">
                    {ev.title}
                  </h3>
                  <GoldRule />
                  {ev.summary && <p className="relative text-small text-muted-foreground">{ev.summary}</p>}
                  <p className="relative flex flex-wrap gap-2 text-small">
                    {ev.location && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-alt px-2.5 py-1">
                        <MapPin className="size-3.5" aria-hidden="true" /> {ev.location}
                      </span>
                    )}
                    {ev.capacity ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-alt px-2.5 py-1">
                        <Users className="size-3.5" aria-hidden="true" /> {t.events.capacity}{' '}
                        {ev.capacity}
                      </span>
                    ) : null}
                    {eventPrice(ev) && (
                      <span className="rounded-full bg-highlight px-2.5 py-1 font-bold text-primary">
                        {eventPrice(ev)}
                      </span>
                    )}
                  </p>
                  {ev.joinViaWhatsApp && (
                    <div className="relative mt-auto pt-3">
                      <WhatsAppButton
                        number={wa}
                        locale={locale}
                        topic={`${ev.title} (${formatDate(ev.startsAt, locale)})`}
                        intent="join"
                        askPrice={!eventPrice(ev)}
                        label={t.cta.joinViaWhatsApp}
                        context={ev.title}
                        className="w-full"
                      />
                    </div>
                  )}
                </div>
                <CardFrame />
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Private events / venue hire: the page's one dark section */}
      {packages.length > 0 && (
        <Section id="private" tone="dark" image={packages.at(-1)?.image}>
          <SectionHeader
            dark
            eyebrow={t.events.privateEyebrow}
            title={t.events.privateTitle}
            intro={t.events.privateText}
          />
          {/* Space Event packages, each with its own detail page */}
          <PackageList
            packages={packages}
            locale={locale}
            whatsapp={wa}
            topic={t.nav.spaceEvent}
            max={packages.length === 4 ? 2 : 3}
          />
          <div className="flex flex-col items-center gap-4">
            <Link href={href('spaceEvent', locale)} className="btn-gold">
              {t.nav.spaceEvent}
              <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
            <WhatsAppNotice locale={locale} dark />
          </div>
        </Section>
      )}

      {past.length > 0 && (
        <Section tone="cream">
          <SectionHeader
            center={false}
            eyebrow={t.events.archiveEyebrow}
            title={t.events.archiveTitle}
          />
          <ul data-stagger className={cn(fillGrid(past.length, { base: 2, lg: 4 }).grid, 'gap-4')}>
            {past.map((ev, i) => (
              <li
                key={ev.id}
                {...temp(ev)}
                className={cn('group @container flex flex-col gap-2', fillGrid(past.length, { base: 2, lg: 4 }).item(i))}
              >
                <div className="zoom-media overflow-hidden rounded-card">
                  <CmsImage
                    media={ev.image}
                    placeholder={ev.title}
                    size="thumb"
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="aspect-[4/3] w-full @min-[30rem]:aspect-[16/9]"
                  />
                </div>
                <strong>{ev.title}</strong>
                <span className="text-small text-muted-foreground">
                  {formatDate(ev.startsAt, locale)}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}
