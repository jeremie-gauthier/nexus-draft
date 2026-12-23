import { portrait } from '@/features/heroes'
import { cssVars } from '@/shared/utils/cssVars'
import { BOLTS, CRACK, CUTS, TALL_BOLTS } from '../utils/crack'
import './Initiative.css'

type Props = { onChoose: (first: boolean, side: HTMLElement) => void }

// Light against shadow, the leader first: the faces are decoration, not your draft.
const SIDES = [
  { key: 'us', first: true, name: 'Mon équipe', faces: ['uther', 'jaina', 'raynor'] },
  { key: 'them', first: false, name: 'L’adversaire', faces: ['arthas', 'kerrigan', 'diablo'] },
]

/** Sparks thrown from the crack's inner corners, each in its own direction and rhythm. */
const SPARKS = Array.from({ length: 26 }, (_, i) => {
  const [along, across] = CRACK[1 + (i % (CRACK.length - 2))]
  const angle = i * 2.4
  const style = cssVars({
    '--a': `${along}%`,
    '--x': `${across}%`,
    '--dx': `${Math.cos(angle) * (60 + ((i * 37) % 120))}px`,
    '--dy': `${Math.sin(angle) * (40 + ((i * 53) % 90)) - 40}px`,
    '--t': `${1.6 + ((i * 7) % 10) / 6}s`,
    '--d': `${-((i * 13) % 20) / 7}s`,
  })
  return { id: `spark-${i}`, style }
})

const Bolts = ({ shape, bolts }: { shape: 'wide' | 'tall'; bolts: string[] }) => (
  <svg className={`bolts ${shape}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {bolts.map((points, i) => (
      <polyline key={points} points={points} style={cssVars({ '--i': i })} />
    ))}
  </svg>
)

/**
 * Right after the map: which team opens the bans and the picks. The map's art, the page's `--art`,
 * is broken in two by a crack of light.
 */
export default function Initiative({ onChoose }: Props) {
  return (
    <section className="initiative" aria-labelledby="initiative-title">
      <h2 id="initiative-title">Qui a l’initiative ?</h2>
      <p>Cette équipe ouvre les bans et choisit son premier héros avant l’autre.</p>
      <div className="shores" style={cssVars(CUTS)}>
        {SIDES.map((s) => (
          <button key={s.key} className={`shore ${s.key}`} onClick={(e) => onChoose(s.first, e.currentTarget)}>
            <span className="art" />
            <span className="rays" />
            <span className="wedge">
              {s.faces.map((slug) => (
                <img key={slug} src={portrait(slug)} alt="" />
              ))}
            </span>
            <strong>{s.name}</strong>
          </button>
        ))}
        <div className="crack" aria-hidden="true">
          <span />
        </div>
        <Bolts shape="wide" bolts={BOLTS} />
        <Bolts shape="tall" bolts={TALL_BOLTS} />
        <div className="sparks" aria-hidden="true">
          {SPARKS.map(({ id, style }) => (
            <i key={id} style={style} />
          ))}
        </div>
      </div>
    </section>
  )
}
