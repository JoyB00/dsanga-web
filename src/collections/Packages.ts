import type { CollectionConfig } from 'payload'

import { canEditProducts } from '../access/roles'
import { governanceFields, publishStatusField } from '../fields/governance'
import { readPrice, showPriceField } from '../fields/price'
import { auditHooks } from '../hooks/auditLog'
import { restrictPublish } from '../hooks/restrictPublish'

/** Products that sell packages; each has a list on its page and a detail page per package. */
export const PACKAGE_PRODUCTS = [
  { value: 'pool', label: 'Pool' },
  { value: 'swing', label: 'Bali Swing' },
  { value: 'space-event', label: 'Space Event' },
] as const

/** Pool packages come in two lists on the Pool page. */
export const POOL_GROUPS = [
  { value: 'couple', label: 'Couple package (Bronze / Silver / Gold)' },
  { value: 'entry', label: 'Pool package (family / adult / kids)' },
] as const

/**
 * Packages for Pool, Bali Swing and Space Event (Dec 2026). Each published package is a card on its
 * product page and has its own detail page (/pool/<slug>, /swing/<slug>, /space-event/<slug>) with a
 * WhatsApp booking button. Prices follow the same rules as everywhere else (showPrice, F-11).
 */
export const Packages: CollectionConfig = {
  slug: 'packages',
  admin: {
    group: 'Products',
    useAsTitle: 'name',
    defaultColumns: ['name', 'publishStatus', 'product', 'group', 'price', 'verified'],
    listSearchableFields: ['name', 'slug'],
  },
  defaultSort: 'order',
  versions: { drafts: true, maxPerDoc: 25 },
  access: {
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    create: canEditProducts,
    update: canEditProducts,
    delete: canEditProducts,
    readVersions: canEditProducts,
  },
  hooks: { beforeChange: [restrictPublish], ...auditHooks },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    {
      name: 'product',
      type: 'select',
      required: true,
      index: true,
      options: [...PACKAGE_PRODUCTS],
      admin: { position: 'sidebar' },
    },
    {
      name: 'group',
      label: 'Pool list',
      type: 'select',
      options: [...POOL_GROUPS],
      admin: { position: 'sidebar', condition: (data) => data?.product === 'pool' },
      validate: (value: unknown, { siblingData }: { siblingData: { product?: string } }) =>
        siblingData?.product !== 'pool' || value ? true : 'Choose the list this pool package belongs to.',
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Web address of the detail page, e.g. bronze-couple → /pool/bronze-couple. Lowercase letters, numbers and dashes.',
      },
      validate: (value: unknown) =>
        typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true
          : 'Use lowercase letters, numbers and dashes only (e.g. gold-couple).',
    },
    {
      name: 'tier',
      type: 'select',
      options: [
        { value: 'bronze', label: 'Bronze' },
        { value: 'silver', label: 'Silver' },
        { value: 'gold', label: 'Gold' },
      ],
      admin: { position: 'sidebar', description: 'Optional metal colour on the card and detail page.' },
    },
    { name: 'order', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    showPriceField,
    ...governanceFields,
    publishStatusField,
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'tagline', type: 'text', localized: true, admin: { description: 'One short line under the name.' } },
            {
              name: 'badge',
              type: 'text',
              localized: true,
              admin: { description: 'Optional label on the card, e.g. “Most popular”.' },
            },
            { name: 'summary', type: 'textarea', localized: true, admin: { description: 'Two or three sentences on the card and at the top of the detail page.' } },
            { name: 'description', type: 'richText', localized: true, admin: { description: 'Longer story on the detail page.' } },
            { name: 'image', type: 'upload', relationTo: 'media' },
            { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true, admin: { description: 'Extra photos on the detail page (optional).' } },
          ],
        },
        {
          label: 'Price & inclusions',
          description: 'Publishing price changes needs approver sign-off (F-11).',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'price', type: 'number', min: 0, access: { read: readPrice }, admin: { description: 'Rupiah, no separators. Empty = “Ask for price”.' } },
                { name: 'priceUnit', type: 'text', localized: true, admin: { placeholder: '/ couple' } },
              ],
            },
            { name: 'startingFrom', type: 'checkbox', defaultValue: false, admin: { description: 'Show as “From Rp…”.' } },
            {
              type: 'row',
              fields: [
                { name: 'suitableFor', type: 'text', localized: true, admin: { placeholder: '2 people' } },
                { name: 'duration', type: 'text', localized: true, admin: { placeholder: '4 hours' } },
              ],
            },
            {
              name: 'inclusions',
              type: 'array',
              admin: { description: 'What the package includes. Shown as a checklist with icons.' },
              fields: [{ name: 'label', type: 'text', required: true, localized: true }],
            },
            {
              name: 'goodToKnow',
              label: 'Good to know',
              type: 'array',
              admin: { description: 'Practical notes on the detail page (what to bring, booking, rules).' },
              fields: [{ name: 'text', type: 'text', required: true, localized: true }],
            },
          ],
        },
      ],
    },
  ],
}
