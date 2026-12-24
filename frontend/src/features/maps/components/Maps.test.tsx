import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { hotsData, type Hero } from '@/features/heroes'
import { MAPS } from '../api/maps'
import { mapVerdict } from '../utils/verdict'
import MapPicker from './MapPicker'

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

  it('marks the map in play among the tiles', () => {
    const html = renderToStaticMarkup(<MapPicker current="sky-temple" onPick={() => {}} />)
    expect(html.match(/aria-current="true"/g)).toHaveLength(1)
    expect(html).toMatch(/aria-current="true"[^>]*>Sky Temple/)
  })
})

describe('map verdicts', () => {
  const hero = {
    slug: 'x',
    name: 'X',
    map_score: 0,
    ranks: {},
    maps: { stronger: ['dragon-shire'], weaker: ['sky-temple'] },
  }

  it('rates a hero strong, weak or neutral on the chosen map', () => {
    expect(mapVerdict(hero, 'dragon-shire')).toBe('strong')
    expect(mapVerdict(hero, 'sky-temple')).toBe('weak')
    expect(mapVerdict(hero, 'cursed-hollow')).toBeNull()
    expect(mapVerdict(hero, null)).toBeNull()
    expect(mapVerdict({ ...hero, maps: undefined } as Hero, 'dragon-shire')).toBeNull()
  })

  it('does not depend on the display name of the map', () => {
    const map = MAPS.find((m) => m.slug === 'dragon-shire')!
    const { name } = map
    map.name = 'Comté du dragon'
    try {
      expect(mapVerdict(hero, 'dragon-shire')).toBe('strong')
    } finally {
      map.name = name
    }
  })

  it('knows every map the hero guides name', () => {
    const slugs = new Set(MAPS.map((m) => m.slug))
    const named = hotsData.heroes.flatMap((h) => (h.maps?.stronger ?? []).concat(h.maps?.weaker ?? []))
    expect(named.filter((slug) => !slugs.has(slug))).toEqual([])
  })
})
