/**
 * Menu revamp (client feedback, Dec 2026). Run once per database, after deploying the code:
 *   pnpm payload run src/scripts/menu-revamp.ts                                  (local)
 *   DATABASE_URL="<neon direct url>" pnpm payload run src/scripts/menu-revamp.ts (preview)
 *
 * - Coffee & Eatery: the "dining" experience is renamed (its menu stays as it is).
 * - Pool: renamed D’Sanga Pool, as in the client's product list.
 * - Space Event: the former Work & Space experience becomes Space Event (key space-event); its coworking
 *   rates and coworking FAQs are taken off the site.
 * - Bali Swing: new experience (key swing).
 * - Packages: Pool (3 couple + 3 pool packages), Bali Swing (2), Space Event (4), each with a detail page.
 * - Home: the experiences intro names the four products.
 *
 * Prices are not known yet: packages show "Ask for price" until a price is filled in. Every record stays
 * marked as temporary data (Verified unchecked) until the client confirms it. Safe to run again: packages
 * are matched by slug and experiences by key.
 */
import { getPayload, type Payload } from 'payload'

import config from '../payload.config'

type Locale = 'en' | 'id'
type L<T = string> = Record<Locale, T>

// ── Lexical rich text ─────────────────────────────────────────────────────────
const block = { format: '', indent: 0, version: 1, direction: 'ltr' as const }
const text = (t: string) => ({ type: 'text', text: t, format: 0, mode: 'normal', style: '', detail: 0, version: 1 })
const rich = (paragraphs: string[]) => ({
  root: {
    type: 'root',
    ...block,
    children: paragraphs.map((p) => ({ type: 'paragraph', ...block, textFormat: 0, children: [text(p)] })),
  },
})

// ── Media by file name ────────────────────────────────────────────────────────
async function mediaIds(payload: Payload) {
  const { docs } = await payload.find({ collection: 'media', limit: 500, depth: 0, overrideAccess: true, pagination: false })
  const byName = new Map(docs.map((m) => [m.filename, m.id]))
  return (name: string) => byName.get(`temp-${name}.webp`) ?? null
}

// ── Packages ──────────────────────────────────────────────────────────────────
type PackageSeed = {
  slug: string
  product: 'pool' | 'swing' | 'space-event'
  group?: 'couple' | 'entry'
  tier?: 'bronze' | 'silver' | 'gold'
  image: string
  name: L
  tagline: L
  badge?: L
  summary: L
  description: L<string[]>
  priceUnit?: L
  suitableFor?: L
  duration?: L
  inclusions: L<string[]>
  goodToKnow: L<string[]>
}

const POOL_NOTES: L<string[]> = {
  en: [
    'Bring your swimwear; a change of clothes is handy.',
    'Children must be accompanied by an adult at all times.',
    'Send us your date on WhatsApp so we can check availability.',
  ],
  id: [
    'Bawa pakaian renang; baju ganti akan sangat membantu.',
    'Anak-anak wajib didampingi orang dewasa setiap saat.',
    'Kirim tanggal kunjungan lewat WhatsApp agar kami bisa cek ketersediaan.',
  ],
}

const COUPLE_BASE: L<string[]> = {
  en: ['Pool access', 'Shared locker for 2', 'Towels', 'Soft drinks'],
  id: ['Akses kolam', 'Loker bersama untuk 2 orang', 'Handuk', 'Soft drink'],
}

const SWING_NOTES: L<string[]> = {
  en: [
    'Always follow our staff’s safety instructions on the swing.',
    'Dresses for your photos are available on site; wear comfortable shoes.',
    'Your photos are sent to you as soft copies.',
  ],
  id: [
    'Selalu ikuti instruksi keselamatan dari petugas kami saat berayun.',
    'Gaun untuk berfoto tersedia di lokasi; gunakan alas kaki yang nyaman.',
    'Foto Anda dikirim dalam bentuk soft copy.',
  ],
}

