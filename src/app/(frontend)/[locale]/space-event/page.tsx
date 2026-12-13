import type { Metadata } from 'next'
import {
  Armchair,
  Car,
  CircleCheck,
  Flower2,
  Mic,
  Tent,
  Trees,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { notFound } from 'next/navigation'

import { PackageList } from '@/components/packages/PackageList'
import { FactsStrip } from '@/components/ui/FactsStrip'
import { FaqList } from '@/components/ui/FaqList'
import { Panel } from '@/components/ui/InfoCard'
import { PageHero } from '@/components/ui/PageHero'
import { PhotoMosaic } from '@/components/ui/PhotoMosaic'
import { RichText } from '@/components/ui/RichText'
import { Section, SectionHeader } from '@/components/ui/Section'
import { WhatsAppButton, WhatsAppNotice } from '@/components/ui/WhatsAppButton'
import { href, localeFromParams } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { asMedia } from '@/lib/media'
import { getSiteSettings } from '@/lib/payload'
import { getExperience, getFaqs, getPackages } from '@/lib/queries'
import { pageMetadata } from '@/lib/seo'
import { temp } from '@/lib/verification'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await localeFromParams(params)
  const exp = await getExperience('space-event', locale)
  // The SEO tab title (if filled in) already ends with "— D’Sanga", so it is used as-is.
  return pageMetadata({
    key: 'spaceEvent',
    locale,
    title: exp?.meta?.title || exp?.title || getDictionary(locale).nav.spaceEvent,
    absoluteTitle: Boolean(exp?.meta?.title),
    description: exp?.meta?.description || exp?.summary,
    image: exp?.meta?.image || exp?.heroImage,
  })
}

/** Pick a fitting icon for a venue facility label; falls back to a check mark. */
const iconFor = (label: string): LucideIcon => {
  const l = label.toLowerCase()
  if (/guest|tamu|capacity|kapasitas|people|orang/.test(l)) return Users
  if (/garden|taman|lawn|rumput|outdoor|green|hijau/.test(l)) return Trees
  if (/stage|panggung|sound|audio|mic/.test(l)) return Mic
  if (/power|listrik|electric/.test(l)) return Zap
  if (/park|parkir/.test(l)) return Car
  if (/tent|tenda|pavilion|pendopo/.test(l)) return Tent
  if (/chair|kursi|table|meja/.test(l)) return Armchair
  if (/decor|dekor|flower|bunga/.test(l)) return Flower2
  return CircleCheck
}

/** Space Event (formerly Work & Space): venue facilities over the hero edge, event packages (each with a detail page), venue notes, planning call, FAQ. */
export default async function SpaceEventPage({ params }: Props) {
  const locale = await localeFromParams(params)
  const t = getDictionary(locale)
  const [space, settings, faqs, packages] = await Promise.all([
    getExperience('space-event', locale),
    getSiteSettings(locale).catch(() => null),
    getFaqs(locale, ['events']),
    getPackages('space-event', locale),
  ])
  if (!space) notFound()

  const wa = settings?.whatsappNumber
  const topic = space.whatsappContext || space.title
  const gallery = asMedia(space.gallery)

  return (
    <>
      <PageHero
        {...temp(space)}
        crumbs={[{ label: t.nav.home, href: href('home', locale) }, { label: space.title }]}
        title={space.title}
        tagline={space.tagline}
        intro={space.summary}
        image={space.heroImage}
        actions={
          <>
            <WhatsAppButton number={wa} locale={locale} topic={topic} intent="booking" label={t.cta.planEvent} />
            <a href="#packages" className="btn-glass">
              {t.cta.viewDetails}
            </a>
          </>
        }
      />

      {!!space.facilities?.length && (
        <FactsStrip
          label={t.spaceEvent.facilitiesTitle}
          facts={space.facilities.map((f) => ({ icon: iconFor(f.label), value: f.label }))}
        />
      )}

      <Section id="packages" tone="cream">
        <SectionHeader eyebrow={t.packages.spaceEyebrow} title={t.packages.spaceTitle} intro={t.packages.spaceIntro} />
        <PackageList packages={packages} locale={locale} whatsapp={wa} topic={topic} max={packages.length === 4 ? 2 : 3} />
      </Section>

      {gallery.length >= 4 && (
        <Section tone="white">
          <PhotoMosaic photos={gallery} lightbox={t.gallery} />
        </Section>
      )}

      {(space.capacity || space.terms) && (
        <Section tone="white" className={gallery.length >= 4 ? '!pt-0' : undefined}>
          <div className="grid gap-6 md:grid-cols-2">
            {space.capacity && (
              <Panel>
                <span className="mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-highlight text-primary">
                  <Users className="size-6" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h2 className="text-[26px] leading-tight">{t.spaceEvent.capacity}</h2>
                <p className="mt-2 text-muted-foreground">{space.capacity}</p>
              </Panel>
            )}
            {space.terms && (
              <Panel>
                <h2 className="mb-3 text-[26px] leading-tight">{t.spaceEvent.terms}</h2>
                <RichText data={space.terms} />
              </Panel>
            )}
          </div>
        </Section>
      )}

      <Section tone="alt">
        <div className="flex flex-col items-center gap-5 text-center">
          <SectionHeader eyebrow={t.spaceEvent.askEyebrow} title={t.spaceEvent.askTitle} intro={t.spaceEvent.askText} />
          <WhatsAppButton number={wa} locale={locale} topic={topic} intent="booking" label={t.cta.planEvent} />
          <WhatsAppNotice locale={locale} />
        </div>
      </Section>

      {faqs.length > 0 && (
        <Section tone="cream">
          <SectionHeader eyebrow={t.experience.faq} title={t.spaceEvent.faqTitle} />
          <Panel className="mx-auto w-full max-w-3xl md:py-4">
            <FaqList faqs={faqs} />
          </Panel>
        </Section>
      )}
    </>
  )
}
