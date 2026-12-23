import { portrait, type Hero } from '@/features/heroes'
import type { Tone } from '../utils/draftOrder'

const FATE: Record<Tone, string> = { ban: 'banni', enemy: 'pris par l’adversaire', ours: 'dans votre équipe' }

/** A drafted hero: struck through when banned, ringed in red when the enemy picked it, in gold when you did. */
export default function DraftedDisc({ hero, tone }: { hero: Hero; tone: Tone }) {
  return (
    <span className={`drafted-disc ${tone}`} title={hero.name}>
      <img src={portrait(hero.slug)} alt="" />
      <span className="sr-only">
        {hero.name}, {FATE[tone]}
      </span>
    </span>
  )
}