const EVENT_NOTES: L<string[]> = {
  en: [
    'Tell us the date, the number of guests and the kind of event on WhatsApp.',
    'Ask us about a venue visit before you book.',
    'The final package and price are confirmed by our event team.',
  ],
  id: [
    'Kirim tanggal, jumlah tamu, dan jenis acara lewat WhatsApp.',
    'Tanyakan kunjungan ke venue sebelum Anda memesan.',
    'Paket dan harga akhir dikonfirmasi oleh tim event kami.',
  ],
}

const PACKAGES: PackageSeed[] = [
  // Pool · couple packages
  {
    slug: 'bronze-couple',
    product: 'pool',
    group: 'couple',
    tier: 'bronze',
    image: 'pool-main',
    name: { en: 'Bronze Couple Package', id: 'Paket Bronze Couple' },
    tagline: { en: 'A relaxed swim for two', id: 'Berenang santai berdua' },
    summary: {
      en: 'Everything two people need for an easy pool day: pool access, a shared locker, towels and cold soft drinks.',
      id: 'Semua yang dibutuhkan berdua untuk seharian santai di kolam: akses kolam, loker bersama, handuk, dan soft drink dingin.',
    },
    description: {
      en: [
        'The Bronze package is the simplest way to spend a day at D’Sanga Pool together. Swim, sunbathe and cool off surrounded by the green of Sukawati, at your own pace.',
        'Keep your things in your shared locker, dry off with the towels we provide and enjoy a cold soft drink by the water.',
      ],
      id: [
        'Paket Bronze adalah cara paling sederhana untuk menikmati D’Sanga Pool berdua. Berenang, berjemur, dan bersantai dikelilingi hijaunya Sukawati, sesuai ritme Anda.',
        'Simpan barang di loker bersama, keringkan badan dengan handuk yang kami sediakan, lalu nikmati soft drink dingin di tepi kolam.',
      ],
    },
    priceUnit: { en: '/ couple', id: '/ pasangan' },
    suitableFor: { en: '2 people', id: '2 orang' },
    inclusions: COUPLE_BASE,
    goodToKnow: POOL_NOTES,
  },
  {
    slug: 'silver-couple',
    product: 'pool',
    group: 'couple',
    tier: 'silver',
    image: 'pool-loungers',
    name: { en: 'Silver Couple Package', id: 'Paket Silver Couple' },
    tagline: { en: 'Your own daybed for the afternoon', id: 'Daybed pribadi untuk bersantai' },
    summary: {
      en: 'The Bronze package plus a daybed for 4 hours: swim, then stretch out in the shade with a cold drink.',
      id: 'Isi paket Bronze ditambah daybed selama 4 jam: berenang, lalu rebahan santai di tempat teduh dengan minuman dingin.',
    },
    description: {
      en: [
        'Silver turns a swim into a proper afternoon off. Besides pool access, a shared locker, towels and soft drinks, you get a daybed of your own for four hours.',
        'It is the perfect spot to read, nap or simply watch the palm trees move between swims.',
      ],
      id: [
        'Paket Silver mengubah waktu berenang menjadi sore yang benar-benar santai. Selain akses kolam, loker bersama, handuk, dan soft drink, Anda mendapat daybed pribadi selama empat jam.',
        'Tempat yang pas untuk membaca, tidur siang, atau sekadar menikmati pohon kelapa yang bergoyang di sela-sela berenang.',
      ],
    },
    priceUnit: { en: '/ couple', id: '/ pasangan' },
    suitableFor: { en: '2 people', id: '2 orang' },
    duration: { en: 'Daybed for 4 hours', id: 'Daybed 4 jam' },
    inclusions: {
      en: [...COUPLE_BASE.en, 'Daybed for 4 hours'],
      id: [...COUPLE_BASE.id, 'Daybed selama 4 jam'],
    },
    goodToKnow: POOL_NOTES,
  },
  {
    slug: 'gold-couple',
    product: 'pool',
    group: 'couple',
    tier: 'gold',
    image: 'pool-evening',
    name: { en: 'Gold Couple Package', id: 'Paket Gold Couple' },
    tagline: { en: 'The complete pool day, with a meal', id: 'Hari kolam lengkap, dengan makan' },
    badge: { en: 'Most complete', id: 'Paling lengkap' },
    summary: {
      en: 'Our most complete couple package: pool access, locker, towels, soft drinks, a daybed for 4 hours and a meal voucher.',
      id: 'Paket couple paling lengkap: akses kolam, loker, handuk, soft drink, daybed selama 4 jam, dan voucher makan.',
    },
    description: {
      en: [
        'Gold has everything in Silver, plus a meal voucher to enjoy at D’Sanga Coffee & Eatery. Swim, relax on your daybed for four hours and share a meal without leaving the grounds.',
        'Ideal for anniversaries, a long weekend afternoon or simply treating each other to a slow day in Sukawati.',
      ],
      id: [
        'Paket Gold berisi semua yang ada di Silver, ditambah voucher makan untuk dinikmati di D’Sanga Coffee & Eatery. Berenang, bersantai di daybed selama empat jam, lalu makan bersama tanpa perlu pergi ke mana-mana.',
        'Cocok untuk merayakan anniversary, menghabiskan sore akhir pekan, atau sekadar memanjakan diri berdua di Sukawati.',
      ],
    },
    priceUnit: { en: '/ couple', id: '/ pasangan' },
    suitableFor: { en: '2 people', id: '2 orang' },
    duration: { en: 'Daybed for 4 hours', id: 'Daybed 4 jam' },
    inclusions: {
      en: [...COUPLE_BASE.en, 'Daybed for 4 hours', 'Meal voucher'],
      id: [...COUPLE_BASE.id, 'Daybed selama 4 jam', 'Voucher makan'],
    },
    goodToKnow: POOL_NOTES,
  },
  // Pool · pool packages
  {
    slug: 'family-package',
    product: 'pool',
    group: 'entry',
    image: 'family-pool',
    name: { en: 'Family Package', id: 'Paket Keluarga' },
    tagline: { en: 'Pool fun for the whole family', id: 'Seru di kolam untuk satu keluarga' },
    summary: {
      en: 'Pool entry for two adults and two kids, with soft drinks to cool down.',
      id: 'Akses kolam untuk dua orang dewasa dan dua anak, dengan soft drink untuk menyegarkan diri.',
    },
    description: {
      en: [
        'A day out for the whole family. The kids splash and play in the water while you relax nearby, and everyone gets a soft drink when it is time for a break.',
      ],
      id: [
        'Seharian seru untuk satu keluarga. Anak-anak bermain air sepuasnya sementara Anda bersantai di dekatnya, dan semua mendapat soft drink saat waktunya istirahat.',
      ],
    },
    priceUnit: { en: '/ family', id: '/ keluarga' },
    suitableFor: { en: '2 adults + 2 kids', id: '2 dewasa + 2 anak' },
    inclusions: { en: ['Pool access', 'Soft drinks'], id: ['Akses kolam', 'Soft drink'] },
    goodToKnow: POOL_NOTES,
  },
  {
    slug: 'adult-package',
    product: 'pool',
    group: 'entry',
    image: 'pool-main',
    name: { en: 'Adult Package', id: 'Paket Dewasa' },
    tagline: { en: 'Pool entry for one adult', id: 'Akses kolam untuk satu orang dewasa' },
    summary: {
      en: 'A simple day at the pool for one adult, with a soft drink included.',
      id: 'Seharian santai di kolam untuk satu orang dewasa, sudah termasuk soft drink.',
    },
    description: {
      en: ['Come for a swim on your own or with friends who each have their own pass. Pool access and a soft drink are included.'],
      id: ['Datang berenang sendiri atau bersama teman dengan tiket masing-masing. Sudah termasuk akses kolam dan soft drink.'],
    },
    priceUnit: { en: '/ person', id: '/ orang' },
    suitableFor: { en: '1 adult', id: '1 dewasa' },
    inclusions: { en: ['Pool access', 'Soft drink'], id: ['Akses kolam', 'Soft drink'] },
    goodToKnow: POOL_NOTES,
  },
  {
    slug: 'kids-package',
    product: 'pool',
    group: 'entry',
    image: 'pool-kids',
    name: { en: 'Kids Package', id: 'Paket Anak' },
    tagline: { en: 'Pool entry for one child', id: 'Akses kolam untuk satu anak' },
    summary: {
      en: 'Pool entry for one child, with a soft drink included.',
      id: 'Akses kolam untuk satu anak, sudah termasuk soft drink.',
    },
    description: {
      en: ['Let the little ones enjoy the water while an adult keeps them company. Pool access and a soft drink are included.'],
      id: ['Biarkan si kecil menikmati air sambil didampingi orang dewasa. Sudah termasuk akses kolam dan soft drink.'],
    },
    priceUnit: { en: '/ child', id: '/ anak' },
    suitableFor: { en: '1 child', id: '1 anak' },
    inclusions: { en: ['Pool access', 'Soft drink'], id: ['Akses kolam', 'Soft drink'] },
    goodToKnow: POOL_NOTES,
  },
  // Bali Swing
  {
    slug: 'single-swing',
    product: 'swing',
    image: 'playground',
    name: { en: 'Single Swing Package', id: 'Paket Single Swing' },
    tagline: { en: 'Your solo moment above the green', id: 'Momen berayun sendiri di atas hijaunya alam' },
    summary: {
      en: 'Swing solo, relax on the bed swing, pose at our photo spots in a flowing dress and take home 2 soft copy photos.',
      id: 'Berayun sendiri, bersantai di bed swing, berpose di spot foto dengan gaun, dan bawa pulang 2 soft copy foto.',
    },
    description: {
      en: [
        'Feel the breeze as you swing out over the green of Sukawati. Then slow down on the bed swing and choose a flowing dress for your photos.',
        'Our photo spots are made for iconic shots, and you take home two soft copies of your favourites. A soft drink is included.',
      ],
      id: [
        'Rasakan semilir angin saat berayun di atas hijaunya Sukawati. Setelah itu, bersantai di bed swing dan pilih gaun untuk sesi foto Anda.',
        'Spot foto kami dibuat untuk foto-foto ikonik, dan Anda membawa pulang dua soft copy foto favorit. Sudah termasuk soft drink.',
      ],
    },
    priceUnit: { en: '/ pax', id: '/ pax' },
    suitableFor: { en: '1 person', id: '1 orang' },
    inclusions: {
      en: ['Single swing', 'Bed swing', 'Photo spots', 'Dress for your photos', '2 soft copy photos', 'Soft drink'],
      id: ['Single swing', 'Bed swing', 'Spot foto', 'Gaun untuk berfoto', '2 soft copy foto', 'Soft drink'],
    },
    goodToKnow: SWING_NOTES,
  },
  {
    slug: 'couple-swing',
    product: 'swing',
    image: 'village',
    name: { en: 'Couple Swing Package', id: 'Paket Couple Swing' },
    tagline: { en: 'Swing together, side by side', id: 'Berayun bersama, berdampingan' },
    summary: {
      en: 'Swing side by side, relax on the bed swing, pose at our photo spots in flowing dresses and take home 2 soft copy photos.',
      id: 'Berayun berdua, bersantai di bed swing, berpose di spot foto dengan gaun, dan bawa pulang 2 soft copy foto.',
    },
    description: {
      en: [
        'Share the thrill on our couple swing, with the rice fields and palm trees of Sukawati below you. Afterwards, relax together on the bed swing.',
        'Dress up for the photo spots and take home two soft copies of your best shots as a couple. Soft drinks are included. The price is per person.',
      ],
      id: [
        'Rasakan serunya berayun berdua di couple swing, dengan sawah dan pohon kelapa Sukawati di bawah Anda. Setelah itu, bersantai bersama di bed swing.',
        'Kenakan gaun untuk berfoto di spot foto dan bawa pulang dua soft copy foto terbaik berdua. Sudah termasuk soft drink. Harga dihitung per orang.',
      ],
    },
    priceUnit: { en: '/ pax', id: '/ pax' },
    suitableFor: { en: '2 people', id: '2 orang' },
    inclusions: {
      en: ['Couple swing', 'Bed swing', 'Photo spots', 'Dresses for your photos', '2 soft copy photos', 'Soft drinks'],
      id: ['Couple swing', 'Bed swing', 'Spot foto', 'Gaun untuk berfoto', '2 soft copy foto', 'Soft drink'],
    },
    goodToKnow: SWING_NOTES,
  },
  // Space Event (inclusions to be confirmed by the client)
  {
    slug: 'wedding',
    product: 'space-event',
    image: 'gathering',
    name: { en: 'Wedding Package', id: 'Paket Wedding' },
    tagline: { en: 'Say “yes” surrounded by nature', id: 'Hari bahagia dikelilingi alam' },
    summary: {
      en: 'Celebrate your wedding or reception in an open, green venue in the cultural heart of Sukawati.',
      id: 'Rayakan pernikahan atau resepsi Anda di venue terbuka dan hijau di jantung budaya Sukawati.',
    },
    description: {
      en: [
        'From an intimate ceremony to a festive reception, D’Sanga Space Event gives your big day a natural backdrop of gardens, palm trees and Balinese village life.',
        'Share your plans with us and our team will help you shape the day, from the layout to the timing.',
      ],
      id: [
        'Dari upacara yang intim hingga resepsi yang meriah, D’Sanga Space Event memberi latar alami berupa taman, pohon kelapa, dan suasana desa Bali untuk hari istimewa Anda.',
        'Ceritakan rencana Anda, dan tim kami akan membantu menyusun acaranya, dari tata letak hingga susunan waktu.',
      ],
    },
    inclusions: {
      en: ['Open-air venue for the ceremony or reception', 'Space for decoration, stage and catering', 'Planning with our event team'],
      id: ['Venue terbuka untuk upacara atau resepsi', 'Area untuk dekorasi, panggung, dan katering', 'Perencanaan bersama tim event kami'],
    },
    goodToKnow: EVENT_NOTES,
  },
  {
    slug: 'bazaar',
    product: 'space-event',
    image: 'event-market',
    name: { en: 'Bazaar Package', id: 'Paket Bazaar' },
    tagline: { en: 'A market space for brands and communities', id: 'Ruang pasar untuk brand dan komunitas' },
    summary: {
      en: 'Host a bazaar with booths, food stalls and live music in an open venue that is easy to reach in Sukawati.',
      id: 'Gelar bazaar dengan booth, stan makanan, dan musik langsung di venue terbuka yang mudah dijangkau di Sukawati.',
    },
    description: {
      en: [
        'Bring makers, brands and food vendors together in one lively place. The open grounds have room for booths and a stage, with the pool and eatery nearby for visitors.',
      ],
      id: [
        'Kumpulkan para pembuat, brand, dan penjual makanan di satu tempat yang ramai. Area terbuka kami cukup untuk booth dan panggung, dengan kolam dan eatery di dekatnya untuk pengunjung.',
      ],
    },
    inclusions: {
      en: ['Open area for booths and stalls', 'Space for a stage or live music', 'Planning with our event team'],
      id: ['Area terbuka untuk booth dan stan', 'Area untuk panggung atau musik langsung', 'Perencanaan bersama tim event kami'],
    },
    goodToKnow: EVENT_NOTES,
  },
  {
    slug: 'mice',
    product: 'space-event',
    image: 'work-pavilion',
    name: { en: 'MICE Package', id: 'Paket MICE' },
    tagline: { en: 'Meetings, incentives, conferences and exhibitions', id: 'Meeting, insentif, konferensi, dan pameran' },
    summary: {
      en: 'Take your meeting, team outing or company gathering out of the office and into the calm of Sukawati.',
      id: 'Bawa meeting, outing tim, atau acara kantor Anda keluar dari kantor menuju suasana tenang Sukawati.',
    },
    description: {
      en: [
        'Fresh air helps fresh ideas. Combine your sessions with a swim, a meal at D’Sanga Coffee & Eatery or time on the Bali Swing, and give your team a day to remember.',
      ],
      id: [
        'Udara segar membawa ide segar. Padukan sesi kerja dengan berenang, makan di D’Sanga Coffee & Eatery, atau mencoba Bali Swing, dan beri tim Anda hari yang berkesan.',
      ],
    },
    inclusions: {
      en: ['Meeting and gathering space surrounded by nature', 'Combine with pool, eatery and swing', 'Planning with our event team'],
      id: ['Ruang meeting dan berkumpul di tengah alam', 'Bisa dipadukan dengan kolam, eatery, dan swing', 'Perencanaan bersama tim event kami'],
    },
    goodToKnow: EVENT_NOTES,
  },
  {
    slug: 'sunday-market',
    product: 'space-event',
    image: 'bistro',
    name: { en: 'Sunday Market', id: 'Sunday Market' },
    tagline: { en: 'A weekly market for local makers', id: 'Pasar mingguan untuk pelaku usaha lokal' },
    summary: {
      en: 'Join or host the D’Sanga Sunday Market: local food, crafts and community, every Sunday in Sukawati.',
      id: 'Ikut atau gelar D’Sanga Sunday Market: kuliner lokal, kerajinan, dan komunitas, setiap hari Minggu di Sukawati.',
    },
    description: {
      en: [
        'Our Sunday Market brings local makers, farmers and food vendors together with families and visitors. Ask us about a stall or about organising a themed market day.',
      ],
      id: [
        'Sunday Market kami mempertemukan pelaku usaha lokal, petani, dan penjual makanan dengan keluarga dan pengunjung. Tanyakan kepada kami tentang lapak atau menggelar hari pasar bertema.',
      ],
    },
    inclusions: {
      en: ['Booth space for local makers and food vendors', 'Every Sunday in an open, green venue'],
      id: ['Lapak untuk pelaku usaha dan penjual makanan lokal', 'Setiap hari Minggu di venue terbuka dan hijau'],
    },
    goodToKnow: EVENT_NOTES,
  },
]

