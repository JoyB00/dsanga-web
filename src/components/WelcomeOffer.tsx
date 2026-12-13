import { href, isHiddenRoute, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { formatDate, formatRupiah } from '@/lib/format'
import { mediaSrc } from '@/lib/media'
import { getActiveOffers } from '@/lib/queries'
import { whatsappUrl } from '@/lib/whatsapp'
import type { Media } from '@/payload-types'
import { WelcomeOfferDialog, type WelcomeSlide } from './WelcomeOfferDialog'

/** Shown at most this many offers in the popup (newest first). */
const MAX = 3

/** Last moment of the offer's final day, Bali time (WITA, UTC+8). */
function endOfDay(iso: string) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date(iso))
  return `${day}T23:59:59+08:00`
}

/** Published in the last two weeks: labelled "New offer". Pages re-render at least every 5 min. */
const isRecent = (iso: string) => Date.now() - Date.parse(iso) < 1000 * 60 * 60 * 24 * 14

/**
 * Welcome popup (first visit): the newest active offers, prepared on the server so the client part
 * only gets plain strings. Nothing renders when there is no active offer.
 */
export async function WelcomeOffer({ locale, whatsapp }: { locale: Locale; whatsapp?: string | null }) {
  // Off while the Offers page is hidden: the popup links there.
  if (isHiddenRoute('offers')) return null
  const offers = await getActiveOffers(locale, 12).catch(() => [])
  if (!offers.length) return null
  const t = getDictionary(locale)

  const newest = [...offers]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, MAX)

  const slides: WelcomeSlide[] = newest.map((offer) => {
    const image = typeof offer.image === 'object' ? (offer.image as Media | null) : null
    const saving =
      offer.price != null && offer.originalPrice != null && offer.originalPrice > offer.price
        ? offer.originalPrice - offer.price
        : null
    return {
      id: String(offer.id),
      title: offer.title,
      category: offer.category ?? null,
      summary: offer.summary ?? null,
      image: image ? (mediaSrc(image.sizes?.hero?.url || image.url, image.updatedAt) ?? null) : null,
      imageAlt: image?.alt ?? '',
      price: offer.price != null ? formatRupiah(offer.price) : null,
      originalPrice: saving ? formatRupiah(offer.originalPrice) : null,
      priceUnit: offer.priceUnit ?? null,
      saving: saving ? t.home.packageSave.replace('{n}', formatRupiah(saving)) : null,
      validUntil: `${t.home.validUntil} ${formatDate(offer.validUntil, locale)}`,
      endsAt: endOfDay(offer.validUntil),
      whatsapp: whatsappUrl(whatsapp, locale, offer.title, {
        intent: 'booking',
        askPrice: offer.price == null,
      }),
      isNew: isRecent(offer.createdAt),
    }
  })

  return (
    <WelcomeOfferDialog
      slides={slides}
      offersHref={href('offers', locale)}
      t={{ ...t.welcomeOffer, book: t.cta.bookViaWhatsApp }}
    />
  )
}
