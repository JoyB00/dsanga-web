import type { MetadataRoute } from 'next'

import { href, isHiddenRoute, locales, routes, type RouteKey } from '@/i18n/config'
import { PRODUCT_ROUTE } from '@/lib/packages'
import { getPayloadClient } from '@/lib/payload'
import { languageAlternates, siteUrl } from '@/lib/seo'

/** XML sitemap with every page and package detail page in both languages, with hreflang links (spec §3.1, §9). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const absolute = (path: string) => `${base}${path === '/' ? '' : path}` || base
  const entry = (key: RouteKey, sub?: string) =>
    locales.map((locale) => ({
      url: absolute(href(key, locale, undefined, sub)),
      changeFrequency: key === 'events' || key === 'offers' ? ('weekly' as const) : ('monthly' as const),
      priority: key === 'home' ? 1 : key === 'privacy' ? 0.3 : sub ? 0.6 : 0.7,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(languageAlternates(key, sub)).map(([lang, path]) => [lang, absolute(path)]),
        ),
      },
    }))

  const pages = (Object.keys(routes) as RouteKey[]).filter((key) => !isHiddenRoute(key)).flatMap((key) => entry(key))

  // Published packages only (same rules as an anonymous visitor).
  const payload = await getPayloadClient()
  const packages = await payload
    .find({ collection: 'packages', overrideAccess: false, depth: 0, limit: 200, pagination: false, select: { slug: true, product: true } })
    .then((r) => r.docs)
    .catch(() => [])
  const details = packages.flatMap((pkg) => entry(PRODUCT_ROUTE[pkg.product], pkg.slug))

  return [...pages, ...details]
}
