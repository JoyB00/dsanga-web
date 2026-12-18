import type { Metadata } from 'next'
import { ArrowRight, Clock, Coffee, Download, Trees, UtensilsCrossed } from 'lucide-react'

import Link from 'next/link'

import { MenuCard } from '@/components/dining/MenuCard'
import { PackageList } from '@/components/packages/PackageList'
import { FactsStrip } from '@/components/ui/FactsStrip'
import { MenuTabs, type MenuCategory } from '@/components/ui/MenuTabs'
import { href, localeFromParams } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { formatRupiah } from '@/lib/format'
import { mediaSrc } from '@/lib/media'
import { getSiteSettings } from '@/lib/payload'
import { getExperience, getMenuItems, getPackages } from '@/lib/queries'
import { temp } from '@/lib/verification'
import type { MenuItem } from '@/payload-types'

const CATEGORY_ORDER: MenuItem['category'][] = [
  'mains',
  'snacks',
  'kids',
  'coffee',
  'drinks',
  'desserts',
]
import { PageHero } from '@/components/ui/PageHero'
import { Eyebrow, Section, SectionHeader } from '@/components/ui/Section'
import { CtaBand } from '@/components/ui/CtaBand'
import { WhatsAppButton } from '@/components/ui/WhatsAppButton'
import { pageMetadata } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { fillGrid } from '@/lib/fillGrid'

/** Menu photo for the menu book: the small thumb size. */
const menuThumb = (image: MenuItem['image']) =>
  typeof image === 'object' && image ? (mediaSrc(image.sizes?.thumb?.url || image.url, image.updatedAt) ?? null) : null

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await localeFromParams(params)
  const exp = await getExperience('dining', locale)
  // The SEO tab title (if filled in) already ends with "— D’Sanga", so it is used as-is.
  return pageMetadata({
    key: 'dining',
    locale,
    // The page covers the bistro and the coffee bar, so its name comes from the dictionary, not the experience.
    title: exp?.meta?.title || getDictionary(locale).dining.title,
    absoluteTitle: Boolean(exp?.meta?.title),
    description: exp?.meta?.description || exp?.summary,
    image: exp?.meta?.image || exp?.heroImage,
  })
}

/**
 * Coffee & Eatery (formerly Bistro & Coffee, spec-layout-v2 §6.2): highlights over the hero edge, favourites as photo cards with the
 * price below (not over the photo, so prices stay easy to read), menu tabs, coffee on dark, ambience, CTA.
 */
