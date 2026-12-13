export const locales = ['en', 'id'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'

export const isLocale = (value: string | undefined): value is Locale =>
  Boolean(value && (locales as readonly string[]).includes(value))

/** Resolve the [locale] route param (falls back to English). */
export const localeFromParams = async (params: Promise<{ locale: string }>): Promise<Locale> => {
  const { locale } = await params
  return isLocale(locale) ? locale : defaultLocale
}

/**
 * Public URL slugs per language (spec §3.1). The app folders use the English slug;
 * src/proxy.ts maps /id/<indonesian-slug> onto them.
 */
export const routes = {
  home: { en: '', id: '' },
  about: { en: 'about', id: 'tentang' },
  pool: { en: 'pool', id: 'pool' },
  dining: { en: 'coffee-eatery', id: 'coffee-eatery' },
  swing: { en: 'swing', id: 'swing' },
  spaceEvent: { en: 'space-event', id: 'space-event' },
  activities: { en: 'activities', id: 'aktivitas' },
  events: { en: 'events', id: 'events' },
  offers: { en: 'offers', id: 'promo' },
  gallery: { en: 'gallery', id: 'galeri' },
  visit: { en: 'visit', id: 'info-kunjungan' },
  contact: { en: 'contact', id: 'kontak' },
  privacy: { en: 'privacy', id: 'kebijakan-privasi' },
} as const

export type RouteKey = keyof typeof routes

/**
 * Pages switched off for now (Dec 2026: Activities and Offers are not used yet). They are left out of
 * the menus, the footer and the sitemap, and answer 404. Remove a key here to bring the page back.
 */
export const HIDDEN_ROUTES: readonly RouteKey[] = ['activities', 'offers']
export const isHiddenRoute = (key: RouteKey) => HIDDEN_ROUTES.includes(key)

/** Old public URLs that moved (Dec 2026), as [from, to]; next.config turns them into redirects. */
export const MOVED_PATHS: [string, string][] = [
  ['/dining', '/coffee-eatery'],
  ['/id/bistro-coffee', '/id/coffee-eatery'],
  ['/id/dining', '/id/coffee-eatery'],
  ['/work-space', '/space-event'],
  ['/id/work-space', '/id/space-event'],
]

export const routeKeyForSlug = (locale: Locale, slug: string): RouteKey | undefined =>
  (Object.keys(routes) as RouteKey[]).find((key) => routes[key][locale] === slug)

/**
 * Which page a pathname points to. Accepts public URLs (/pool, /id/coffee-eatery) and the
 * internal rewritten form (/en/pool, /id/dining), so it works wherever the path comes from.
 */
export const routeKeyFromPathname = (pathname: string): RouteKey => {
  const segments = pathname.split('/').filter(Boolean)
  const prefixed = segments[0] === 'id' || segments[0] === 'en'
  const slug = (prefixed ? segments[1] : segments[0]) ?? ''
  return routeKeyForSlug('id', slug) ?? routeKeyForSlug('en', slug) ?? 'home'
}

/** Path below the page in a pathname, e.g. "gold-couple" in /id/pool/gold-couple ('' when none). */
export const subPathFromPathname = (pathname: string): string => {
  const segments = pathname.split('/').filter(Boolean)
  const prefixed = segments[0] === 'id' || segments[0] === 'en'
  return segments.slice(prefixed ? 2 : 1).join('/')
}

/**
 * Public href for a page in a language: English has no prefix, Indonesian lives under /id.
 * `sub` adds a path below the page, e.g. a package: href('pool', 'id', undefined, 'gold-couple').
 */
export const href = (key: RouteKey, locale: Locale, hash?: string, sub?: string): string => {
  const slug = [routes[key][locale], sub].filter(Boolean).join('/')
  const base = locale === defaultLocale ? `/${slug}` : `/id${slug ? `/${slug}` : ''}`
  return hash ? `${base}#${hash}` : base
}
