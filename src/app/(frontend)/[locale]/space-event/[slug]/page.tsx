import type { Metadata } from 'next'

import { PackageDetail, packageMetadata, type PackageParams } from '@/components/packages/PackageDetail'

export async function generateMetadata({ params }: PackageParams): Promise<Metadata> {
  return packageMetadata('space-event', params)
}

/** SpaceEvent package detail page (/space-event/<slug>). */
export default function SpaceEventPackagePage({ params }: PackageParams) {
  return <PackageDetail product="space-event" params={params} />
}
