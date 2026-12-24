import type { ReactNode } from 'react'
import { cssVars } from '@/shared/utils/cssVars'
import type { Role } from '../types/model'
import { roleKey } from '../utils/assets'
import './RoleFrame.css'

type Point = [number, number]

const TAU = 2 * Math.PI
const angles = (n: number, offset = 0) => Array.from({ length: n }, (_, k) => offset + (k / n) * TAU)
const polar = ([x, y]: Point, a: number, r: number): Point => [x + Math.cos(a) * r, y + Math.sin(a) * r]
const points = (ps: Point[]) => ps.map((p) => p.join(',')).join(' ')

/** A spinning group; the invisible circle centres its box on the hero, so it turns in place. */
function Spin({ at: [x, y], r, seconds, children }: { at: Point; r: number; seconds: number; children: ReactNode }) {
  return (
    <g className="spin" style={cssVars({ '--period': `${seconds}s` })}>
      <circle className="box" cx={x} cy={y} r={r} />
      {children}
    </g>
  )
}

/** Ornaments around the ring: their shape and pace say what the role does. */
function Ornaments({ role, at, r }: { role: string; at: Point; r: number }) {
  const [x, y] = at
  const orbit = r + 9
  const path = <circle className="orbit-path" cx={x} cy={y} r={orbit} />
  switch (role) {
    // Rampart: battlements turning slowly.
    case 'tank': {
      const c = TAU * (r + 8)
      return (
        <Spin at={at} r={r + 8} seconds={40}>
          <circle className="wall" cx={x} cy={y} r={r + 8} strokeDasharray={`${c / 16} ${c / 16}`} />
        </Spin>
      )
    }
    // Teeth: a jagged ring, two shards in orbit.
    case 'bruiser':
      return (
        <>
          {angles(12).map((a) => (
            <polygon
              key={a}
              className="solid"
              points={points([polar(at, a - 0.11, r + 1), polar(at, a, r + 9), polar(at, a + 0.11, r + 1)])}
            />
          ))}
          <Spin at={at} r={r + 21} seconds={12}>
            {[-1, 1].map((s) => (
              <polygon
                key={s}
                className="mote"
                points={points([
                  [x - 4, y + s * (r + 13)],
                  [x + 4, y + s * (r + 13)],
                  [x, y + s * (r + 21)],
                ])}
              />
            ))}
          </Spin>
        </>
      )
    // Breath: a halo breathing out, three small crosses in orbit.
    case 'healer':
      return (
        <>
          <circle className="breath" cx={x} cy={y} r={r + 2} />
          {path}
          <Spin at={at} r={orbit} seconds={18}>
            {angles(3, -Math.PI / 2).map((a) => {
              const [px, py] = polar(at, a, orbit)
              return <path key={a} className="cross" d={`M${px - 4} ${py}h8M${px} ${py - 4}v8`} />
            })}
          </Spin>
        </>
      )
    // Glyphs: three crystals in orbit, like blessings.
    case 'support':
      return (
        <>
          {path}
          <Spin at={at} r={orbit} seconds={16}>
            {angles(3, -Math.PI / 2).map((a) => {
              const [px, py] = polar(at, a, orbit)
              return (
                <polygon
                  key={a}
                  className="mote"
                  points={points([
                    [px, py - 5.5],
                    [px + 3.6, py],
                    [px, py + 5.5],
                    [px - 3.6, py],
                  ])}
                />
              )
            })}
          </Spin>
        </>
      )
    // Sight: four aiming marks, a fast projectile in orbit.
    case 'ranged-assassin': {
      const c = TAU * (r + 8)
      return (
        <>
          {angles(4, -Math.PI / 2).map((a) => {
            const [x1, y1] = polar(at, a, r + 4),
              [x2, y2] = polar(at, a, r + 13)
            return <path key={a} className="tick" d={`M${x1} ${y1}L${x2} ${y2}`} />
          })}
          <circle className="orbit-path" cx={x} cy={y} r={r + 8} />
          <Spin at={at} r={r + 8} seconds={4.5}>
            <circle className="trail" cx={x} cy={y} r={r + 8} strokeDasharray={`${c * 0.07} ${c}`} />
            <circle className="mote" cx={x + r + 8} cy={y} r={2.6} transform={`rotate(25 ${x} ${y})`} />
          </Spin>
        </>
      )
    }
    // Blades: two sharp crescents spinning fast.
    case 'melee-assassin': {
      const o = r + 8
      const blade = (turn: number) => {
        const [ax, ay] = polar(at, turn - 0.6, o),
          [bx, by] = polar(at, turn + 0.6, o)
        return `M${ax} ${ay}A${o} ${o} 0 0 1 ${bx} ${by}A${o + 10} ${o + 10} 0 0 0 ${ax} ${ay}Z`
      }
      return (
        <Spin at={at} r={o + 12} seconds={6}>
          <path className="solid" d={blade(0)} />
          <path className="solid" d={blade(Math.PI)} />
        </Spin>
      )
    }
    default:
      return null
  }
}

/** Ring around a picked hero, coloured and ornamented by its role. */
export default function RoleFrame({ role, at, r }: { role?: Role; at: Point; r: number }) {
  const key = role ? roleKey(role) : ''
  return (
    <g className={`role-frame ${key}`}>
      <circle className="frame" cx={at[0]} cy={at[1]} r={r} />
      <g className="ornaments">
        <Ornaments role={key} at={at} r={r} />
      </g>
    </g>
  )
}
