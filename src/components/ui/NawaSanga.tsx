/**
 * Dewata Nawa Sanga ornament: the eight directions around the centre (nine in all), as a quiet
 * compass rose (About story, experience cards). Decorative only.
 */
export function NawaSanga({ className }: { className?: string }) {
  const points = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4 - Math.PI / 2
    return { x: 50 + Math.cos(a) * 38, y: 50 + Math.sin(a) * 38, major: i % 2 === 0 }
  })
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" className={className}>
      <circle cx="50" cy="50" r="38" stroke="currentColor" strokeOpacity=".35" strokeWidth=".6" />
      <circle cx="50" cy="50" r="46" stroke="currentColor" strokeOpacity=".2" strokeWidth=".4" strokeDasharray="1 2.2" />
      {points.map(({ x, y, major }) => (
        <g key={`${x}-${y}`}>
          <line x1="50" y1="50" x2={x} y2={y} stroke="currentColor" strokeOpacity=".3" strokeWidth=".5" />
          <circle cx={x} cy={y} r={major ? 3.2 : 2.2} fill="currentColor" fillOpacity={major ? 0.9 : 0.6} />
        </g>
      ))}
      <path d="M50 38 L54 50 L50 62 L46 50 Z M38 50 L50 46 L62 50 L50 54 Z" fill="currentColor" fillOpacity=".25" />
      <circle cx="50" cy="50" r="4.5" fill="currentColor" />
    </svg>
  )
}
