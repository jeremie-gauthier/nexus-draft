import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { hotsData, type Hero } from '@/features/heroes'
import { MAPS } from '../api/maps'
import { searchMaps } from '../utils/mapSearch'
import { mapVerdict } from '../utils/verdict'
import MapPicker from './MapPicker'

const found = (query: string) => searchMaps(query).map((m) => m.slug)

describe('maps', () => {
  it('has the art and the scene of every map in public/maps', () => {
    const art = Object.keys(import.meta.glob('../../../../public/maps/**/*.{jpg,avif}'))
    const missing = MAPS.flatMap((m) => [`/maps/${m.slug}.jpg`, `/maps/scenes/${m.slug}.avif`]).filter(
      (file) => !art.some((path) => path.endsWith(file)),
    )
    expect(missing).toEqual([])
  })

  it('offers every map, with its art and objective', () => {
    const html = renderToStaticMarkup(<MapPicker onPick={() => {}} />)
    expect(html.match(/class="map-tile"/g)).toHaveLength(MAPS.length)
    expect(html).toContain('maps/dragon-shire.jpg')
    expect(html).toContain('Chevalier dragon')
  })

  it('finds a map by its French or English name, whatever the accents and the case', () => {
    expect(found('VAL')).toEqual(['cursed-hollow'])
    expect(found('cursed')).toEqual(['cursed-hollow'])
    expect(found('comte')).toEqual(['dragon-shire'])
    expect(found('cœur')).toEqual(['blackhearts-bay'])
    expect(found('coeur noir')).toEqual(['blackhearts-bay'])
    expect(found('')).toHaveLength(MAPS.length)
  })

  it('marks the map in play among the tiles', () => {
    const html = renderToStaticMarkup(<MapPicker current="sky-temple" onPick={() => {}} />)
    expect(html.match(/aria-current="true"/g)).toHaveLength(1)
    expect(html).toMatch(/aria-current="true"[^>]*>Temple céleste/)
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

  it('knows every map the hero guides name', () => {
    const slugs = new Set(MAPS.map((m) => m.slug))
    const named = hotsData.heroes.flatMap((h) => (h.maps?.stronger ?? []).concat(h.maps?.weaker ?? []))
    expect(named.filter((slug) => !slugs.has(slug))).toEqual([])
  })
})
