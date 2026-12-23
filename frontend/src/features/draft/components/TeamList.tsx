import { portrait, roleIcon, RoleFrame, WaveclearBadge, waveclearLabel, type Hero, type Mode } from '@/features/heroes'
import { mapVerdict, verdictLabel } from '@/features/maps'
import { CinematicBand, hasImmersiveText, hasVoiceAudio, useHeroSpeaker, VoiceIcon } from '@/features/hero-voice'
import { NexusDefs, Summon, Vortex } from '@/shared/components/nexus'
import { signed } from '@/shared/utils/format'
import type { Candidate, Link } from '../types/model'
import { matchupLabel } from '../utils/matchupLabel'
import './TeamList.css'

// The graph's slot geometry, scaled down to the disc by each slot's SVG viewBox.
const R = 52

type Props = {
  slots: (Hero | null)[]
  /** Heroes placed ahead of their ranked turn: shown as drafts of a pick. */
  intents: string[]
  mode: Mode
  /** Chosen map (ranked only): labels say which heroes are strong or weak on it. */
  map: string | null
  links: Link[]
  /** Suggested replacements per slot. */
  suggestions: Candidate[][]
  heroBySlug: Record<string, Hero>
  /** Your turn to pick: tapping an intent confirms it. */
  confirming: boolean
  onConfirm: (slug: string) => void
  onApply: (slot: number, slug: string) => void
  onOpen: (slot: number) => void
  onRemove: (slot: number) => void
}

/** Small-screen version of TeamGraph: one row per slot, synergies as partner portraits. */
export default function TeamList({
  slots,
  intents,
  mode,
  map,
  links,
  suggestions,
  heroBySlug,
  confirming,
  onConfirm,
  onApply,
  onOpen,
  onRemove,
}: Props) {
  const { hero: speaking, line: spokenLine, playing, audio, toggle, dismiss } = useHeroSpeaker(slots)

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
          const listening = !!hero && speaking?.slug === hero.slug
          const intent = !!hero && intents.includes(hero.slug)
          const partners = hero ? partnersOf(hero.slug) : []
          const verdict = mapVerdict(hero ?? undefined, map)
          return (
            // The slot position is its identity: index keys are correct here.
            // oxlint-disable-next-line react/no-array-index-key
            <li key={i} className="slot">
              <button
                className={`hero${hero ? '' : ' empty'}${intent ? ' intent' : ''}${intent && confirming ? ' ready' : ''}`}
                aria-description={
                  hero && hasImmersiveText(hero)
                    ? `Appuyer sur E pour ${hasVoiceAudio(hero) ? 'écouter' : 'lire'}`
                    : undefined
                }
                onClick={() => (intent && confirming ? onConfirm(hero.slug) : onOpen(i))}
                onKeyDown={(e) => {
                  if (e.key.toLowerCase() === 'e' && hero && hasImmersiveText(hero)) {
                    e.preventDefault()
                    toggle(i)
                  }
                }}
              >
                <span className="disc">
                  {/* Keyed by hero so the arrival plays when the hero changes. */}
                  {hero && <img key={hero.slug} className="portrait arrive" src={portrait(hero.slug)} alt="" />}
                  <svg className="art" viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} aria-hidden="true">
                    {hero ? (
                      <>
                        <RoleFrame role={rank?.roles[0]} at={[0, 0]} r={R} />
                        {/* An intent is only summoned once confirmed. */}
                        {!intent && <Summon key={hero.slug} at={[0, 0]} r={R} />}
                      </>
                    ) : (
                      <Vortex at={[0, 0]} r={R} />
                    )}
                  </svg>
                  {rank && <img className="role" src={roleIcon(rank.roles[0])} alt={rank.roles[0]} />}
                  {hero?.waveclear && <WaveclearBadge />}
                  {rank && (
                    <span className={`tier-seal t-${rank.tier}`}>
                      <span>{rank.tier}</span>
                    </span>
                  )}
                </span>
                <span>
                  <span className="name">{hero?.name ?? 'Choisir'}</span>
                  {intent && <span className="intent-label">{confirming ? 'Confirmer' : 'Intention'}</span>}
                  {verdict && <span className="sr-only">{verdictLabel(verdict)}</span>}
                  {hero?.waveclear && <span className="sr-only">{waveclearLabel(hero)}</span>}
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

              {hero && (
                <div className="actions">
                  {hasImmersiveText(hero) && (
                    <button
                      className={`voice${listening ? ' playing' : ''}`}
                      aria-label={
                        listening ? `Arrêter ${hero.name}` : `${hasVoiceAudio(hero) ? 'Écouter' : 'Lire'} ${hero.name}`
                      }
                      aria-pressed={listening}
                      onClick={() => toggle(i)}
                    >
                      <VoiceIcon size={18} />
                    </button>
                  )}

                  <button
                    className="remove"
                    aria-label={`Retirer ${hero.name}`}
                    onClick={() => {
                      dismiss()
                      onRemove(i)
                    }}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </div>
              )}

              {suggestions[i].length > 0 && (
                <div className="suggestions">
                  {suggestions[i].map((c) => {
                    const role = heroBySlug[c.slug]?.ranks[mode]?.roles[0]
                    const action = hero ? `Remplacer ${hero.name} par ${c.name}` : `Ajouter ${c.name}`
                    const cVerdict = mapVerdict(heroBySlug[c.slug], map)
                    return (
                      <button
                        key={c.slug}
                        className="bubble"
                        aria-label={`${action}, gain ${signed(c.gain)}${verdictLabel(cVerdict)}${waveclearLabel(heroBySlug[c.slug])}${matchupLabel(c)}`}
                        onClick={() => {
                          dismiss()
                          onApply(i, c.slug)
                        }}
                      >
                        <img className="portrait" src={portrait(c.slug)} alt="" />
                        {role && <img className="role" src={roleIcon(role)} alt="" />}
                        {heroBySlug[c.slug]?.waveclear && <WaveclearBadge />}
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
      {spokenLine && speaking && (
        <CinematicBand
          key={speaking.slug}
          hero={speaking}
          role={speaking.ranks[mode]?.roles[0]}
          text={spokenLine}
          audio={audio}
          playing={playing}
          onClose={() => dismiss(true)}
        />
      )}
    </section>
  )
}
