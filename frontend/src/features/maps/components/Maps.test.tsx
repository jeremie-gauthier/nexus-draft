import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MAPS } from '../api/maps'
import MapBanner from './MapBanner'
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

  it('shows the chosen map with a way to change it', () => {
    const html = renderToStaticMarkup(<MapBanner slug="sky-temple" onChange={() => {}} />)
    expect(html).toContain('Sky Temple')
    expect(html).toContain('Changer')
  })
})
