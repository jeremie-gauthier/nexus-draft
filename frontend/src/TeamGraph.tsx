import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import type { Candidate, Hero, Link, Mode } from './model'
import { signed } from './format'
import { portrait, roleIcon } from './heroAssets'
import RoleFrame from './RoleFrame'
import './TeamGraph.css'

/** A hero shown in a slot before being picked: from a bubble or from the picker. */
export type Preview = { slot: number; candidate: Candidate }

type Props = {
  slots: (Hero | null)[]
  mode: Mode
  score: number | null
  links: Link[]
  /** Suggested replacements per slot (bubbles). */
  suggestions: Candidate[][]
  preview: Preview | null
  heroBySlug: Record<string, Hero>
  onPreview: (p: Preview | null) => void
  onApply: (slot: number, slug: string) => void
  onOpen: (slot: number) => void
  onRemove: (slot: number) => void
}

type Point = [number, number]

// Heroes on a pentagon around the score; suggestion bubbles fan out away from the centre.
const W = 1000,
  H = 730,
  CX = 500,
  CY = 372,
  RING = 190,
  R = 52,
  BR = 32,
  ORBIT = 124,
  FAN = 0.72
const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / 5
const pos = (i: number): Point => [CX + RING * Math.cos(angle(i)), CY + RING * Math.sin(angle(i))]
const bubblePos = (i: number, k: number): Point => {
  const [x, y] = pos(i)
  const a = angle(i) + (k - 1) * FAN
  return [x + ORBIT * Math.cos(a), y + ORBIT * Math.sin(a)]
}

/** Ends of the line between two circles, stopping at their edges. */
function ends([x1, y1]: Point, r1: number, [x2, y2]: Point, r2: number): [Point, Point] {
  const d = Math.hypot(x2 - x1, y2 - y1),
    ux = (x2 - x1) / d,
    uy = (y2 - y1) / d
  return [
    [x1 + ux * r1, y1 + uy * r1],
    [x2 - ux * r2, y2 - uy * r2],
  ]
}

/** Line between two circles, stopping at their edges. */
function Segment({
  from,
  r1,
  to,
  r2,
  className,
}: {
  from: Point
  r1: number
  to: Point
  r2: number
  className: string
}) {
  const [[x1, y1], [x2, y2]] = ends(from, r1, to, r2)
  return <line className={className} x1={x1} y1={y1} x2={x2} y2={y2} />
}

/** Visible length of a bond between two hero discs. */
const length = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]) - 2 * R

// Nexus effects: CSS animations that play once when their element mounts (see TeamGraph.css).
const vars = (v: Record<string, string | number>) => v as CSSProperties
const MOTES = 14,
  STREAM = 9

/** A stream of star motes flowing along a new synergy, from a to b, lighting up b on arrival. */
function Stream({ from, to }: { from: Point; to: Point }) {
  const [[x1, y1], [x2, y2]] = ends(from, R, to, R)
  const d = Math.hypot(x2 - x1, y2 - y1)
  return (
    <g className="stream" aria-hidden="true">
      {Array.from({ length: STREAM }, (_, k) => {
        // Motes spread slightly across the line, on alternating sides.
        const off = (((k * 5) % 9) - 4) * 1.2
        const mx = (x1 + x2) / 2 + (-(y2 - y1) / d) * off,
          my = (y1 + y2) / 2 + ((x2 - x1) / d) * off
        return (
          <circle
            key={k}
            className={k % 3 ? '' : 'lilac'}
            r={1.5 + (k % 3) * 0.7}
            style={vars({
              '--x1': `${x1}px`,
              '--y1': `${y1}px`,
              '--mx': `${mx}px`,
              '--my': `${my}px`,
              '--x2': `${x2}px`,
              '--y2': `${y2}px`,
              '--d': `${k * 20}ms`,
            })}
          />
        )
      })}
      <circle className="landing" cx={to[0]} cy={to[1]} r={R * 1.5} />
    </g>
  )
}

const SWIRLS = [0, 60, 120],
  ORBITERS = 6

/** An empty slot: a dormant Nexus vortex waiting for a hero. */
function Vortex({ at: [x, y] }: { at: Point }) {
  return (
    <>
      <circle className="disc" cx={x} cy={y} r={R} />
      <g className="swirl">
        {SWIRLS.map((deg) => (
          <ellipse key={deg} cx={x} cy={y} rx={R * 0.85} ry={R * 0.32} style={{ transform: `rotate(${deg}deg)` }} />
        ))}
      </g>
      {/* Opposite motes share a radius, so the group's centre is the slot's and it spins in place. */}
      <g className="orbiters">
        {Array.from({ length: ORBITERS }, (_, k) => {
          const a = (k / ORBITERS) * 2 * Math.PI,
            r = R * (0.55 + (k % 3) * 0.15)
          return <circle key={k} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={1.2 + (k % 2)} />
        })}
      </g>
      <path className="plus" d={`M${x - 9} ${y}h18M${x} ${y - 9}v18`} />
      <rect className="name-pill" x={x - 38} y={y + R - 14} width={76} height={26} rx={13} />
      <text className="name" x={x} y={y + R + 5}>
        Choisir
      </text>
    </>
  )
}

