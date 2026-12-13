import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { HIDDEN_ROUTES, href, isHiddenRoute, locales, MOVED_PATHS, routes, type Locale, type RouteKey } from '../../src/i18n/config'

const BASE = 'http://localhost:3000'
const PAGES = (Object.keys(routes) as RouteKey[]).filter((key) => !isHiddenRoute(key)).flatMap((key) =>
  locales.map((locale) => ({ key, locale, path: href(key, locale) })),
)
const other = (locale: Locale): Locale => (locale === 'en' ? 'id' : 'en')
const samePath = (a: string, b: string) => a.replace(/\/$/, '') === b.replace(/\/$/, '')

test.describe('Every page, both languages (spec §3.1, F-08, §9 SEO)', () => {
  for (const p of PAGES) {
    test(`${p.locale.toUpperCase()} ${p.key} → ${p.path}`, async ({ page }) => {
      const res = await page.goto(BASE + p.path)
      expect(res?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', p.locale)
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page).toHaveTitle(/D’Sanga/)
      expect(await page.locator('meta[name="description"]').getAttribute('content')).toBeTruthy()

      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      expect(samePath(new URL(canonical!).pathname, p.path)).toBe(true)
      for (const lang of ['en', 'id', 'x-default']) {
        const alt = await page.locator(`link[rel="alternate"][hreflang="${lang}"]`).getAttribute('href')
        const expected = href(p.key, lang === 'id' ? 'id' : 'en')
        expect(samePath(new URL(alt!).pathname, expected), `hreflang ${lang}`).toBe(true)
      }

      // Language switcher points to the same page in the other language (spec §3.2).
      const target = other(p.locale)
      await expect(page.locator(`header a[hreflang="${target}"]`)).toHaveAttribute('href', href(p.key, target))
    })
  }
})

test.describe('Routing', () => {
  test('Indonesian slugs map to the same page and English slugs redirect', async ({ page }) => {
    await page.goto(`${BASE}/id/tentang`)
    await expect(page).toHaveURL(/\/id\/tentang$/)
    await page.goto(`${BASE}/id/about`)
    await expect(page).toHaveURL(/\/id\/tentang$/)
    await page.goto(`${BASE}/en/pool`)
    await expect(page).toHaveURL(/\/pool$/)
  })

  test('renamed pages (Dining, Work & Space) redirect to their new address', async ({ request }) => {
    for (const [from, to] of MOVED_PATHS) {
      const res = await request.get(BASE + from, { maxRedirects: 0 })
      expect(res.status(), from).toBe(308)
      expect(new URL(res.headers().location, BASE).pathname, from).toBe(to)
    }
  })

  test('hidden pages (Activities, Offers) answer 404 and are not in the menu', async ({ page }) => {
    for (const key of HIDDEN_ROUTES) {
      for (const locale of locales) expect((await page.goto(BASE + href(key, locale)))?.status(), key).toBe(404)
    }
    await page.goto(BASE)
    for (const key of HIDDEN_ROUTES) {
      await expect(page.locator(`header a[href="${href(key, 'en')}"], footer a[href="${href(key, 'en')}"]`)).toHaveCount(0)
    }
  })

  test('unknown pages return 404', async ({ page }) => {
    expect((await page.goto(`${BASE}/does-not-exist`))?.status()).toBe(404)
  })

  test('a visitor who chose Indonesian lands on /id from the home page', async ({ page, context }) => {
    await context.addCookies([{ name: 'NEXT_LOCALE', value: 'id', url: BASE }])
    await page.goto(BASE)
    await expect(page).toHaveURL(`${BASE}/id`)
  })

  test('the language switcher keeps the page and remembers the choice', async ({ page, context }) => {
    await page.goto(`${BASE}/about`)
    await page.locator('header a[hreflang="id"]').click()
    await expect(page).toHaveURL(/\/id\/tentang$/)
    const cookie = (await context.cookies()).find((c) => c.name === 'NEXT_LOCALE')
    expect(cookie?.value).toBe('id')
  })

  test('sitemap lists all pages and package pages in both languages; robots.txt is served', async ({ request }) => {
    const payload = await getPayload({ config })
    const { totalDocs: packages } = await payload.count({ collection: 'packages', where: { _status: { equals: 'published' } } })
    const sitemap = await (await request.get(`${BASE}/sitemap.xml`)).text()
    expect(sitemap.match(/<url>/g)?.length).toBe(PAGES.length + packages * locales.length)
    expect(sitemap).toContain('hreflang="x-default"')
    expect((await request.get(`${BASE}/robots.txt`)).status()).toBe(200)
  })
})

