/**
 * About page → "Our story": the client's approved copy (Dec 2026), in both languages, published.
 * Run once per database:
 *   pnpm payload run src/scripts/about-story.ts                          (local)
 *   DATABASE_URL="<neon url>" pnpm payload run src/scripts/about-story.ts (preview)
 *
 * Also sets the story photo (rice fields) when it is in the media library.
 *
 * Markup in the strings below: **bold**, *italic*. Each experience is a list item: name (bold),
 * a line break, then its description. The About page shows the list as four cards.
 */
import { getPayload } from 'payload'

import config from '../payload.config'

type Locale = 'en' | 'id'

const COPY: Record<Locale, { intro: string[]; experiences: [string, string][] }> = {
  id: {
    intro: [
      'Terletak di jantung budaya Desa Sukawati, Bali, **D’SANGA Bistro, Pool and Space** merupakan destinasi wisata dan gaya hidup terpadu yang lahir dari penghormatan terhadap sejarah tanah kami, kawasan persawahan tradisional **Subak Sanga**, serta filosofi sakral Hindu **Dewata Nawa Sanga** yang melambangkan harmoni dan keseimbangan di sembilan penjuru semesta.',
      'Terinspirasi dari nilai keseimbangan tersebut, kami hadir sebagai ruang singgah yang menyatukan ketenangan alam Sukawati dengan kenyamanan modern melalui empat pengalaman utama dalam satu kawasan:',
    ],
    experiences: [
      ['D’SANGA Coffee & Eatery', 'Menikmati racikan kopi pilihan dan ragam sajian kuliner.'],
      ['D’SANGA Pool', 'Bersantai dan menyegarkan diri lewat beragam paket kolam renang dan *daybed*.'],
      ['D’SANGA Bali Swing', 'Mengabadikan momen ikonik dari ketinggian bersama gaun dan spot estetik.'],
      ['D’SANGA Space Event', 'Merayakan momen istimewa seperti *Wedding*, *MICE*, *Bazaar*, dan *Sunday Market*.'],
    ],
  },
  en: {
    intro: [
      'Nestled in the cultural heart of Sukawati Village, Bali, **D’SANGA Bistro, Pool and Space** is an integrated leisure and lifestyle destination rooted in the ancestral heritage of our land, **Subak Sanga**, and inspired by the sacred Hindu philosophy of **Dewata Nawa Sanga**, symbolizing balance and harmony across all nine directions of the universe.',
      'Guided by this spirit of harmony, we bring together the authentic warmth of Sukawati and modern comfort through four signature experiences under one roof:',
    ],
    experiences: [
      ['D’SANGA Coffee & Eatery', 'Savoring artisan coffee and curated dishes.'],
      ['D’SANGA Pool', 'Unwinding with flexible couple and family pool packages.'],
      ['D’SANGA Bali Swing', 'Capturing iconic memories with scenic swings and flowing dresses.'],
      ['D’SANGA Space Event', 'Hosting unforgettable *Weddings*, *MICE*, *Bazaars*, and *Sunday Markets*.'],
    ],
  },
}

// ── Lexical JSON ──────────────────────────────────────────────────────────────
const BOLD = 1
const ITALIC = 2

/** "**a** b *c*" → text nodes with Lexical format flags. */
function inline(markup: string) {
  return markup
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)
    .filter(Boolean)
    .map((part) => {
      const bold = part.startsWith('**')
      const italic = !bold && part.startsWith('*')
      const text = bold ? part.slice(2, -2) : italic ? part.slice(1, -1) : part
      return {
        type: 'text',
        text,
        format: bold ? BOLD : italic ? ITALIC : 0,
        mode: 'normal',
        style: '',
        detail: 0,
        version: 1,
      }
    })
}

const block = { format: '', indent: 0, version: 1, direction: 'ltr' as const }

function body(locale: Locale) {
  const { intro, experiences } = COPY[locale]
  return {
    root: {
      type: 'root',
      ...block,
      children: [
        ...intro.map((p) => ({ type: 'paragraph', ...block, textFormat: 0, children: inline(p) })),
        {
          type: 'list',
          ...block,
          listType: 'bullet',
          tag: 'ul',
          start: 1,
          children: experiences.map(([name, text], i) => ({
            type: 'listitem',
            ...block,
            value: i + 1,
            children: [...inline(`**${name}**`), { type: 'linebreak', version: 1 }, ...inline(text)],
          })),
        },
      ],
    },
  }
}

const payload = await getPayload({ config })

// Story photo: the rice fields (Subak Sanga). Kept as is when the photo is not in the library.
const { docs: photos } = await payload.find({
  collection: 'media',
  where: { filename: { equals: 'temp-village.webp' } },
  limit: 1,
  depth: 0,
  overrideAccess: true,
})
const image = photos[0]?.id

for (const locale of ['id', 'en'] as const) {
  await payload.updateGlobal({
    slug: 'about-page',
    locale,
    overrideAccess: true,
    draft: false,
    data: { _status: 'published', story: { body: body(locale), ...(image ? { image } : {}) } } as never,
  })
  payload.logger.info(`About story updated (${locale})`)
}
process.exit(0)
