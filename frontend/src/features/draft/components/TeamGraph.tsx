import { type KeyboardEvent, type ReactNode } from 'react'
import { waveclearLabel, type Hero, type Mode } from '@/features/heroes'
import { mapVerdict, verdictLabel } from '@/features/maps'
import {
  CinematicBand,
  hasImmersiveText,
  hasVoiceAudio,
  isSpeaking,
  useHeroSpeaker,
  VoiceIcon,
} from '@/features/hero-voice'
import { NexusDefs, Summon, Vortex } from '@/shared/components/nexus'
import { cssVars } from '@/shared/utils/cssVars'
import { signed } from '@/shared/utils/format'
import type { Candidate, Link, Preview } from '../types/model'
import { matchupLabel } from '../utils/matchupLabel'
import { pickBonuses } from '../utils/bonuses'
import { HeroPortrait } from './HeroPortrait'
import './TeamGraph.css'

type Props = {
  slots: (Hero | null)[]
  /** Heroes placed ahead of their ranked turn: shown as drafts of a pick. */
  intents: string[]
  mode: Mode
  /** Chosen map (ranked only): labels say which heroes are strong or weak on it. */
  map: string | null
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

// Bonds form with a stream of motes; a CSS animation that plays once on mount (see TeamGraph.css).
const STREAM = 9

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
            style={cssVars({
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

type PressableProps = {
  label: string
  description?: string
  pressed?: boolean
  className: string
  onPress: () => void
  onHover?: (on: boolean) => void
  onKeyDown?: (e: KeyboardEvent<SVGGElement>) => void
  children: ReactNode
}
function Pressable({ label, description, pressed, className, onPress, onHover, onKeyDown, children }: PressableProps) {
  const handleKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented) return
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
      aria-description={description}
      aria-pressed={pressed}
      className={className}
      onClick={onPress}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      onFocus={() => onHover?.(true)}
      onBlur={() => onHover?.(false)}
    >
      {children}
    </g>
  )
}

/** A picked (or previewed) hero: its portrait over a name pill. */
function HeroDisc({ at, hero, mode, intent }: { at: Point; hero: Hero; mode: Mode; intent?: boolean }) {
  const [x, y] = at
  const pill = Math.max(72, hero.name.length * 9 + 26)
  return (
    <>
      <HeroPortrait hero={hero} mode={mode} tone={intent ? 'intent' : undefined} at={at} r={R} />
      <rect className="name-pill" x={x - pill / 2} y={y + R - 14} width={pill} height={26} rx={13} />
      <text className="name" x={x} y={y + R + 5}>
        {hero.name}
      </text>
    </>
  )
}

export default function TeamGraph({
  slots,
  intents,
  mode,
  map,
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
  const verdictOf = (slug: string) => mapVerdict(heroBySlug[slug], map)
  const leaving = preview && slots[preview.slot]?.slug
  const { hero: speaking, line, playing: voiced, audio, toggle, dismiss } = useHeroSpeaker(slots)

  return (
    <>
      <svg
        className="team-graph"
        viewBox={`0 0 ${W} ${H}`}
        aria-label={`Équipe, synergies et suggestions${score === null ? '' : `, score de l'équipe : ${score}`}`}
      >
        <NexusDefs />

        {score !== null && (
          <g aria-hidden="true">
            <text className="score" x={CX} y={CY + 78}>
              {score}
            </text>
          </g>
        )}

        {links.map((l) => (
          // --len: the bond's length, so it can be drawn from end to end.
          <g key={l.a + l.b} style={cssVars({ '--len': length(pos(slotOf(l.a)), pos(slotOf(l.b))) })}>
            <Segment
              from={pos(slotOf(l.a))}
              r1={R}
              to={pos(slotOf(l.b))}
              r2={R}
              className={`edge${l.mutual ? ' mutual' : ''}${leaving === l.a || leaving === l.b ? ' cut' : ''}${intents.includes(l.a) || intents.includes(l.b) ? ' tentative' : ''}`}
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
          const intent = !!hero && intents.includes(hero.slug)
          const talking = !ghost && isSpeaking(voiced, speaking, hero)
          const listening = !ghost && !!hero && speaking?.slug === hero.slug
          return (
            // The slot position is its identity: index keys are correct here.
            // oxlint-disable-next-line react/no-array-index-key
            <g key={i} className="slot">
              {suggestions[i].map((c, k) => {
                const bp = bubblePos(i, k)
                const verdict = verdictOf(c.slug)
                const action = hero ? `Remplacer ${hero.name} par ${c.name}` : `Ajouter ${c.name}`
                return (
                  <g key={c.slug}>
                    <Segment from={at} r1={R} to={bp} r2={BR} className="tether" />
                    <Pressable
                      label={`${action}, gain ${signed(c.gain)}${verdictLabel(verdict)}${waveclearLabel(heroBySlug[c.slug])}${matchupLabel(c)}`}
                      className={`bubble${ghost?.slug === c.slug ? ' active' : ''}`}
                      onPress={() => {
                        dismiss()
                        onApply(i, c.slug)
                      }}
                      onHover={(on) => onPreview(on ? { slot: i, candidate: c } : null)}
                    >
                      <HeroPortrait
                        hero={heroBySlug[c.slug]}
                        mode={mode}
                        score={{ points: c.gain, bonuses: pickBonuses(c) }}
                        at={bp}
                        r={BR}
                      />
                    </Pressable>
                  </g>
                )
              })}

              <Pressable
                label={
                  hero
                    ? `Changer ${hero.name}${intent ? ', intention à confirmer' : ''}${verdictLabel(verdictOf(hero.slug))}${waveclearLabel(hero)}`
                    : 'Choisir un héros pour cette place'
                }
                description={
                  hero && hasImmersiveText(hero)
                    ? `Appuyer sur E pour ${hasVoiceAudio(hero) ? 'écouter' : 'lire'}`
                    : undefined
                }
                className={`hero${hero ? '' : ' empty'}${intent && !ghost ? ' intent' : ''}${ghost ? ' ghost' : ''}${talking ? ' speaking' : ''}`}
                onPress={() => onOpen(i)}
                onKeyDown={(e) => {
                  if (e.key.toLowerCase() === 'e' && hero && hasImmersiveText(hero)) {
                    e.preventDefault()
                    toggle(i)
                  }
                }}
              >
                {/* Keyed and only hidden under a preview, so the arrival plays once per hero, not after each hover. */}
                {hero && (
                  <g key={hero.slug} className={`arrive${ghost ? ' hidden' : ''}`}>
                    <HeroDisc at={at} hero={hero} mode={mode} intent={intent && !ghost} />
                    {intent && (
                      <text className="intent-label" x={at[0]} y={at[1] - R - 16}>
                        Intention
                      </text>
                    )}
                  </g>
                )}
                {ghost ? (
                  <HeroDisc at={at} hero={heroBySlug[ghost.slug]} mode={mode} />
                ) : hero ? null : (
                  <>
                    <Vortex at={at} r={R} />
                    <rect className="name-pill" x={at[0] - 38} y={at[1] + R - 14} width={76} height={26} rx={13} />
                    <text className="name" x={at[0]} y={at[1] + R + 5}>
                      Choisir
                    </text>
                  </>
                )}
              </Pressable>

              {/* An intent is only summoned once confirmed. */}
              {hero && !intent && <Summon key={hero.slug} at={at} r={R} />}

              {hero && hasImmersiveText(hero) && !ghost && (
                <Pressable
                  label={
                    listening ? `Arrêter ${hero.name}` : `${hasVoiceAudio(hero) ? 'Écouter' : 'Lire'} ${hero.name}`
                  }
                  pressed={listening}
                  className={`voice${listening ? ' playing' : ''}`}
                  onPress={() => toggle(i)}
                >
                  <rect
                    x={at[0] - 60}
                    y={at[1] + 7}
                    width={26}
                    height={26}
                    rx={3}
                    transform={`rotate(45 ${at[0] - 47} ${at[1] + 20})`}
                  />
                  <VoiceIcon className="voice-icon" x={at[0] - 57} y={at[1] + 10} size={20} />
                </Pressable>
              )}

              {/* Voice and remove are siblings of the portrait, shown while it is hovered or focused. */}
              {hero && !ghost && (
                <Pressable
                  label={`Retirer ${hero.name}`}
                  className="remove"
                  onPress={() => {
                    dismiss()
                    onRemove(i)
                  }}
                >
                  {/* Same diamond as the tier gem, mirrored at the bottom-right. */}
                  <rect
                    x={at[0] + 34}
                    y={at[1] + 7}
                    width={26}
                    height={26}
                    rx={3}
                    transform={`rotate(45 ${at[0] + 47} ${at[1] + 20})`}
                  />
                  <path d={`M${at[0] + 43} ${at[1] + 16}l8 8m0 -8l-8 8`} />
                </Pressable>
              )}
            </g>
          )
        })}
      </svg>
      {line && speaking && (
        <CinematicBand
          key={speaking.slug}
          hero={speaking}
          role={rank(speaking.slug)?.roles[0]}
          text={line}
          audio={audio}
          playing={voiced}
          onClose={() => dismiss(true)}
        />
      )}
    </>
  )
}
