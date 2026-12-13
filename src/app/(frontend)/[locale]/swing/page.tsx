import type { Metadata } from 'next'
import { Camera, CircleCheck, Clock, ShieldCheck, Ticket } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { PackageList } from '@/components/packages/PackageList'
import { CtaBand } from '@/components/ui/CtaBand'
import { FactsStrip, type Fact } from '@/components/ui/FactsStrip'
import { FaqList } from '@/components/ui/FaqList'
import { Panel } from '@/components/ui/InfoCard'
import { PageHero } from '@/components/ui/PageHero'
import { PhotoMosaic } from '@/components/ui/PhotoMosaic'
import { RichText } from '@/components/ui/RichText'
import { Section, SectionHeader } from '@/components/ui/Section'
import { WhatsAppButton } from '@/components/ui/WhatsAppButton'
import { href, localeFromParams } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { asMedia } from '@/lib/media'
import { lowestPrice } from '@/lib/packages'
import { getSiteSettings } from '@/lib/payload'
import { getExperience, getFaqs, getPackages } from '@/lib/queries'
import { pageMetadata } from '@/lib/seo'
import { temp } from '@/lib/verification'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await localeFromParams(params)
  const exp = await getExperience('swing', locale)
  return pageMetadata({
    key: 'swing',
    locale,
    title: exp?.meta?.title || exp?.title || getDictionary(locale).nav.swing,
    absoluteTitle: Boolean(exp?.meta?.title),
    description: exp?.meta?.description || exp?.summary,
    image: exp?.meta?.image || exp?.heroImage,
  })
}

/** D’Sanga Bali Swing: quick info over the hero edge, swing packages (each with a detail page), photos, facilities, rules, FAQ, CTA. */
export default async function SwingPage({ params }: Props) {
  const locale = await localeFromParams(params)
  const t = getDictionary(locale)
  const [swing, settings, faqs, packages] = await Promise.all([
    getExperience('swing', locale),
    getSiteSettings(locale).catch(() => null),
    getFaqs(locale, ['swing']),
    getPackages('swing', locale),
  ])
  if (!swing) notFound()

  const wa = settings?.whatsappNumber
  const topic = swing.whatsappContext || swing.title
  const fromPrice = lowestPrice(packages, locale)
  const book = { number: wa, locale, topic, intent: 'booking', askPrice: !fromPrice } as const
  const gallery = asMedia(swing.gallery)
  const facts: Fact[] = [
    ...(swing.hours?.weekday
      ? [
          {
            icon: Clock,
            label: t.experience.hours,
            value: swing.hours.weekday,
            note:
              swing.hours.weekend && swing.hours.weekend !== swing.hours.weekday
                ? `${t.experience.weekend}: ${swing.hours.weekend}`
                : swing.hours.note || undefined,
          },
        ]
      : []),
    ...(packages.length
      ? [
          {
            icon: Ticket,
            label: t.packages.eyebrow,
            value: fromPrice || packages.length,
            note: packages.map((p) => p.name).join(', '),
          },
        ]
      : []),
    ...(swing.facilities?.length
      ? [
          {
            icon: Camera,
            label: t.experience.facilities,
            value: swing.facilities.length,
            note: swing.facilities.map((f) => f.label).join(', '),
          },
        ]
      : []),
  ]

  return (
    <>
      <PageHero
        {...temp(swing)}
        crumbs={[{ label: t.nav.home, href: href('home', locale) }, { label: swing.title }]}
        eyebrow={t.experience.information}
        title={swing.title}
        tagline={swing.tagline}
        intro={swing.summary}
        image={swing.heroImage}
        actions={
          <>
            <WhatsAppButton {...book} label={t.cta.bookViaWhatsApp} />
            <a href="#packages" className="btn-glass">
              {t.cta.viewDetails}
            </a>
          </>
        }
      />

      {facts.length > 0 && <FactsStrip id="info" label={t.swing.infoTitle} facts={facts} />}

      <Section id="packages" tone="cream">
        <SectionHeader eyebrow={t.packages.swingEyebrow} title={t.packages.swingTitle} intro={t.packages.swingIntro} />
        <PackageList packages={packages} locale={locale} whatsapp={wa} topic={topic} max={packages.length > 3 ? 3 : 2} />
      </Section>

      {gallery.length >= 4 && (
        <Section tone="white">
          <PhotoMosaic photos={gallery} lightbox={t.gallery} />
        </Section>
      )}

      {!!swing.facilities?.length && (
        <Section tone="cream">
          <SectionHeader eyebrow={t.experience.facilities} title={swing.tagline || t.experience.facilities} />
          <ul data-stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {swing.facilities.map((f) => (
              <li key={f.id ?? f.label} className="flex items-center gap-3 rounded-card bg-surface px-4 py-3.5 shadow-card">
                <CircleCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
                {f.label}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {swing.rules && (
        <Section tone="alt">
          <Panel className="mx-auto w-full max-w-3xl">
            <div className="mb-4 flex items-center gap-3">
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-highlight text-primary">
                <ShieldCheck className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h2 className="text-[30px] leading-tight font-bold text-foreground">{t.experience.rules}</h2>
            </div>
            <RichText data={swing.rules} />
          </Panel>
        </Section>
      )}

      {faqs.length > 0 && (
        <Section tone="cream">
          <SectionHeader eyebrow={t.experience.faq} title={t.swing.faqTitle} />
          <Panel className="mx-auto w-full max-w-3xl md:py-4">
            <FaqList faqs={faqs} />
          </Panel>
        </Section>
      )}

      <CtaBand locale={locale} image={gallery.at(-1) ?? swing.heroImage} title={t.swing.ctaTitle} text={t.swing.ctaText}>
        <WhatsAppButton {...book} label={t.cta.bookViaWhatsApp} variant="gold" />
        <Link href={href('visit', locale)} className="btn-outline-light">
          {t.home.ctaSecondary}
        </Link>
      </CtaBand>
    </>
  )
}
