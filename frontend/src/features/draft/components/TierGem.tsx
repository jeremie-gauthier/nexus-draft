import './TierGem.css'

/** A hero's tier: a dark seal rimmed with the tier's light, like the role seals. */
export default function TierGem({ tier, at: [x, y], r }: { tier: string; at: [number, number]; r: number }) {
  const half = r * 0.84
  return (
    <g className={`tier-gem t-${tier}`}>
      <rect
        x={x - half}
        y={y - half}
        width={2 * half}
        height={2 * half}
        rx={r * 0.25}
        strokeWidth={r * 0.17}
        transform={`rotate(45 ${x} ${y})`}
      />
      <text x={x} y={y + r * 0.4} fontSize={r * 1.2}>
        {tier}
      </text>
    </g>
  )
}
