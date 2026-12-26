import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Hero } from '@/features/heroes'
import TeamGraph from './TeamGraph'
import TeamList from './TeamList'

const hero: Hero = {
  slug: 'malfurion',
  name: 'Malfurion',
  map_score: 0,
  ranks: { quick_match: { tier: 'D', roles: ['Healer'] } },
  audio: true,
  voice: ['Recorded line'],
}
const textOnlyHero: Hero = { ...hero, audio: undefined, voice: ['Texte immersif'] }
const suggestions = [[], [], [], [], []]
const noop = () => {}

const renderGraph = (currentHero: Hero = hero) =>
  renderToStaticMarkup(
    <TeamGraph
      slots={[currentHero, null, null, null, null]}
      intents={[]}
      mode="quick_match"
      map={null}
      score={null}
      links={[]}
      suggestions={suggestions}
      preview={null}
      onPreview={noop}
      onApply={noop}
      onOpen={noop}
      onRemove={noop}
    />,
  )

const renderList = (currentHero: Hero = hero) =>
  renderToStaticMarkup(
    <TeamList
      slots={[currentHero, null, null, null, null]}
      intents={[]}
      confirming={false}
      onConfirm={() => {}}
      mode="quick_match"
      map={null}
      links={[]}
      suggestions={suggestions}
      onApply={noop}
      onOpen={noop}
      onRemove={noop}
    />,
  )

describe('Hero voice actions', () => {
  it('shows the remove action, and no voice button', () => {
    for (const html of [renderGraph(), renderList()]) {
      expect(html).toContain('aria-label="Retirer Malfurion"')
      expect(html).not.toContain('Écouter Malfurion')
    }
  })

  it('tells the key that plays or reads the hero', () => {
    for (const html of [renderGraph(), renderList()]) expect(html).toContain('Appuyer sur E pour écouter')
    for (const html of [renderGraph(textOnlyHero), renderList(textOnlyHero)])
      expect(html).toContain('Appuyer sur E pour lire')
  })

  it('tells no key when the hero has no immersive text', () => {
    const silentHero = { ...textOnlyHero, voice: undefined }
    for (const html of [renderGraph(silentHero), renderList(silentHero)]) expect(html).not.toContain('Appuyer sur E')
  })
})