test('no broken internal links on any page', async ({ page, request }) => {
  test.setTimeout(180_000)
  const links = new Set<string>()
  for (const p of PAGES) {
    await page.goto(BASE + p.path)
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href') ?? ''))
    for (const h of hrefs) {
      if (!h.startsWith('/') || h.startsWith('//')) continue
      links.add(h.split('#')[0] || '/')
    }
  }
  const broken: string[] = []
  for (const link of links) {
    const res = await request.get(BASE + link, { maxRedirects: 5 })
    if (res.status() >= 400) broken.push(`${link} → ${res.status()}`)
  }
  expect(broken, `checked ${links.size} links`).toEqual([])
})

test.describe('Mobile (375 px)', () => {
  test.use({ viewport: { width: 375, height: 800 } })

  test('no page scrolls sideways', async ({ page }) => {
    test.setTimeout(120_000)
    const wide: string[] = []
    for (const p of PAGES) {
      await page.goto(BASE + p.path)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      if (overflow > 1) wide.push(`${p.path} (+${overflow}px)`)
    }
    expect(wide).toEqual([])
  })

  test('menu opens, lists the pages and closes with Escape (layout v2 §4.1)', async ({ page }) => {
    await page.goto(BASE)
    const button = page.locator('header button[aria-controls="mobile-menu"]')
    await expect(button).toHaveAccessibleName('Open menu')
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    const panel = page.locator('#mobile-menu')
    await expect(panel.getByRole('link', { name: 'Contact' })).toBeVisible()
    await expect(panel.getByRole('link', { name: 'Gallery' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(button).toBeFocused()
    await expect(button).toHaveAccessibleName('Open menu')
  })
})

test.describe('Interactions', () => {
  test('experience filters narrow the catalog and announce the count (layout v2 §4.5)', async ({ page }) => {
    await page.goto(BASE)
    const catalog = page.locator('#experiences')
    const cards = catalog.locator('ul.grid > li')
    const total = await cards.count()
    const pool = catalog.getByRole('button', { name: /^Pool \(\d+\)$/ })
    await pool.click()
    await expect(pool).toHaveAttribute('aria-pressed', 'true')
    const shown = await cards.count()
    expect(shown).toBeGreaterThan(0)
    expect(shown).toBeLessThan(total)
    await expect(catalog.locator('[aria-live]')).toHaveText(`${shown} experiences shown`)
  })

  test('Home shows the active offers and event packages, and the hero button leads there (layout v3)', async ({ page }) => {
    const payload = await getPayload({ config })
    const now = new Date().toISOString()
    const offers = isHiddenRoute('offers')
      ? { docs: [] }
      : await payload.find({
          collection: 'offers',
          locale: 'en',
          where: { and: [{ _status: { equals: 'published' } }, { validFrom: { less_than_equal: now } }, { validUntil: { greater_than_equal: now } }] },
          sort: 'validUntil',
          limit: 4,
        })
    const venues = await payload.find({
      collection: 'packages',
      locale: 'en',
      where: { and: [{ _status: { equals: 'published' } }, { product: { equals: 'space-event' } }] },
    })
    await page.goto(BASE)
    await page.getByRole('link', { name: 'See Packages' }).click()
    await expect(page).toHaveURL(/#packages$/)
    const section = page.locator('#packages')
    for (const o of offers.docs) await expect(section.getByRole('heading', { name: o.title })).toBeVisible()
    for (const v of venues.docs) await expect(section.getByRole('heading', { name: v.name })).toBeVisible()
    await expect(page.locator('main video, main iframe[src*="youtube"]')).toHaveCount(0)
  })

  test('FAQ answers open and close (F-10)', async ({ page }) => {
    await page.goto(`${BASE}/visit`)
    const item = page.locator('main details').first()
    const wasOpen = await item.evaluate((d) => (d as HTMLDetailsElement).open)
    await item.locator('summary').click()
    expect(await item.evaluate((d) => (d as HTMLDetailsElement).open)).toBe(!wasOpen)
  })

  test('menu tabs work with the arrow keys', async ({ page }) => {
    await page.goto(`${BASE}/coffee-eatery`)
    const tabs = page.getByRole('tab')
    await tabs.first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
    await expect(tabs.nth(1)).toBeFocused()
    await expect(page.getByRole('tabpanel')).toBeVisible()
  })

  test('gallery lightbox opens, closes with Escape and returns focus', async ({ page }) => {
    await page.goto(`${BASE}/gallery`)
    const first = page.locator('ul li button[aria-label]').first()
    await first.click()
    const dialog = page.locator('dialog[open]')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(first).toBeFocused()
  })
})

test.describe('Contact form (F-14)', () => {
  const email = 'e2e-visitor@qa.test'
  test.afterAll(async () => {
    const payload = await getPayload({ config })
    await payload.delete({ collection: 'inquiries', where: { email: { equals: email } } })
  })

  test('shows errors, moves focus, then sends', async ({ page }) => {
    await page.goto(`${BASE}/contact`)
    const form = page.locator('form')
    await form.getByRole('button', { name: /send/i }).click()
    await expect(form.locator('.field-error').first()).toBeVisible()
    await expect(form.locator('[name="name"]')).toBeFocused()

    await form.locator('[name="name"]').fill('E2E Visitor')
    await form.locator('[name="email"]').fill(email)
    await form.locator('[name="message"]').fill('Automated test message, please ignore.')
    await form.locator('[name="consent"]').check()
    await form.getByRole('button', { name: /send/i }).click()
    await expect(page.getByRole('status')).toBeVisible()
  })
})

test.describe('Packages (Pool, Bali Swing, Space Event)', () => {
  const published = async (product: 'pool' | 'swing' | 'space-event') => {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'packages',
      locale: 'en',
      where: { and: [{ _status: { equals: 'published' } }, { product: { equals: product } }] },
      sort: 'order',
    })
    return docs
  }

  test('Pool lists couple and pool packages; a card opens its detail page with a WhatsApp booking link', async ({ page }) => {
    const packages = await published('pool')
    test.skip(!packages.length, 'No pool packages')
    await page.goto(`${BASE}/pool`)
    for (const pkg of packages) await expect(page.getByRole('heading', { name: pkg.name, exact: true })).toBeVisible()
    const first = packages[0]
    await page.getByRole('link', { name: 'View package' }).first().click()
    await expect(page).toHaveURL(new RegExp(`/pool/${first.slug}$`))
    await expect(page.locator('h1')).toHaveText(first.name)
    const book = page.getByRole('link', { name: /Book this package/ }).first()
    await expect(book).toHaveAttribute('href', /wa\.me|whatsapp/)
    for (const item of first.inclusions ?? []) await expect(page.locator('#included').getByText(item.label, { exact: true }).first()).toBeVisible()
  })

  test('Bali Swing and Space Event list their packages', async ({ page }) => {
    for (const [product, path] of [['swing', '/swing'], ['space-event', '/space-event']] as const) {
      const packages = await published(product)
      await page.goto(BASE + path)
      for (const pkg of packages) await expect(page.getByRole('heading', { name: pkg.name, exact: true })).toBeVisible()
    }
  })

  test('detail pages switch language on the same package; unknown packages answer 404', async ({ page }) => {
    const [pkg] = await published('swing')
    test.skip(!pkg, 'No swing packages')
    await page.goto(`${BASE}/swing/${pkg.slug}`)
    await expect(page.locator('header a[hreflang="id"]')).toHaveAttribute('href', `/id/swing/${pkg.slug}`)
    expect((await page.goto(`${BASE}/swing/no-such-package`))?.status()).toBe(404)
    expect((await page.goto(`${BASE}/pool/${pkg.slug}`))?.status()).toBe(404)
  })
})

test.describe('Welcome offer popup', () => {
  test('stays away in automated browsers, so it never covers other tests', async ({ page }) => {
    await page.goto(BASE)
    await page.waitForTimeout(3600)
    await expect(page.locator('dialog.welcome-offer[open]')).toHaveCount(0)
  })

  test('is off while the Offers page is hidden', async ({ page }) => {
    test.skip(!isHiddenRoute('offers'), 'Offers page is shown')
    await page.goto(`${BASE}/?offer-preview`)
    await page.waitForTimeout(3600)
    await expect(page.locator('dialog.welcome-offer')).toHaveCount(0)
  })

  test('?offer-preview shows the newest offers; Esc closes it and it is remembered', async ({ page }) => {
    test.skip(isHiddenRoute('offers'), 'Offers page is hidden')
    await page.goto(`${BASE}/?offer-preview`)
    const dialog = page.locator('dialog.welcome-offer[open]')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { level: 2 })).toBeVisible()
    await expect(dialog.getByRole('link', { name: 'See all offers' })).toHaveAttribute('href', '/offers')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem('dsanga_offers_seen'))) ?? '[]').length).toBeGreaterThan(0)
  })
})