/** A hero arriving in a slot: motes spiral in and a nebula opens; the portrait then shines out of it (.arrive). */
function Summon({ at: [x, y] }: { at: Point }) {
  return (
    <g className="summon" aria-hidden="true" style={vars({ '--cx': `${x}px`, '--cy': `${y}px` })}>
      <circle className="nebula" cx={x} cy={y} r={R * 1.9} />
      {Array.from({ length: MOTES }, (_, k) => {
        const a = (k / MOTES) * 2 * Math.PI,
          r = R * (2.2 + ((k * 7) % 5) / 6)
        return (
          <g key={k} className="orbit" style={vars({ '--d': `${k * 8}ms` })}>
            <circle
              className={k % 3 ? 'mote' : 'mote lilac'}
              cx={x + Math.cos(a) * r}
              cy={y + Math.sin(a) * r}
              r={1.5 + (k % 4) * 0.6}
            />
          </g>
        )
      })}
    </g>
  )
}

type PressableProps = {
  label: string
  className: string
  onPress: () => void
  onHover?: (on: boolean) => void
  children: ReactNode
}
function Pressable({ label, className, onPress, onHover, children }: PressableProps) {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onPress()
    }
  }
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      className={className}
      onClick={onPress}
      onKeyDown={onKeyDown}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      onFocus={() => onHover?.(true)}
      onBlur={() => onHover?.(false)}
    >
      {children}
    </g>
  )
}

const RoundImage = ({ href, at: [x, y], r }: { href: string; at: Point; r: number }) => (
  <image href={href} x={x - r} y={y - r} width={2 * r} height={2 * r} clipPath="url(#round)" />
)

/** A picked (or previewed) hero: portrait, role icon, tier gem, name pill. */
function HeroDisc({
  at,
  slug,
  name,
  tier,
  role,
}: {
  at: Point
  slug: string
  name: string
  tier?: string
  role?: string
}) {
  const [x, y] = at
  const pill = Math.max(72, name.length * 9 + 26)
  return (
    <>
      <circle className="disc" cx={x} cy={y} r={R} />
      <RoundImage href={portrait(slug)} at={at} r={R} />
      <RoleFrame role={role} at={at} r={R} />
      <rect className="name-pill" x={x - pill / 2} y={y + R - 14} width={pill} height={26} rx={13} />
      <text className="name" x={x} y={y + R + 5}>
        {name}
      </text>
      {role && (
        <image href={roleIcon(role)} x={x - R - 10} y={y - R - 10} width={40} height={40}>
          <title>{role}</title>
        </image>
      )}
      {tier && (
        <>
          <rect
            className={`gem t-${tier}`}
            x={x + 30}
            y={y - 56}
            width={24}
            height={24}
            rx={3}
            transform={`rotate(45 ${x + 42} ${y - 44})`}
          />
          <text className="gem-text" x={x + 42} y={y - 39}>
            {tier}
          </text>
        </>
      )}
    </>
  )
}

