import {
  Armchair,
  Bath,
  BedSingle,
  Camera,
  Car,
  ChefHat,
  CircleCheck,
  Clock,
  CupSoda,
  Flower2,
  Heart,
  Images,
  KeyRound,
  Mic,
  Projector,
  Shirt,
  Sofa,
  Sparkles,
  Speaker,
  Store,
  Tent,
  Ticket,
  Users,
  UtensilsCrossed,
  Waves,
  Wifi,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react'

import type { Locale, RouteKey } from '../i18n/config'
import type { Package } from '../payload-types'
import type { PackageProduct } from './queries'
import { formatRupiah } from './format'

/** Page that lists each product's packages; detail pages live under it (/pool/<slug>). */
export const PRODUCT_ROUTE: Record<PackageProduct, RouteKey> = {
  pool: 'pool',
  swing: 'swing',
  'space-event': 'spaceEvent',
}

/** Inclusion label → icon, by keyword (English and Indonesian). First match wins; default is a check. */
const ICON_RULES: [RegExp, LucideIcon][] = [
  [/bed swing|swing bed|ayunan ranjang/i, BedSingle],
  [/swing|ayunan/i, Wind],
  [/daybed|day bed/i, Sofa],
  [/locker|loker/i, KeyRound],
  [/towel|handuk/i, Bath],
  [/drink|minum|soda|juice|jus/i, CupSoda],
  [/meal|makan|voucher|food|kuliner|snack/i, UtensilsCrossed],
  [/soft copy|softcopy|file/i, Images],
  [/photo|foto|camera|kamera/i, Camera],
  [/dress|gaun|kostum|outfit/i, Shirt],
  [/pool|kolam|swim|renang/i, Waves],
  [/catering|katering|chef/i, ChefHat],
  [/sound|audio|speaker/i, Speaker],
  [/mic|stage|panggung|band|music|musik/i, Mic],
  [/projector|proyektor|screen|layar/i, Projector],
  [/wi-?fi|internet/i, Wifi],
  [/power|listrik|electric/i, Zap],
  [/chair|kursi|table|meja/i, Armchair],
  [/tent|tenda|canopy/i, Tent],
  [/booth|stand|stall|lapak|tenant/i, Store],
  [/decor|dekor|flower|bunga/i, Flower2],
  [/wedding|pernikahan|couple|pasangan/i, Heart],
  [/park|parkir/i, Car],
  [/hour|jam|time|waktu/i, Clock],
  [/ticket|tiket|entry|masuk|access|akses/i, Ticket],
  [/guest|tamu|person|orang|adult|dewasa|kid|anak|family|keluarga|pax/i, Users],
  [/special|spesial|bonus/i, Sparkles],
]

export const inclusionIcon = (label: string): LucideIcon =>
  ICON_RULES.find(([rule]) => rule.test(label))?.[1] ?? CircleCheck

const FROM: Record<Locale, string> = { en: 'From', id: 'Mulai' }

/** "Rp250.000", "From Rp1.500.000", or '' when there is no price or it is hidden. */
export function packagePrice(pkg: Pick<Package, 'price' | 'startingFrom'>, locale: Locale): string {
  if (pkg.price == null) return ''
  return pkg.startingFrom ? `${FROM[locale]} ${formatRupiah(pkg.price)}` : formatRupiah(pkg.price)
}

/** Lowest shown price of a list, e.g. for "Packages from Rp…" facts. */
export function lowestPrice(packages: Pick<Package, 'price'>[], locale: Locale): string {
  const prices = packages.map((p) => p.price).filter((p): p is number => p != null)
  return prices.length ? `${FROM[locale]} ${formatRupiah(Math.min(...prices))}` : ''
}
