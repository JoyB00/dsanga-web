import { Pill } from '@payloadcms/ui'
import type { CollectionSlug, Payload } from 'payload'
import { cache } from 'react'

const STATUS = {
  published: { label: 'Published', style: 'success' },
  changed: { label: 'Published · unpublished edits', style: 'warning' },
  unpublished: { label: 'Unpublished', style: 'light-gray' },
  draft: { label: 'Draft', style: 'light-gray' },
} as const

/**
 * Live state of every record in a collection, read once per list render: the list itself shows
 * each record's latest version (possibly a draft), which does not say whether it is on the site.
 */
const liveStatuses = cache(async (payload: Payload, collection: CollectionSlug) => {
  const { docs } = await payload.find({
    collection,
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    select: { _status: true } as never,
  })
  return new Map((docs as Array<{ id: number | string; _status?: string }>).map((doc) => [doc.id, doc._status]))
})

/**
 * List-view column "Status": is the record live on the website?
 * - Published: live, nothing pending.
 * - Published · unpublished edits: live; newer edits are saved as a draft and not public yet.
 * - Unpublished: was published before, now taken off the site.
 * - Draft: never published.
 */
export async function PublishStatusCell({
  rowData,
  payload,
  collectionSlug,
}: {
  rowData?: { id?: number | string; _status?: string; _displayStatus?: string }
  payload?: Payload
  collectionSlug?: CollectionSlug
}) {
  if (!rowData?._status) return <span>–</span>
  const live =
    payload && collectionSlug && rowData.id != null
      ? (await liveStatuses(payload, collectionSlug)).get(rowData.id as never) === 'published'
      : rowData._status === 'published'
  // Latest version as listed; "changed" (Payload) = a draft with an older published version.
  const key: keyof typeof STATUS = live
    ? rowData._status === 'published'
      ? 'published'
      : 'changed'
    : rowData._displayStatus === 'changed'
      ? 'unpublished'
      : 'draft'
  const status = STATUS[key]
  return (
    <Pill pillStyle={status.style} size="small" rounded>
      {status.label}
    </Pill>
  )
}