test.describe('Scroll animation (once per page visit)', () => {
  const ANIMATED = 'main .reveal-children > *, main [data-stagger] > *'
  const state = (page: import('@playwright/test').Page) =>
    page.evaluate((sel) => {
      const H = innerHeight
      return [...document.querySelectorAll(sel)].map((el) => {
        const r = el.getBoundingClientRect()
        return {
          onScreen: r.width > 0 && r.bottom > 0 && r.top < H,
          below: r.width > 0 && r.top >= H,
          opacity: Number(getComputedStyle(el).opacity),
          running: el.getAnimations().filter((a) => a.playState === 'running').length,
        }
      })
    }, ANIMATED)

  test('content on screen at load is never hidden; content below rises in once', async ({ page }) => {
    await page.goto(BASE + href('home', 'en'))
    for (const s of await state(page)) if (s.onScreen) expect(s.opacity).toBe(1)
    // The Motion chunk loads after the page is interactive and hides what is below the fold.
    await expect.poll(async () => (await state(page)).some((s) => s.below && s.opacity === 0)).toBe(true)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect
      .poll(async () => (await state(page)).filter((s) => s.onScreen).every((s) => s.opacity === 1))
      .toBe(true)
  })

  test('scrolling back up shows the content normally, without animation', async ({ page }) => {
    await page.goto(BASE + href('home', 'en'))
    await expect.poll(async () => (await state(page)).some((s) => s.below && s.opacity === 0)).toBe(true)
    // Walk down so everything plays once, then jump back to the top.
    const max = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y <= max; y += 500) {
      await page.evaluate((top) => window.scrollTo(0, top), y)
      await page.waitForTimeout(150)
    }
    await page.waitForTimeout(1500)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(100)
    for (const s of await state(page)) {
      expect(s.opacity).toBe(1)
      expect(s.running).toBe(0)
    }
  })

  test('reduced motion: nothing is hidden or animated', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(BASE + href('home', 'en'))
    await page.waitForTimeout(800)
    for (const s of await state(page)) expect(s.opacity).toBe(1)
  })
})
