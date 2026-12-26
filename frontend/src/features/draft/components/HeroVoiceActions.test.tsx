import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Hero } from '@/features/heroes'
import type { Candidate, Preview } from '../types/model'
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

const candidate = (slug: string): Candidate => ({
  slug,
  name: slug,
  tier: 'D',
  gain: 0,
  synergy_gain: 0,
  tier_gain: -2,
  role_gain: 2,
  map_gain: 0,
  waveclear_gain: 0,
  double_healer_gain: 0,
  matchup_gain: 0,
  map_score: 0,
  role: 'Healer',
  partners: [],
  beats: [],
  fears: [],
})

const renderGraph = (
  currentHero: Hero = hero,
  brought: Record<string, Candidate> = {},
  preview: Preview | null = null,
) =>
  renderToStaticMarkup(
    <TeamGraph
      slots={[currentHero, null, null, null, null]}
      intents={[]}
      mode="quick_match"
      map={null}
      score={null}
      links={[]}
      brought={brought}
      suggestions={suggestions}
      preview={preview}
      onPreview={noop}
      onApply={noop}
      onOpen={noop}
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
  it('shows no voice button, and the remove action on the list only: the graph leaves it to the picker', () => {
    for (const html of [renderGraph(), renderList()]) expect(html).not.toContain('Écouter Malfurion')
    expect(renderList()).toContain('aria-label="Retirer Malfurion"')
    expect(renderGraph()).not.toContain('Retirer Malfurion')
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

describe('Team graph portraits', () => {
  it('draws a picked hero as the picker does, its role in the name pill', () => {
    const html = renderGraph(hero, { malfurion: candidate('malfurion') })
    // A filled role and a lost tier: two shares of the ring, each with its badge.
    expect(html.match(/class="share /g)).toHaveLength(2)
    expect(html.match(/class="badge"/g)).toHaveLength(2)
    expect(html).not.toContain('role-frame')
    expect(html).toContain('<title>Soigneur</title>')
  })

  it('draws a previewed hero as it would be once picked', () => {
    const jaina = candidate('jaina')
    const html = renderGraph(hero, { malfurion: candidate('malfurion'), jaina }, { slot: 1, candidate: jaina })
    expect(html.match(/class="share /g)).toHaveLength(4)
    expect(html).not.toContain('role-frame')
  })

  it('keeps the role frame of a hero the engine has not weighed', () => {
    expect(renderGraph()).toContain('role-frame')
  })
})
