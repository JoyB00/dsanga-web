import type { CollectionConfig } from 'payload'

import { canEditContent } from '../access/roles'
import { governanceFields, publishStatusField } from '../fields/governance'
import { readPrice, showPriceField } from '../fields/price'
import { auditHooks } from '../hooks/auditLog'
import { restrictPublish } from '../hooks/restrictPublish'

/**
 * Former venue hire packages (Events page). Replaced by Space Event packages in Packages (Dec 2026);
 * kept for existing orders and invoices, hidden from the menu.
 */
export const VenuePackages: CollectionConfig = {
  slug: 'venue-packages',
  admin: { group: 'Content', hidden: true, useAsTitle: 'name', defaultColumns: ['name', 'publishStatus', 'capacity', 'priceFrom', 'verified'] },
  versions: { drafts: true, maxPerDoc: 10 },
  access: {
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    create: canEditContent,
    update: canEditContent,
    delete: canEditContent,
  },
  hooks: { beforeChange: [restrictPublish], ...auditHooks },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'capacity', type: 'number', required: true, min: 1 },
    { name: 'image', type: 'upload', relationTo: 'media', admin: { description: 'Photo on the package card (Home). Landscape or portrait.' } },
    { name: 'priceFrom', type: 'number', min: 0, access: { read: readPrice }, admin: { description: 'Leave empty for "On request".' } },
    {
      name: 'inclusions',
      type: 'array',
      fields: [{ name: 'label', type: 'text', required: true, localized: true }],
    },
    { name: 'order', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    showPriceField,
    ...governanceFields,
    publishStatusField,
  ],
}
