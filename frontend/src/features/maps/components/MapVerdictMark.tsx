import { useId } from 'react'
import { cssVars } from '@/shared/utils/cssVars'
import type { MapVerdict } from '../utils/verdict'
import './MapVerdictMark.css'

type Point = [number, number]

/** Gradients of the SVG mark. Render once inside each <svg> that draws a MapVerdictMark. */
export function MapVerdictDefs() {
  return (
    <defs>
      {(['strong', 'weak'] as const).map((v) => (
        <linearGradient key={v} id={`verdict-flow-${v}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={`stop-${v}`} stopOpacity="0" />
          <stop offset=".5" className={`stop-${v}`} stopOpacity=".7" />
          <stop offset="1" className={`stop-${v}`} stopOpacity="0" />
        </linearGradient>
      ))}
    </defs>
  )
}

/** In an SVG, over a round portrait: a band of light crossing it upward (strong) or downward (weak). */
export function MapVerdictMark({ verdict, at: [x, y], r }: { verdict: MapVerdict; at: Point; r: number }) {
  const clip = useId()
  return (
    <g className="map-verdict-mark" aria-hidden="true">
      <clipPath id={clip}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect
          className={`flow ${verdict}`}
          x={x - r}
          y={y - r * 0.6}
          width={2 * r}
          height={r * 1.2}
          fill={`url(#verdict-flow-${verdict})`}
          style={cssVars({ '--d': r * 1.7 })}
        />
      </g>
    </g>
  )
}

/** In HTML, laid over a round portrait <img> (the parent positions it): the same band of light. */
export function MapVerdictOverlay({ verdict, className = '' }: { verdict: MapVerdict; className?: string }) {
  return <span className={`map-verdict-overlay flow ${verdict} ${className}`} aria-hidden="true" />
}