export default async function DiningPage({ params }: Props) {
  const locale = await localeFromParams(params)
  const t = getDictionary(locale)
  const [dining, coffee, menu, settings, pool, allPool] = await Promise.all([
    getExperience('dining', locale),
    getExperience('coffee', locale),
    getMenuItems(locale),
    getSiteSettings(locale).catch(() => null),
    getExperience('pool', locale),
    getPackages('pool', locale),
  ])

  const wa = settings?.whatsappNumber
  const topic = dining?.whatsappContext || t.dining.title
  const featured = menu.filter((item) => item.featured && item.category !== 'coffee').slice(0, 4)
  const coffeeItems = menu.filter((item) => item.category === 'coffee')
  // Pool packages (entry group); the couple packages are one click away on the Pool page.
  const entryPackages = allPool.filter((p) => p.group === 'entry')
  const poolPackages = (entryPackages.length ? entryPackages : allPool).slice(0, 3)
  // Phones: two small cards per row, so a longer coffee list stays short.
  const coffeeGrid = fillGrid(coffeeItems.length, { base: 2, sm: 2, lg: 3 })
  const categories: MenuCategory[] = CATEGORY_ORDER.map((category) => ({
    id: category,
    label: t.dining.categories[category],
    items: menu
      .filter((item) => item.category === category)
      .map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        note: item.dietaryNote,
        price: formatRupiah(item.price), // '' when hidden
        image: menuThumb(item.image),
        marker: temp(item),
      })),
  })).filter((cat) => cat.items.length > 0)
  const menuPdf =
    typeof settings?.menuPdf === 'object' && settings.menuPdf ? settings.menuPdf : null
  const hours = dining?.hours?.weekday

  const highlights = [
    { icon: UtensilsCrossed, value: t.dining.highlights.menu },
    { icon: Coffee, value: t.dining.highlights.coffee },
    { icon: Trees, value: t.dining.highlights.seating },
    ...(hours ? [{ icon: Clock, value: `${t.dining.highlights.hours} ${hours}` }] : []),
  ]

  return (
    <>
      <PageHero
        {...temp(dining)}
        crumbs={[{ label: t.nav.home, href: href('home', locale) }, { label: t.dining.title }]}
        title={t.dining.title}
        tagline={dining?.tagline}
        intro={dining?.summary}
        image={dining?.heroImage}
        actions={
          <>
            <a href="#menu" className="btn-primary">
              {t.cta.viewMenu}
            </a>
            <WhatsAppButton
              number={wa}
              locale={locale}
              topic={topic}
              intent="table"
              label={t.cta.reserveTable}
              variant="glass"
            />
          </>
        }
      />

      <FactsStrip label={t.dining.title} facts={highlights} />

      {featured.length > 0 && (
        <Section tone="cream">
          <SectionHeader eyebrow={t.dining.signatureEyebrow} title={t.dining.signatureTitle} />
          <ul data-stagger className={cn(fillGrid(featured.length, { sm: 2, lg: 4 }).grid, 'gap-5')}>
            {featured.map((item, i) => (
              <MenuCard
                key={item.id}
                {...temp(item)}
                category={item.category}
                name={item.name}
                description={item.description}
                note={item.dietaryNote}
                price={item.price != null ? formatRupiah(item.price) : ''}
                image={item.image}
                index={i}
                className={fillGrid(featured.length, { sm: 2, lg: 4 }).item(i)}
              />
            ))}
          </ul>
        </Section>
      )}

      <Section id="menu" tone="alt">
        <SectionHeader
          center={false}
          eyebrow={t.dining.menuEyebrow}
          title={t.dining.menuTitle}
          action={
            menuPdf?.url ? (
              <a href={menuPdf.url} className="btn-outline" download>
                <Download className="size-5" aria-hidden="true" />
                {t.dining.downloadMenu}
              </a>
            ) : undefined
          }
        />
        <MenuTabs
          categories={categories}
          t={{
            label: t.dining.menuTitle,
            previous: t.dining.menuPrevPage,
            next: t.dining.menuNextPage,
            page: t.dining.menuPage,
            of: t.gallery.of,
            end: t.dining.menuEnd,
          }}
        />
        <p className="text-small text-muted-foreground">{t.dining.allergyNote}</p>
        <p className="text-small font-semibold text-foreground">{t.dining.tableNote}</p>
      </Section>

      {/* Coffee: the page's one dark section */}
      {coffee && (
        <Section id="coffee" tone="dark" image={coffee.gallery?.[0]}>
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
            <Eyebrow dark>{t.dining.coffeeEyebrow}</Eyebrow>
            <h2 className="text-[34px] leading-[1.08] font-bold text-white md:text-[48px]">
              {coffee.title}
            </h2>
            {coffee.tagline && (
              <p className="font-display-italic text-[24px] text-accent-on-dark">{coffee.tagline}</p>
            )}
            {coffee.summary && <p className="text-body-lg text-white/80">{coffee.summary}</p>}
          </div>

          {/* Coffee menu as photo cards, like the guest favourites but on green */}
          {coffeeItems.length > 0 && (
            <ul data-stagger className={cn(coffeeGrid.grid, 'gap-3 sm:gap-5')}>
              {coffeeItems.map((item, i) => (
                <MenuCard
                  key={item.id}
                  {...temp(item)}
                  tone="dark"
                  category={item.category}
                  name={item.name}
                  description={item.description}
                  note={item.dietaryNote}
                  price={item.price != null ? formatRupiah(item.price) : ''}
                  image={item.image}
                  index={i}
                  className={coffeeGrid.item(i)}
                />
              ))}
            </ul>
          )}

          <div className="flex flex-col items-center gap-4 text-center">
            <p className="text-white/80">{t.dining.tableNote}</p>
            <WhatsAppButton
              number={wa}
              locale={locale}
              topic={coffee.whatsappContext || coffee.title}
              intent="table"
              label={t.cta.reserveTable}
              context={coffee.title}
              variant="gold"
            />
          </div>
        </Section>
      )}

      {/* Cross-sell: the pool packages (family, adult, kids), so a café visit can become a pool day */}
      {poolPackages.length > 0 && (
        <Section id="pool-packages" tone="cream">
          <SectionHeader
            eyebrow={t.packages.poolEntryEyebrow}
            title={t.packages.poolEntryTitle}
            intro={t.packages.poolEntryIntro}
          />
          <PackageList
            packages={poolPackages}
            locale={locale}
            whatsapp={wa}
            topic={pool?.whatsappContext || pool?.title || t.nav.pool}
          />
          <div className="flex justify-center">
            <Link href={href('pool', locale, 'packages')} className="btn-outline">
              {t.packages.allPackages.replace('{name}', pool?.title || t.nav.pool)}
              <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
          </div>
        </Section>
      )}

      <CtaBand
        locale={locale}
        image={dining?.gallery?.[1]}
        title={t.dining.ctaTitle}
        text={t.dining.ctaText}
      >
        <WhatsAppButton
          number={wa}
          locale={locale}
          topic={topic}
          intent="table"
          label={t.cta.reserveTable}
          variant="gold"
        />
        <Link href={href('visit', locale)} className="btn-outline-light">
          {t.home.ctaSecondary}
        </Link>
      </CtaBand>
    </>
  )
}
