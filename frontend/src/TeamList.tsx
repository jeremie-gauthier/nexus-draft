import type { Candidate, Hero, Link, Mode } from './model'
import { signed } from './format'
import { portrait, roleIcon } from './heroAssets'
import './TeamList.css'

type Props = {
  slots: (Hero | null)[]
  mode: Mode
  score: number | null
  links: Link[]
  /** Suggested replacements per slot. */
  suggestions: Candidate[][]
  heroBySlug: Record<string, Hero>
  onApply: (slot: number, slug: string) => void
  onOpen: (slot: number) => void
  onRemove: (slot: number) => void
}

/** Small-screen version of TeamGraph: one row per slot, synergies as partner portraits. */
export default function TeamList({
  slots,
  mode,
  score,
  links,
  suggestions,
  heroBySlug,
  onApply,
  onOpen,
  onRemove,
}: Props) {
  const partnersOf = (slug: string) =>
    links
      .filter((l) => l.a === slug || l.b === slug)
      .map((l) => ({ hero: heroBySlug[l.a === slug ? l.b : l.a], mutual: l.mutual }))

  return (
    <section className="team-list" aria-label="Équipe">
      {score !== null && (
        <p className="score">
          score d'équipe <strong>{score}</strong>
        </p>
      )}
      <ol>
        {slots.map((hero, i) => {
          const rank = hero?.ranks[mode]
          const partners = hero ? partnersOf(hero.slug) : []
          return (
            // The slot position is its identity: index keys are correct here.
            // oxlint-disable-next-line react/no-array-index-key
            <li key={i} className="slot">
              <button className={hero ? 'hero' : 'hero empty'} onClick={() => onOpen(i)}>
                <span className="disc">
                  {hero && <img className="portrait" src={portrait(hero.slug)} alt="" />}
                  {rank && <img className="role" src={roleIcon(rank.roles[0])} alt={rank.roles[0]} />}
                  {rank && (
                    <span className={`gem t-${rank.tier}`}>
                      <span>{rank.tier}</span>
                    </span>
                  )}
                </span>
                <span>
                  <span className="name">{hero?.name ?? 'Choisir'}</span>
                  {!hero && <span className="hint">place libre</span>}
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
