import { useEffect, useRef, useState } from 'react'
import type { Candidate, Hero, Link, Mode } from './model'
import { signed } from './format'
import { portrait, roleIcon } from './heroAssets'
import NexusDefs from './NexusDefs'
import RoleFrame from './RoleFrame'
import Summon from './Summon'
import Vortex from './Vortex'
import { useVoice } from './useVoice'
import { voiceLine } from './voice'
import './TeamList.css'

// How long a press on a hero lasts before they speak.
const LONG_PRESS = 450

// The graph's slot geometry, scaled down to the disc by each slot's SVG viewBox.
const R = 52

type Props = {
  slots: (Hero | null)[]
  mode: Mode
  links: Link[]
  /** Suggested replacements per slot. */
  suggestions: Candidate[][]
  heroBySlug: Record<string, Hero>
  onApply: (slot: number, slug: string) => void
  onOpen: (slot: number) => void
  onRemove: (slot: number) => void
}

/** Small-screen version of TeamGraph: one row per slot, synergies as partner portraits. */
export default function TeamList({ slots, mode, links, suggestions, heroBySlug, onApply, onOpen, onRemove }: Props) {
  // A long press makes the hero speak, until the next touch anywhere; that press must not also open the picker.
  const [speaker, setSpeaker] = useState<number | null>(null)
  const timer = useRef(0)
  const spoke = useRef(false)
  const voiced = useVoice(speaker === null ? null : slots[speaker])
  useEffect(() => {
    if (speaker === null) return
    const hush = () => setSpeaker(null)
    document.addEventListener('pointerdown', hush)
    return () => document.removeEventListener('pointerdown', hush)
  }, [speaker])
  const press = (i: number) => {
    spoke.current = false
    timer.current = window.setTimeout(() => {
      spoke.current = true
      setSpeaker(i)
    }, LONG_PRESS)
  }
  const release = () => clearTimeout(timer.current)
  const open = (i: number) => {
    if (spoke.current) spoke.current = false
    else onOpen(i)
  }

  const partnersOf = (slug: string) =>
    links
      .filter((l) => l.a === slug || l.b === slug)
      .map((l) => ({ hero: heroBySlug[l.a === slug ? l.b : l.a], mutual: l.mutual }))

  return (
    <section className="team-list" aria-label="Équipe">
      <svg className="defs" aria-hidden="true">
        <NexusDefs />
      </svg>
      <ol>
        {slots.map((hero, i) => {
          const rank = hero?.ranks[mode]
          const partners = hero ? partnersOf(hero.slug) : []
          const line = speaker === i && hero ? voiceLine(hero, slots) : undefined
          return (
            // The slot position is its identity: index keys are correct here.
            // oxlint-disable-next-line react/no-array-index-key
            <li key={i} className="slot">
              <button
                className={hero ? 'hero' : 'hero empty'}
                onClick={() => open(i)}
                onPointerDown={() => hero && press(i)}
                onPointerUp={release}
                onPointerLeave={release}
                onPointerCancel={release}
                onContextMenu={(e) => e.preventDefault()}
              >
                <span className="disc">
                  {/* Keyed by hero so the arrival plays when the hero changes. */}
                  {hero && <img key={hero.slug} className="portrait arrive" src={portrait(hero.slug)} alt="" />}
                  <svg className="art" viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} aria-hidden="true">
                    {hero ? (
                      <>
                        <RoleFrame role={rank?.roles[0]} at={[0, 0]} r={R} />
                        <Summon key={hero.slug} at={[0, 0]} r={R} />
                      </>
                    ) : (
                      <Vortex at={[0, 0]} r={R} />
                    )}
                  </svg>
                  {rank && <img className="role" src={roleIcon(rank.roles[0])} alt={rank.roles[0]} />}
                  {rank && (
                    <span className={`tier-seal t-${rank.tier}`}>
                      <span>{rank.tier}</span>
                    </span>
                  )}
                </span>
                <span>
                  <span className="name">{hero?.name ?? 'Choisir'}</span>
                  {partners.length > 0 && (
                    <span className="links">
                      <span className="sr-only">synergies :</span>
                      {partners.map((p) => (
                        <img
                          key={p.hero.slug}
                          className={p.mutual ? 'mutual' : undefined}
                          src={portrait(p.hero.slug)}
                          alt={p.hero.name}
                          title={p.hero.name}
                        />
                      ))}
                    </span>
                  )}
                </span>
              </button>

              {line && <p className={`speech below${voiced ? ' voiced' : ''}`}>{line}</p>}

              {hero && (
                <button className="remove" aria-label={`Retirer ${hero.name}`} onClick={() => onRemove(i)}>
                  <span aria-hidden="true">×</span>
                </button>
              )}

              {suggestions[i].length > 0 && (
                <div className="suggestions">
                  {suggestions[i].map((c) => {
                    const role = heroBySlug[c.slug]?.ranks[mode]?.roles[0]
                    const action = hero ? `Remplacer ${hero.name} par ${c.name}` : `Ajouter ${c.name}`
                    return (
                      <button
                        key={c.slug}
                        className="bubble"
                        aria-label={`${action}, gain ${signed(c.gain)}`}
                        onClick={() => onApply(i, c.slug)}
                      >
                        <img className="portrait" src={portrait(c.slug)} alt="" />
                        {role && <img className="role" src={roleIcon(role)} alt="" />}
                        <span className="gain">{signed(c.gain)}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