// ── Experiences ───────────────────────────────────────────────────────────────
const SWING = {
  title: { en: 'D’Sanga Bali Swing', id: 'D’Sanga Bali Swing' },
  tagline: { en: 'Swing Above the Green of Sukawati', id: 'Berayun di Atas Hijaunya Sukawati' },
  cardTag: { en: 'Swings, photo spots & dresses', id: 'Ayunan, spot foto & gaun' },
  summary: {
    en: 'Capture iconic moments from above with scenic swings, flowing dresses and aesthetic photo spots, right in Sukawati.',
    id: 'Abadikan momen ikonik dari ketinggian bersama ayunan, gaun, dan spot foto estetik, langsung di Sukawati.',
  },
  facilities: {
    en: ['Single and couple swings', 'Bed swing', 'Aesthetic photo spots', 'Dresses for photos'],
    id: ['Single dan couple swing', 'Bed swing', 'Spot foto estetik', 'Gaun untuk berfoto'],
  },
  rules: {
    en: ['Always follow our staff’s safety instructions and keep the safety equipment on while swinging.'],
    id: ['Selalu ikuti instruksi keselamatan dari petugas kami dan gunakan perlengkapan keselamatan selama berayun.'],
  },
}

const SPACE = {
  title: { en: 'D’Sanga Space Event', id: 'D’Sanga Space Event' },
  tagline: { en: 'Celebrate in the Heart of Sukawati', id: 'Rayakan di Jantung Sukawati' },
  cardTag: { en: 'Weddings, MICE, bazaars & markets', id: 'Wedding, MICE, bazaar & market' },
  summary: {
    en: 'Host unforgettable weddings, MICE, bazaars and Sunday markets in an open, green venue surrounded by Balinese village life.',
    id: 'Gelar wedding, MICE, bazaar, dan Sunday market yang berkesan di venue terbuka dan hijau, dikelilingi suasana desa Bali.',
  },
  facilities: {
    en: ['Open-air garden venue', 'Space for a stage', 'Pool & eatery nearby', 'Parking area'],
    id: ['Venue taman terbuka', 'Area untuk panggung', 'Dekat kolam & eatery', 'Area parkir'],
  },
}

