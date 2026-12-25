import { signed } from '@/shared/utils/format'
import type { DropPanel } from '../hooks/useDropPanel'
import type { Recommendation } from '../types/model'
import { scoreParts } from '../utils/scoreParts'
import { BonusIcon } from './BonusIcon'
import './DropPanel.css'
import './ScoreDetail.css'

type Props = {
  team: Recommendation
  panel: DropPanel
  /** Phone: the button is the score itself. On the graph, a mark under the big number. */
  compact: boolean
}

/** The team's score opened up: what it is made of. */
export default function ScoreDetail({ team, panel, compact }: Props) {
  return (
    <>
      <button
        className={compact ? 'score' : 'score-mark'}
        aria-expanded={panel.shown}
        aria-controls={panel.id}
        onClick={panel.toggle}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && panel.open()}
        {...panel.hoverProps}
      >
        {compact ? (
          <>
            <span className="word">score</span> <strong>{team.score}</strong>
            <span className="sr-only">, détail</span>
          </>
        ) : (
          <>
            Détail<span className="sr-only"> du score : {team.score}</span>
          </>
        )}
      </button>
      {panel.shown && (
        <div id={panel.id} className="drop-panel score-detail" {...panel.hoverProps}>
          <h2>Score {team.score}</h2>
          <ul>
            {scoreParts(team).map(({ label, bonus }) => (
              <li key={label}>
                <BonusIcon bonus={bonus} />
                {label} <strong className={bonus.points < 0 ? 'malus' : undefined}>{signed(bonus.points)}</strong>
              </li>
            ))}
          </ul>
          <p>Plus il est haut, mieux l'équipe est construite.</p>
        </div>
      )}
    </>
  )
}
