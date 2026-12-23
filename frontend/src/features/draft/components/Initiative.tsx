import { portrait } from '@/features/heroes'
import './Initiative.css'

type Props = { onChoose: (first: boolean, side: HTMLElement) => void }

// Light against shadow: the faces are decoration, not your draft.
const SIDES = [
  { key: 'us', first: true, name: 'Mon équipe', faces: ['jaina', 'uther', 'raynor'] },
  { key: 'them', first: false, name: 'L’adversaire', faces: ['kerrigan', 'arthas', 'diablo'] },
]

/** Right after the map: which team opens the bans and the picks. Each side takes its half of the map's art, the page's `--art`. */
export default function Initiative({ onChoose }: Props) {
  return (
    <section className="initiative" aria-labelledby="initiative-title">
      <h2 id="initiative-title">Qui a l’initiative ?</h2>
      <p>Cette équipe ouvre les bans et choisit son premier héros avant l’autre.</p>
      <div className="shores">
        {SIDES.map((s) => (
          <button key={s.key} className={`shore ${s.key}`} onClick={(e) => onChoose(s.first, e.currentTarget)}>
            <span className="art" />
            <span className="faces">
              {s.faces.map((slug) => (
                <img key={slug} src={portrait(slug)} alt="" />
              ))}
            </span>
            <strong>{s.name}</strong>
          </button>
        ))}
      </div>
    </section>
  )
}
