import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import CinematicBand from './CinematicBand'
import type { Hero } from '@/features/heroes'

const hero: Hero = {
  slug: 'imperius',
  name: 'Imperius',
  map_score: 0,
  ranks: {},
  audio: true,
  voice: ['I bind them'],
}
const render = (playing = false) =>
  renderToStaticMarkup(
    <CinematicBand hero={hero} role="Tank" text="I bind them" audio={null} playing={playing} onClose={() => {}} />,
  )

describe('CinematicBand', () => {
  it('shows the speaking hero name', () => {
    expect(render()).toContain('Imperius')
  })
  it('shows the speaking hero portrait', () => {
    expect(render()).toContain('/heroes/imperius.avif')
  })
  it('uses the hero role colour', () => {
    expect(render()).toContain('role-frame tank')
  })
  it('reads only the line as English', () => {
    expect(render().match(/<[^>]*lang="en"[^>]*>/g)).toEqual(['<p class="said" lang="en">'])
  })
  it('splits the line into words', () => {
    expect(render().match(/class="word"/g)).toHaveLength(3)
  })
  it('marks the band while the voice plays', () => {
    expect(render(true)).toMatch(/class="[^"]*playing/)
  })
  it('leaves a silent band unmarked', () => {
    expect(render()).not.toMatch(/class="[^"]*playing/)
  })
  it('announces the new line politely', () => {
    expect(render()).toContain('aria-live="polite"')
  })
  it('provides an explicit close button', () => {
    expect(render()).toContain('aria-label="Fermer le bandeau"')
  })
  it('announces the Escape shortcut', () => {
    expect(render()).toContain('aria-keyshortcuts="Escape"')
  })
})