async function run() {
  const payload = await getPayload({ config })
  const img = await mediaIds(payload)
  const base = { overrideAccess: true, depth: 0 } as const
  const log = (msg: string) => payload.logger.info(msg)

  // Create or update a localized record: English first as a draft, then Indonesian and publish.
  async function upsert(
    collection: 'packages' | 'experiences',
    where: Record<string, unknown>,
    shared: Record<string, unknown>,
    localized: L<Record<string, unknown>>,
  ) {
    const found = await payload.find({ collection, where: where as never, limit: 1, ...base, draft: true })
    let id = found.docs[0]?.id
    if (id) {
      await payload.update({ collection, id, locale: 'en', data: { ...shared, ...localized.en } as never, ...base, draft: true })
    } else {
      const created = await payload.create({
        collection,
        locale: 'en',
        data: { ...shared, ...localized.en, _status: 'draft' } as never,
        ...base,
        draft: true,
      })
      id = created.id
    }
    // Arrays are shared between languages, rows matched by id: reuse the English rows' ids so the
    // Indonesian labels land on the same rows instead of replacing them.
    const saved = (await payload.findByID({ collection, id, locale: 'en', ...base, draft: true })) as unknown as Record<
      string,
      unknown
    >
    const idData: Record<string, unknown> = { ...localized.id }
    for (const [key, value] of Object.entries(idData)) {
      const rows = saved[key]
      if (Array.isArray(value) && Array.isArray(rows)) {
        idData[key] = value.map((row, i) => ({ ...(row as object), id: (rows[i] as { id?: string })?.id }))
      }
    }
    await payload.update({ collection, id, locale: 'id', data: { ...shared, ...idData, _status: 'published' } as never, ...base })
    return id
  }

  // 1 · Coffee & Eatery
  const dining = await payload.find({ collection: 'experiences', where: { key: { equals: 'dining' } }, limit: 1, ...base })
  if (dining.docs[0]) {
    for (const locale of ['en', 'id'] as const) {
      await payload.update({
        collection: 'experiences',
        id: dining.docs[0].id,
        locale,
        data: { title: 'D’Sanga Coffee & Eatery', whatsappContext: 'D’Sanga Coffee & Eatery' } as never,
        ...base,
      })
    }
    log('Coffee & Eatery: renamed')
  }

  // 1b · Pool: same naming as the other products (client document)
  const pool = await payload.find({ collection: 'experiences', where: { key: { equals: 'pool' } }, limit: 1, ...base })
  if (pool.docs[0]) {
    for (const locale of ['en', 'id'] as const) {
      await payload.update({
        collection: 'experiences',
        id: pool.docs[0].id,
        locale,
        data: { title: 'D’Sanga Pool', whatsappContext: 'D’Sanga Pool' } as never,
        ...base,
      })
    }
    log('Pool: renamed')
  }

  // 2 · Space Event (was Work & Space)
  const work = await payload.find({
    collection: 'experiences',
    where: { key: { in: ['work-space', 'space-event'] } },
    limit: 1,
    ...base,
  })
  const spaceShared = {
    key: 'space-event',
    type: 'work',
    availability: 'available',
    heroImage: img('gathering'),
    gallery: ['gathering', 'event-market', 'event-acoustic', 'dining-garden'].map(img).filter(Boolean),
    prices: [],
    hours: { weekday: null, weekend: null },
    verified: false,
  }
  const spaceLocalized = (l: Locale) => ({
    title: SPACE.title[l],
    tagline: SPACE.tagline[l],
    cardTag: SPACE.cardTag[l],
    summary: SPACE.summary[l],
    facilities: SPACE.facilities[l].map((label) => ({ label })),
    capacity: null,
    terms: null,
    whatsappContext: SPACE.title[l],
  })
  await upsert(
    'experiences',
    work.docs[0] ? { id: { equals: work.docs[0].id } } : { key: { equals: 'space-event' } },
    { ...spaceShared, order: 5 },
    { en: spaceLocalized('en'), id: spaceLocalized('id') },
  )
  log('Space Event: ready')

  // 3 · Bali Swing
  const swingLocalized = (l: Locale) => ({
    title: SWING.title[l],
    tagline: SWING.tagline[l],
    cardTag: SWING.cardTag[l],
    summary: SWING.summary[l],
    facilities: SWING.facilities[l].map((label) => ({ label })),
    rules: rich(SWING.rules[l]),
    whatsappContext: SWING.title[l],
  })
  await upsert(
    'experiences',
    { key: { equals: 'swing' } },
    {
      key: 'swing',
      type: 'swing',
      availability: 'available',
      order: 4,
      heroImage: img('playground'),
      gallery: ['playground', 'village', 'creative-family', 'dining-garden'].map(img).filter(Boolean),
      verified: false,
    },
    { en: swingLocalized('en'), id: swingLocalized('id') },
  )
  log('Bali Swing: ready')

  // 4 · Packages
  for (const [index, p] of PACKAGES.entries()) {
    const localized = (l: Locale) => ({
      name: p.name[l],
      tagline: p.tagline[l],
      badge: p.badge?.[l] ?? null,
      summary: p.summary[l],
      description: rich(p.description[l]),
      priceUnit: p.priceUnit?.[l] ?? null,
      suitableFor: p.suitableFor?.[l] ?? null,
      duration: p.duration?.[l] ?? null,
      inclusions: p.inclusions[l].map((label) => ({ label })),
      goodToKnow: p.goodToKnow[l].map((t) => ({ text: t })),
    })
    await upsert(
      'packages',
      { slug: { equals: p.slug } },
      {
        slug: p.slug,
        product: p.product,
        group: p.group ?? null,
        tier: p.tier ?? null,
        image: img(p.image),
        order: index + 1,
        showPrice: true,
        verified: false,
      },
      { en: localized('en'), id: localized('id') },
    )
  }
  log(`Packages: ${PACKAGES.length} ready`)

  // 5 · Home: the experiences intro no longer mentions working space and play areas
  const INTRO: L = {
    en: 'Coffee & Eatery, Pool, Bali Swing and Space Event: four experiences in one place, close to nature and Sukawati culture.',
    id: 'Coffee & Eatery, Pool, Bali Swing, dan Space Event: empat pengalaman dalam satu kawasan, dekat dengan alam dan budaya Sukawati.',
  }
  for (const locale of ['en', 'id'] as const) {
    await payload.updateGlobal({
      slug: 'home-page',
      locale,
      overrideAccess: true,
      draft: false,
      data: { _status: 'published', experiences: { intro: INTRO[locale] } } as never,
    })
  }
  log('Home: experiences intro updated')

  // 6 · Coworking FAQs (Work & Space) off the site
  const faqs = await payload.find({
    collection: 'faqs',
    where: { and: [{ topic: { equals: 'work' } }, { _status: { equals: 'published' } }] },
    limit: 50,
    ...base,
  })
  for (const faq of faqs.docs) {
    await payload.update({ collection: 'faqs', id: faq.id, data: { _status: 'draft' } as never, ...base })
  }
  log(`Work & Space FAQs unpublished: ${faqs.docs.length}`)
}

await run()
process.exit(0)
