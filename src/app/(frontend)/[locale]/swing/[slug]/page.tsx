import type { Metadata } from 'next'

import { PackageDetail, packageMetadata, type PackageParams } from '@/components/packages/PackageDetail'

export async function generateMetadata({ params }: PackageParams): Promise<Metadata> {
  return packageMetadata('swing', params)
}

/** Swing package detail page (/swing/<slug>). */
export default function SwingPackagePage({ params }: PackageParams) {
  return <PackageDetail product="swing" params={params} />
}
