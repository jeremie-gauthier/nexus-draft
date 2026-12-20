import { cssVars } from '../../utils/cssVars'
import './Summon.css'

type Point = [number, number]

const MOTES = 14

/**
 * A hero arriving in a slot: motes spiral in and a nebula opens; the portrait, given the .arrive class,
 * then shines out of it. Plays once on mount: key it by hero. SVG; needs NexusDefs on the page.
 */
export default function Summon({ at: [x, y], r }: { at: Point; r: number }) {
  return (
    <g className="summon" aria-hidden="true" style={cssVars({ '--cx': `${x}px`, '--cy': `${y}px` })}>
      <circle className="nebula" cx={x} cy={y} r={r * 1.9} />
      {Array.from({ length: MOTES }, (_, k) => {
        const a = (k / MOTES) * 2 * Math.PI,
          d = r * (2.2 + ((k * 7) % 5) / 6)
        return (
          <g key={k} className="orbit" style={cssVars({ '--d': `${k * 8}ms` })}>
            <circle
              className={k % 3 ? 'mote' : 'mote lilac'}
              cx={x + Math.cos(a) * d}
              cy={y + Math.sin(a) * d}
              r={1.5 + (k % 4) * 0.6}
            />
          </g>
        )
      })}
    </g>
  )
}
