/**
 * Card grids of CMS records that never leave empty slots, whatever number of records is published:
 * - rows are balanced: as few rows as the maximum columns allow, cards spread evenly over them
 *   (6 cards with up to 4 columns → 3 + 3, not 4 + 2);
 * - when the count still does not divide evenly, the cards of the last row widen to fill it
 *   (5 cards → 3 + 2 wider ones).
 * The grid has 12 tracks; each card spans 12 / cards-in-its-row. Cards that end up wider switch to
 * a landscape photo through container queries (`@container` on each grid item).
 * Class names are spelled out in full so Tailwind generates them.
 */
const SPAN = {
  base: { 3: 'col-span-3', 4: 'col-span-4', 6: 'col-span-6', 12: 'col-span-12' },
  sm: { 3: 'sm:col-span-3', 4: 'sm:col-span-4', 6: 'sm:col-span-6', 12: 'sm:col-span-12' },
  lg: { 3: 'lg:col-span-3', 4: 'lg:col-span-4', 6: 'lg:col-span-6', 12: 'lg:col-span-12' },
} as const

export type GridColumns = { base?: 1 | 2; sm?: 1 | 2 | 3; lg: 1 | 2 | 3 | 4 }

/** Cards in the row of card `index`, for `count` cards and at most `max` per row. */
function rowSize(index: number, count: number, max: number) {
  const rows = Math.ceil(count / max)
  const perRow = Math.ceil(count / rows)
  const lastRow = count - perRow * (rows - 1)
  return index >= perRow * (rows - 1) ? lastRow : perRow
}

const span = (bp: keyof typeof SPAN, index: number, count: number, max: number) =>
  index < count ? SPAN[bp][(12 / rowSize(index, count, max)) as 3 | 4 | 6 | 12] : ''

/**
 * `count`: cards shown; `phoneCount`: cards shown on phones when some are hidden there.
 * Returns the list classes and the classes for card `index`.
 */
export function fillGrid(count: number, { base = 1, sm, lg }: GridColumns, phoneCount = count) {
  return {
    grid: 'grid grid-cols-12',
    item: (index: number) =>
      [
        span('base', index, phoneCount, base),
        span('sm', index, count, sm ?? base),
        span('lg', index, count, lg),
      ]
        .filter(Boolean)
        .join(' '),
  }
}
