import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Hero } from './model'
import TeamGraph from './TeamGraph'
import TeamList from './TeamList'

const speakerState = vi.hoisted(() => ({ active: false }))

vi.mock('./useHeroSpeaker', () => ({
  useHeroSpeaker: () => ({
    speaker: speakerState.active ? 0 : null,
    hero: speakerState.active ? { slug: 'malfurion', name: 'Malfurion', map_score: 0, ranks: {}, audio: true } : null,
    line: null,
    playing: speakerState.active,
    audio: null,
    toggle: () => {},
    dismiss: () => {},
  }),
}))

const hero: Hero = {
  slug: 'malfurion',
  name: 'Malfurion',
  map_score: 0,
  ranks: { quick_match: { tier: 'D', roles: ['Healer'] } },
  audio: true,
}
const slots = [hero, null, null, null, null]
const suggestions = [[], [], [], [], []]
const heroBySlug = { malfurion: hero }
const noop = () => {}

const renderGraph = () =>
  renderToStaticMarkup(
    <TeamGraph
      slots={slots}
      mode="quick_match"
      score={null}
      links={[]}
      suggestions={suggestions}
      preview={null}
      heroBySlug={heroBySlug}
      onPreview={noop}
      onApply={noop}
      onOpen={noop}
      onRemove={noop}
    />,
  )

const renderList = () =>
  renderToStaticMarkup(
    <TeamList
      slots={slots}
      mode="quick_match"
      links={[]}
      suggestions={suggestions}
      heroBySlug={heroBySlug}
      onApply={noop}
      onOpen={noop}
      onRemove={noop}
    />,
  )

describe('Hero voice actions', () => {
  beforeEach(() => {
    speakerState.active = false
  })

  it('shows explicit graph actions without the long-press UI', () => {
    const html = renderGraph()
    expect(html).toContain('aria-label="Écouter Malfurion"')
    expect(html).toContain('aria-label="Retirer Malfurion"')
    expect(html).toContain('voice-icon')
    expect(html).not.toContain('Maintenir 550 ms')
    expect(html).not.toContain('hold-ring')
  })

  it('shows the same explicit actions in the mobile list', () => {
    const html = renderList()
    expect(html).toContain('aria-label="Écouter Malfurion"')
    expect(html).toContain('aria-label="Retirer Malfurion"')
    expect(html).toContain('voice-icon')
    expect(html).not.toContain('Maintenir 550 ms')
    expect(html).not.toContain('hold-ring')
  })

  it('marks the voice action as pressed while the hero is speaking', () => {
    speakerState.active = true
    for (const html of [renderGraph(), renderList()]) {
      expect(html).toContain('aria-label="Arrêter Malfurion"')
      expect(html).toContain('aria-pressed="true"')
    }
  })
})
