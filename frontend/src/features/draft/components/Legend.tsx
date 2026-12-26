import type { ReactNode } from 'react'
import { heroBySlug, portrait, TIERS, WaveclearMark, type Mode } from '@/features/heroes'
import { useDropPanel } from '../hooks/useDropPanel'
import type { Bonus } from '../utils/bonuses'
import { BonusIcon } from './BonusIcon'
import { HeroPortraitBox } from './HeroPortrait'
import TierGem from './TierGem'
import './DropPanel.css'
import './Legend.css'

const HERO = heroBySlug.johanna
const PARTNER = 'jaina'
const ENEMY = 'valla'

/** A suggestion as the engine would make it, worth four points. */
const REASONS: { text: string; bonus: Bonus; ranked?: boolean }[] = [
  { text: 'Rôle comblé', bonus: { kind: 'role', points: 1, label: 'Tank' } },
  { text: 'Tier', bonus: { kind: 'tier', points: 2, label: 'S' } },
  { text: 'Synergie', bonus: { kind: 'synergy', points: 1, who: [PARTNER] } },
]
const OTHER_REASONS: typeof REASONS = [
  { text: 'Waveclear', bonus: { kind: 'waveclear', points: 1 } },
  { text: 'Fort sur la carte', bonus: { kind: 'map', points: 1 }, ranked: true },
  { text: 'Contre un ennemi', bonus: { kind: 'counter', points: 2, who: [ENEMY] }, ranked: true },
]

const Row = ({ picture, children }: { picture: ReactNode; children: ReactNode }) => (
  <li>
    <span className="picture">{picture}</span>
    <span>{children}</span>
  </li>
)

/** A synergy as the current view draws it: a bond of the graph, or a ringed portrait of the list. */
const Bond = ({ mutual, compact }: { mutual?: boolean; compact: boolean }) =>
  compact ? (
    <span className="team-list">
      <span className="links">
        <img className={mutual ? 'mutual' : undefined} src={portrait(PARTNER)} alt="" />
      </span>
    </span>
  ) : (
    <svg className="team-graph" viewBox="0 0 60 20" aria-hidden="true">
      <line className={`edge${mutual ? ' mutual' : ''}`} x1={4} y1={10} x2={56} y2={10} />
    </svg>
  )

/** What the marks around the heroes mean, behind a "?". */
export default function Legend({ mode, compact }: { mode: Mode; compact: boolean }) {
  const panel = useDropPanel('legend')
  const ranked = mode === 'ranked'
  return (
    <div className="legend">
      <button className="legend-open" aria-expanded={panel.shown} aria-controls={panel.id} onClick={panel.toggle}>
        <span aria-hidden="true">?</span>
        <span className={compact ? undefined : 'sr-only'}>Légende</span>
      </button>
      {panel.shown && (
        // Focusable: it scrolls with the keyboard too.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <div id={panel.id} className="drop-panel" role="region" aria-labelledby="legend-title" tabIndex={0}>
          <h2 id="legend-title">Légende</h2>
          <ul>
            <Row
              picture={
                <svg className="tiers" viewBox="0 0 60 44" aria-hidden="true">
                  {TIERS.map((t, i) => (
                    <TierGem key={t} tier={t} at={[10 + i * 10, i % 2 ? 32 : 12]} r={10} />
                  ))}
                </svg>
              }
            >
              Tier du héros, de S (le plus fort) à D
            </Row>
            <Row
              picture={
                <svg viewBox="-15 -15 30 30" width={30} aria-hidden="true">
                  <WaveclearMark at={[0, 0]} r={14} />
                </svg>
              }
            >
              Bon waveclear : il nettoie les vagues
            </Row>
            {!compact && (
              <Row picture={<HeroPortraitBox hero={HERO} mode={mode} brings={REASONS.map((r) => r.bonus)} />}>
                Contour d'un héros choisi : ce qu'il apporte à l'équipe, comme pour une suggestion
              </Row>
            )}
            <Row picture={<Bond compact={compact} />}>Synergie : l'un aide l'autre</Row>
            <Row picture={<Bond compact={compact} mutual />}>Synergie réciproque : ils s'entraident</Row>
            {ranked && (
              <Row picture={<HeroPortraitBox hero={HERO} mode={mode} tone="intent" />}>
                Intention : héros prévu, à confirmer
              </Row>
            )}
          </ul>
          <h3>Suggestions</h3>
          <ul>
            <Row
              picture={
                <HeroPortraitBox hero={HERO} mode={mode} score={{ points: 4, bonuses: REASONS.map((r) => r.bonus) }} />
              }
            >
              +4 : les points que ce héros apporte. L'anneau et les pastilles disent d'où ils viennent.
            </Row>
          </ul>
          <ul className="reasons">
            {[...REASONS, ...OTHER_REASONS]
              .filter((r) => ranked || !r.ranked)
              .map(({ text, bonus }) => (
                <li key={text}>
                  <BonusIcon bonus={bonus} />
                  {text}
                </li>
              ))}
          </ul>
          <p>
            Un arc <span className="malus">rouge vif</span> : des points perdus.
          </p>
        </div>
      )}
    </div>
  )
}
