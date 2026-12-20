import './Vortex.css'

type Point = [number, number]

const SWIRLS = [0, 60, 120],
  ORBITERS = 6

/** An empty slot: a dormant Nexus vortex waiting for a hero. SVG; needs NexusDefs on the page. */
export default function Vortex({ at: [x, y], r }: { at: Point; r: number }) {
  return (
    <g className="vortex">
      <circle className="void" cx={x} cy={y} r={r} />
      <g className="swirl">
        {SWIRLS.map((deg) => (
          <ellipse key={deg} cx={x} cy={y} rx={r * 0.85} ry={r * 0.32} style={{ transform: `rotate(${deg}deg)` }} />
        ))}
      </g>
      {/* Opposite motes share a radius, so the group's centre is the slot's and it spins in place. */}
      <g className="orbiters">
        {Array.from({ length: ORBITERS }, (_, k) => {
          const a = (k / ORBITERS) * 2 * Math.PI,
            d = r * (0.55 + (k % 3) * 0.15)
          return <circle key={k} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d} r={1.2 + (k % 2)} />
        })}
      </g>
      <path className="plus" d={`M${x - 9} ${y}h18M${x} ${y - 9}v18`} />
    </g>
  )
}
