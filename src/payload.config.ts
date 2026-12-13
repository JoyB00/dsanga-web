import { postgresAdapter } from '@payloadcms/db-postgres'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { AuditLogs } from './collections/AuditLogs'
import { Counters } from './collections/Counters'
import { DiningTables } from './collections/DiningTables'
import { Documents } from './collections/Documents'
import { Events } from './collections/Events'
import { Experiences } from './collections/Experiences'
import { Faqs } from './collections/Faqs'
import { Inquiries } from './collections/Inquiries'
import { Invoices } from './collections/Invoices'
import { Media } from './collections/Media'
import { MenuItems } from './collections/MenuItems'
import { Offers } from './collections/Offers'
import { Orders } from './collections/Orders'
import { PageIntros } from './collections/PageIntros'
import { Users } from './collections/Users'
import { VenuePackages } from './collections/VenuePackages'
import { Packages } from './collections/Packages'
import { AboutPage } from './globals/AboutPage'
import { HomePage } from './globals/HomePage'
import { InvoiceSettings } from './globals/InvoiceSettings'
import { PrivacyPage } from './globals/PrivacyPage'
import { SiteSettings } from './globals/SiteSettings'
import { requireBothLocales, requireBothLocalesGlobal } from './hooks/requireBothLocales'
import { withRevalidate, withRevalidateGlobal } from './hooks/revalidate'
import { withAuditGlobal } from './hooks/auditLog'
import { emailAdapter } from './integrations/email'
import { storagePlugin } from './integrations/storage'
import { expiryReminderTask } from './lib/reminders'
import type { CollectionConfig, GlobalConfig } from 'payload'

/** F-08: required text that must exist in both languages before publishing. */
const withBilingualPublish = (config: CollectionConfig, fields: string[]): CollectionConfig => ({
  ...config,
  hooks: { ...config.hooks, beforeChange: [...(config.hooks?.beforeChange ?? []), requireBothLocales(fields)] },
})
const withBilingualGlobal = (config: GlobalConfig, fields: string[]): GlobalConfig => ({
  ...config,
  hooks: { ...config.hooks, beforeChange: [...(config.hooks?.beforeChange ?? []), requireBothLocalesGlobal(fields)] },
})

/** F-01: editors can schedule publish / unpublish on everything that has drafts (runs via the jobs queue). */
const withSchedulePublish = <T extends CollectionConfig | GlobalConfig>(config: T): T => {
  const versions = config.versions
  if (!versions || typeof versions !== 'object' || !versions.drafts) return config
  const drafts = typeof versions.drafts === 'object' ? versions.drafts : {}
  return { ...config, versions: { ...versions, drafts: { ...drafts, schedulePublish: { timeFormat: 'HH:mm' } } } }
}

/** Public content: bilingual publish check (where not built in) + on-demand page refresh. */
const contentCollections = [
  withBilingualPublish(Experiences, ['title', 'facilities.*.label', 'prices.*.label']),
  withBilingualPublish(MenuItems, ['name']),
  withBilingualPublish(Events, ['title']),
  withBilingualPublish(Offers, ['title']),
  withBilingualPublish(Packages, ['name', 'inclusions.*.label']),
  withBilingualPublish(VenuePackages, ['name', 'inclusions.*.label']),
  withBilingualPublish(Faqs, ['question', 'answer']),
  PageIntros,
  Media,
  Documents,
].map(withRevalidate)
  .map(withSchedulePublish)

const contentGlobals = [withBilingualGlobal(SiteSettings, ['address']), HomePage, AboutPage, PrivacyPage]
  .map(withRevalidateGlobal)
  .map(withAuditGlobal)
  .map(withSchedulePublish)

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000',
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: '— D’Sanga CMS',
    },
    components: {
      // F-15: temporary-data status on the dashboard.
      beforeDashboard: [
        '/components/admin/VerificationStatus#VerificationStatus',
        // F-13: offers ending soon.
        '/components/admin/ExpiringSoon#ExpiringSoon',
      ],
    },
  },
  // F-08: English is the default language, Indonesian is a full second language. No silent fallback.
  localization: {
    locales: [
      { code: 'en', label: 'English' },
      { code: 'id', label: 'Bahasa Indonesia' },
    ],
    defaultLocale: 'en',
    fallback: false,
  },
  collections: [...contentCollections, Orders, Invoices, DiningTables, Inquiries, Users, AuditLogs, Counters],
  globals: [...contentGlobals, withAuditGlobal(InvoiceSettings)],
  editor: lexicalEditor(),
  email: emailAdapter,
  // Background jobs: scheduled publish / unpublish (F-01) every minute, expiry reminder (F-13) daily.
  // Runs inside the web server process (Docker/VPS). JOBS_AUTORUN=false turns it off (tests, extra instances).
  jobs: {
    tasks: [expiryReminderTask],
    autoRun: [
      { cron: '0 * * * * *', queue: 'default' },
      { cron: '0 */10 * * * *', queue: 'daily' },
    ],
    shouldAutoRun: () => process.env.JOBS_AUTORUN !== 'false',
  },
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [
    storagePlugin,
    seoPlugin({
      collections: ['experiences', 'events', 'offers'],
      uploadsCollection: 'media',
      tabbedUI: true,
      generateTitle: ({ doc }) => `${(doc as { title?: string })?.title ?? 'D’Sanga'} — D’Sanga`,
    }),
  ],
})