export default function TeamGraph({
  slots,
  mode,
  score,
  links,
  suggestions,
  preview,
  heroBySlug,
  onPreview,
  onApply,
  onOpen,
  onRemove,
}: Props) {
  const slotOf = (slug: string) => slots.findIndex((h) => h?.slug === slug)
  const rank = (slug: string) => heroBySlug[slug]?.ranks[mode]
  const leaving = preview && slots[preview.slot]?.slug

  return (
    <svg
      className="team-graph"
      viewBox={`0 0 ${W} ${H}`}
      aria-label={`Équipe, synergies et suggestions${score === null ? '' : `, score de l'équipe : ${score}`}`}
    >
      <defs>
        <clipPath id="round" clipPathUnits="objectBoundingBox">
          <circle cx=".5" cy=".5" r=".5" />
        </clipPath>
        <radialGradient id="void">
          <stop offset="0" stopColor="#1e2470" />
          <stop offset="1" stopColor="#0b0d29" />
        </radialGradient>
        <radialGradient id="nebula">
          <stop offset="0" stopColor="#d9ccff" stopOpacity=".9" />
          <stop offset=".35" stopColor="var(--nexus)" stopOpacity=".55" />
          <stop offset=".7" stopColor="var(--arcane)" stopOpacity=".25" />
          <stop offset="1" stopColor="var(--arcane)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {score !== null && (
        <g aria-hidden="true">
          <text className="score-label" x={CX} y={CY - 96}>
            score d'équipe
          </text>
          <text className="score" x={CX} y={CY + 78}>
            {score}
          </text>
        </g>
      )}

      {links.map((l) => (
        // --len: the bond's length, so it can be drawn from end to end.
        <g key={l.a + l.b} style={vars({ '--len': length(pos(slotOf(l.a)), pos(slotOf(l.b))) })}>
          <Segment
            from={pos(slotOf(l.a))}
            r1={R}
            to={pos(slotOf(l.b))}
            r2={R}
            className={`edge${l.mutual ? ' mutual' : ''}${leaving === l.a || leaving === l.b ? ' cut' : ''}`}
          />
          <Stream from={pos(slotOf(l.a))} to={pos(slotOf(l.b))} />
        </g>
      ))}
      {preview?.candidate.partners.map((p) => (
        <Segment key={p} from={pos(preview.slot)} r1={R} to={pos(slotOf(p))} r2={R} className="preview-edge" />
      ))}

      {slots.map((hero, i) => {
        const at = pos(i)
        const ghost = preview?.slot === i ? preview.candidate : null
        return (
          // The slot position is its identity: index keys are correct here.
          // oxlint-disable-next-line react/no-array-index-key
          <g key={i} className="slot">
            {suggestions[i].map((c, k) => {
              const bp = bubblePos(i, k)
              const role = rank(c.slug)?.roles[0]
              const action = hero ? `Remplacer ${hero.name} par ${c.name}` : `Ajouter ${c.name}`
              return (
                <g key={c.slug}>
                  <Segment from={at} r1={R} to={bp} r2={BR} className="tether" />
                  <Pressable
                    label={`${action}, gain ${signed(c.gain)}`}
                    className={`bubble${ghost?.slug === c.slug ? ' active' : ''}`}
                    onPress={() => onApply(i, c.slug)}
                    onHover={(on) => onPreview(on ? { slot: i, candidate: c } : null)}
                  >
                    <RoundImage href={portrait(c.slug)} at={bp} r={BR} />
                    <circle className="ring" cx={bp[0]} cy={bp[1]} r={BR} />
                    {role && (
                      <image href={roleIcon(role)} x={bp[0] - BR - 8} y={bp[1] - BR - 8} width={28} height={28} />
                    )}
                    <rect className="pill" x={bp[0] - 16} y={bp[1] + BR - 10} width={32} height={18} rx={9} />
                    <text className="bgain" x={bp[0]} y={bp[1] + BR + 4}>
                      {signed(c.gain)}
                    </text>
                  </Pressable>
                </g>
              )
            })}

            <Pressable
              label={hero ? `Changer ${hero.name}` : 'Choisir un héros pour cette place'}
              className={`hero${hero ? '' : ' empty'}${ghost ? ' ghost' : ''}`}
              onPress={() => onOpen(i)}
            >
              {/* Keyed and only hidden under a preview, so the arrival plays once per hero, not after each hover. */}
              {hero && (
                <g key={hero.slug} className={`arrive${ghost ? ' hidden' : ''}`}>
                  <HeroDisc
                    at={at}
                    slug={hero.slug}
                    name={hero.name}
                    tier={rank(hero.slug)?.tier}
                    role={rank(hero.slug)?.roles[0]}
                  />
                </g>
              )}
              {ghost ? (
                <HeroDisc
                  at={at}
                  slug={ghost.slug}
                  name={ghost.name}
                  tier={ghost.tier ?? undefined}
                  role={rank(ghost.slug)?.roles[0]}
                />
              ) : hero ? null : (
                <Vortex at={at} />
              )}
            </Pressable>

            {hero && <Summon key={hero.slug} at={at} />}

            {/* Quick remove, shown while the slot is hovered or focused; a sibling, not nested in the slot button. */}
            {hero && !ghost && (
              <Pressable label={`Retirer ${hero.name}`} className="remove" onPress={() => onRemove(i)}>
                {/* Same diamond as the tier gem, mirrored at the bottom-right. */}
                <rect
                  x={at[0] + 32}
                  y={at[1] + 6}
                  width={22}
                  height={22}
                  rx={3}
                  transform={`rotate(45 ${at[0] + 43} ${at[1] + 17})`}
                />
                <path d={`M${at[0] + 39} ${at[1] + 13}l8 8m0 -8l-8 8`} />
              </Pressable>
            )}
          </g>
        )
      })}
    </svg>
  )
}
