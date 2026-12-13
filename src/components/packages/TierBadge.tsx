import { Crown } from 'lucide-react'

import { cn } from '@/lib/cn'

/** Bronze / Silver / Gold chip with a metal sheen (styles: .tier-badge in globals.css). */
export function TierBadge({ tier, label, className }: { tier: 'bronze' | 'silver' | 'gold'; label: string; className?: string }) {
  return (
    <span className={cn('tier-badge', `tier-${tier}`, className)}>
      <Crown className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  )
}
