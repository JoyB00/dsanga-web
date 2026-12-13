import type { CollectionConfig, Where } from 'payload'

import { canEditProducts } from '../access/roles'
import { governanceFields, publishStatusField } from '../fields/governance'
import { readPrice, showPriceField } from '../fields/price'
import { auditHooks } from '../hooks/auditLog'
import { restrictPublish } from '../hooks/restrictPublish'

/**
 * Pool, Coffee & Eatery, Bali Swing, Space Event and each activity (F-02 product management).
 * Their packages live in the Packages collection.
 * Status drives the "Coming Soon" label and hides items from the public site.
 */
export const Experiences: CollectionConfig = {
  slug: 'experiences',
  admin: {
    group: 'Products',
    useAsTitle: 'title',
    defaultColumns: ['title', 'publishStatus', 'type', 'availability', 'verified', 'updatedAt'],
  },
  versions: { drafts: true, maxPerDoc: 50 },
  access: {
    read: ({ req }) => {
      if (req.user) return true
      const publicOnly: Where = { and: [{ _status: { equals: 'published' } }, { availability: { not_equals: 'hidden' } }] }
      return publicOnly
    },
    create: canEditProducts,
    update: canEditProducts,
    delete: canEditProducts,
    readVersions: canEditProducts,
  },
  hooks: {
    beforeChange: [restrictPublish],
    ...auditHooks,
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'key',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Stable id used by the site, e.g. pool, dining, coffee, swing, space-event, playground.',
      },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { value: 'pool', label: 'Pool' },
        { value: 'dining', label: 'Coffee & Eatery' },
        { value: 'swing', label: 'Bali Swing' },
        // Value kept from "Work & Space" so existing records stay valid.
        { value: 'work', label: 'Space Event' },
        { value: 'activity', label: 'Activity' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      // Not "status": that name clashes with the drafts enum (_status) in Postgres.
      name: 'availability',
      type: 'select',
      required: true,
      defaultValue: 'available',
      options: [
        { value: 'available', label: 'Available / Tersedia' },
        { value: 'coming-soon', label: 'Coming Soon / Segera hadir' },
        { value: 'hidden', label: 'Hidden / Disembunyikan' },
      ],
      admin: { position: 'sidebar' },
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
            { name: 'tagline', type: 'text', localized: true },
            {
              name: 'cardTag',
              type: 'text',
              localized: true,
              admin: { description: 'Short line on the dark Home card, e.g. “Kids’ and adults’ pools”. Empty = tagline.' },
            },
            { name: 'summary', type: 'textarea', localized: true },
            { name: 'heroImage', type: 'upload', relationTo: 'media' },
            { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true },
            {
              name: 'facilities',
              type: 'array',
              fields: [{ name: 'label', type: 'text', required: true, localized: true }],
            },
            { name: 'capacity', type: 'text', localized: true },
          ],
        },
        {
          label: 'Hours & prices',
          description: 'Publishing changes here needs approver sign-off (F-11).',
          fields: [
            {
              name: 'hours',
              type: 'group',
              fields: [
                { name: 'weekday', type: 'text', admin: { placeholder: '08.00–18.00' } },
                { name: 'weekend', type: 'text', admin: { placeholder: '07.00–18.00' } },
                { name: 'note', type: 'text', localized: true },
              ],
            },
            {
              name: 'prices',
              type: 'array',
              fields: [
                { name: 'label', type: 'text', required: true, localized: true },
                // Numbers, so orders and invoices can use them.
                {
                  type: 'row',
                  fields: [
                    { name: 'weekdayAmount', type: 'number', min: 0, access: { read: readPrice }, admin: { description: 'Rupiah, no separators.' } },
                    { name: 'weekendAmount', type: 'number', min: 0, access: { read: readPrice }, admin: { description: 'Empty = no separate weekend price.' } },
                  ],
                },
                { name: 'startingFrom', type: 'checkbox', defaultValue: false, admin: { description: 'Show as “From Rp…”.' } },
                // Words instead of a number ("Free" / "Gratis"), so localized.
                { name: 'weekday', type: 'text', label: 'Weekday words', localized: true, access: { read: readPrice }, admin: { description: 'Only for words instead of a number, e.g. Free.' } },
                { name: 'weekend', type: 'text', label: 'Weekend words', localized: true, access: { read: readPrice } },
                { name: 'unit', type: 'text', localized: true, admin: { placeholder: '/ person' } },
              ],
            },
            { name: 'paymentNote', type: 'text', localized: true },
          ],
        },
        {
          label: 'Rules',
          fields: [
            { name: 'rules', type: 'richText', localized: true },
            { name: 'childPolicy', type: 'richText', localized: true },
            { name: 'terms', type: 'richText', localized: true },
          ],
        },
        {
          label: 'WhatsApp',
          fields: [
            {
              name: 'whatsappContext',
              type: 'text',
              localized: true,
              admin: {
                description: 'Topic used in the pre-filled WhatsApp message, e.g. "Pool" (F-03).',
              },
            },
          ],
        },
      ],
    },
  ],
}
