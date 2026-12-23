import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Hero } from '@/features/heroes'
import TeamGraph from './TeamGraph'
import TeamList from './TeamList'

const speakerState = vi.hoisted(() => ({ active: false }))

vi.mock('@/features/hero-voice', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/hero-voice')>()
  return {
    ...actual,
    useHeroSpeaker: () => ({
      speaker: speakerState.active ? 0 : null,
      hero: speakerState.active
        ? { slug: 'malfurion', name: 'Malfurion', map_score: 0, ranks: {}, audio: true, voice: ['Recorded line'] }
        : null,
      line: null,
      playing: speakerState.active,
      audio: null,
      toggle: () => {},
      dismiss: () => {},
    }),
  }
})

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
      heroBySlug={{ [currentHero.slug]: currentHero }}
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
      heroBySlug={{ [currentHero.slug]: currentHero }}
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

  it('shows a read action when immersive text has no audio', () => {
    for (const html of [renderGraph(textOnlyHero), renderList(textOnlyHero)]) {
      expect(html).toContain('aria-label="Lire Malfurion"')
      expect(html).toContain('voice-icon')
    }
  })

  it('hides the action when the hero has no immersive text', () => {
    const silentHero = { ...textOnlyHero, voice: undefined }
    for (const html of [renderGraph(silentHero), renderList(silentHero)]) {
      expect(html).not.toContain('voice-icon')
    }
  })
})
