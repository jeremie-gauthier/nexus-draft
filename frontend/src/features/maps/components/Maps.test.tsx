import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { hotsData, type Hero } from '@/features/heroes'
import { MAPS } from '../api/maps'
import { mapVerdict } from '../utils/verdict'
import MapBanner from './MapBanner'
import MapPicker from './MapPicker'
import { MapVerdictMark, MapVerdictOverlay } from './MapVerdictMark'

describe('maps', () => {
  it('has the art of every map in public/maps', () => {
    const art = Object.keys(import.meta.glob('../../../../public/maps/*.jpg'))
    const missing = MAPS.filter((m) => !art.some((path) => path.endsWith(`/${m.slug}.jpg`)))
    expect(missing).toEqual([])
  })

  it('offers every map, with its art and objective', () => {
    const html = renderToStaticMarkup(<MapPicker onPick={() => {}} />)
    expect(html.match(/class="map-tile"/g)).toHaveLength(MAPS.length)
    expect(html).toContain('maps/dragon-shire.jpg')
    expect(html).toContain('Chevalier dragon')
  })

  it('shows the chosen map with a way to change it', () => {
    const html = renderToStaticMarkup(<MapBanner slug="sky-temple" onPick={() => {}} />)
    expect(html).toContain('Sky Temple')
    expect(html).toContain('Changer')
    expect(html).toMatch(/^<button class="map-banner"/)
  })

  it('marks the map in play among the tiles', () => {
    const html = renderToStaticMarkup(<MapPicker current="sky-temple" onPick={() => {}} />)
    expect(html.match(/aria-current="true"/g)).toHaveLength(1)
    expect(html).toMatch(/aria-current="true"[^>]*>Sky Temple/)
  })

  it('explains the strong and weak marks', () => {
    const html = renderToStaticMarkup(<MapBanner slug="sky-temple" onPick={() => {}} />)
    expect(html).toContain('Fort')
    expect(html).toContain('flow weak')
  })
})

describe('map verdicts', () => {
  const hero = {
    slug: 'x',
    name: 'X',
    map_score: 0,
    ranks: {},
    maps: { stronger: ['Dragon Shire'], weaker: ['Sky Temple'] },
  }

  it('rates a hero strong, weak or neutral on the chosen map', () => {
    expect(mapVerdict(hero, 'dragon-shire')).toBe('strong')
    expect(mapVerdict(hero, 'sky-temple')).toBe('weak')
    expect(mapVerdict(hero, 'cursed-hollow')).toBeNull()
    expect(mapVerdict(hero, null)).toBeNull()
    expect(mapVerdict({ ...hero, maps: undefined } as Hero, 'dragon-shire')).toBeNull()
  })

  it('knows every map the hero guides name', () => {
    const names = new Set(MAPS.map((m) => m.name))
    const named = hotsData.heroes.flatMap((h) => (h.maps?.stronger ?? []).concat(h.maps?.weaker ?? []))
    expect(named.filter((n) => !names.has(n))).toEqual([])
  })

  it('draws a band of light clipped to the portrait, in SVG and over an <img>', () => {
    const svg = renderToStaticMarkup(
      <svg>
        <MapVerdictMark verdict="strong" at={[0, 0]} r={50} />
      </svg>,
    )
    expect(svg).toContain('url(#verdict-flow-strong)')
    expect(svg).toMatch(/<clipPath id="([^"]+)">.*clip-path="url\(#\1\)"/)
    expect(renderToStaticMarkup(<MapVerdictOverlay verdict="weak" />)).toContain('flow weak')
  })
})
