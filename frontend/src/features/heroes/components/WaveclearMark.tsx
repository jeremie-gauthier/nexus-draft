import './WaveclearMark.css'

type Point = [number, number]

/** Two waves, drawn in a 24×24 box. */
const WAVES = 'M2 9c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M2 16c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3'

/** The waves glyph alone, in the current colour. */
export function WaveclearIcon({ size = 18 }: { size?: number }) {
  return (
    <svg className="waveclear-icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={WAVES} />
    </svg>
  )
}

/** The round waveclear badge over an HTML portrait; its place is set by the view's CSS. */
export function WaveclearBadge() {
  return (
    <span className="waveclear-badge" aria-hidden="true">
      <WaveclearIcon size={14} />
    </span>
  )
}

/** The same badge inside an SVG, centred on `at`. */
export function WaveclearMark({ at: [x, y], r }: { at: Point; r: number }) {
  const s = (r * 1.4) / 24
  return (
    <g className="waveclear-mark" aria-hidden="true">
      <circle cx={x} cy={y} r={r} />
      <path d={WAVES} transform={`translate(${x - 12 * s} ${y - 12 * s}) scale(${s})`} />
    </g>
  )
}
