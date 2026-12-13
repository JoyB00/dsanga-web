import type { Metadata } from 'next'

import { PackageDetail, packageMetadata, type PackageParams } from '@/components/packages/PackageDetail'

export async function generateMetadata({ params }: PackageParams): Promise<Metadata> {
  return packageMetadata('pool', params)
}

/** Pool package detail page (/pool/<slug>). */
export default function PoolPackagePage({ params }: PackageParams) {
  return <PackageDetail product="pool" params={params} />
}
