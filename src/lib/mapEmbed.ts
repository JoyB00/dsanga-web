/**
 * Google Maps embed address from what an editor pastes into Site settings › Map embed URL:
 * either the URL itself or the whole `<iframe src="…">` code from Google Maps › Share › Embed a map.
 * Only Google Maps embed URLs are accepted, so the field cannot frame any other site.
 * Returns null for anything else (the site then shows the map placeholder).
 */
export function mapEmbedSrc(value: string | null | undefined): string | null {
  const raw = value?.trim()
  if (!raw) return null
  const src = (raw.match(/\ssrc\s*=\s*["']([^"']+)["']/i)?.[1] ?? raw).replace(/&amp;/g, '&')
  try {
    const url = new URL(src)
    const google = url.protocol === 'https:' && /^(www\.)?google\.[a-z.]+$/.test(url.hostname)
    return google && url.pathname.startsWith('/maps/embed') ? url.toString() : null
  } catch {
    return null
  }
}
