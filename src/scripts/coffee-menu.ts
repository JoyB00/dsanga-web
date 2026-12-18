/**
 * More coffee on the Coffee & Eatery menu (client request, Dec 2026): Espresso, Americano, Cappuccino,
 * Mont Blanc, Es Kopi Susu Gula Aren and Affogato, each with a temporary Unsplash photo. Run once per database:
 *   pnpm payload run src/scripts/coffee-menu.ts                                        (local)
 *   DATABASE_URL="<neon direct url>" S3_…="…" pnpm payload run src/scripts/coffee-menu.ts (preview, photos to R2)
 *
 * Prices are not known yet: showPrice stays off, like the other coffee items. Everything stays marked as
 * temporary data (Verified unchecked). Safe to run again: photos are matched by file name, items by English name.
 */
import { getPayload } from 'payload'

import config from '../payload.config'
import { COFFEE_MENU } from '../seed/coffeeMenu'
import { loadStock, stockFor, stockUsage } from '../seed/stockPhotos'

const payload = await getPayload({ config })
const base = { overrideAccess: true, depth: 0 } as const
const log = (msg: string) => payload.logger.info(msg)

// Against the preview database the photos must go to R2; without it they would only exist on this laptop.
if (/neon\.tech/.test(process.env.DATABASE_URL ?? '') && !process.env.S3_BUCKET) {
  payload.logger.error('Neon database but no S3_BUCKET: set the R2 variables too, or the photos will not reach Vercel.')
  process.exit(1)
}

const { docs: all } = await payload.find({ collection: 'menu-items', limit: 500, pagination: false, ...base, draft: true })
let order = Math.max(0, ...all.map((d) => d.order ?? 0))

for (const item of COFFEE_MENU) {
  // Photo
  const key = `menu-${item.key}`
  const filename = `temp-${key}.webp`
  let image = (await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, ...base }))
    .docs[0]?.id
  if (!image) {
    const stock = stockFor(key)
    if (!stock) throw new Error(`No stock photo for ${key}`)
    const data = await loadStock(stock.key, stock.photo)
    const doc = await payload.create({
      collection: 'media',
      locale: 'en',
      data: { alt: stock.photo.en ?? item.en.name, usageRights: stockUsage(stock.photo), verified: false },
      file: { data, mimetype: 'image/jpeg', name: `temp-${key}.jpg`, size: data.length },
      ...base,
    })
    await payload.update({ collection: 'media', id: doc.id, locale: 'id', data: { alt: stock.photo.id ?? item.id.name }, ...base })
    image = doc.id
  }

  // Menu item: English first as a draft, then Indonesian and publish (both languages are required to publish).
  const shared = { category: 'coffee', showPrice: false, image, verified: false } as const
  const found = all.find((d) => d.name === item.en.name)
  let id = found?.id
  if (id) {
    await payload.update({ collection: 'menu-items', id, locale: 'en', data: { ...shared, ...item.en }, ...base, draft: true })
  } else {
    order += 1
    const created = await payload.create({
      collection: 'menu-items',
      locale: 'en',
      data: { ...shared, ...item.en, order, _status: 'draft' },
      ...base,
      draft: true,
    })
    id = created.id
  }
  await payload.update({ collection: 'menu-items', id, locale: 'id', data: { ...shared, ...item.id, _status: 'published' }, ...base })
  log(`${item.en.name}: ready`)
}

log(`Coffee menu: ${COFFEE_MENU.length} items ready`)
process.exit(0)
