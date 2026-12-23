import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Stage } from '../types/model'
import WizardTrail from './WizardTrail'

const trail = (stage: Stage, map: string | null, first: boolean | null, now: number) =>
  renderToStaticMarkup(
    <WizardTrail
      stage={stage}
      map={map}
      first={first}
      now={now}
      turns={16}
      onEditMap={() => {}}
      onEditInitiative={() => {}}
    />,
  )
const count = (html: string, text: string) => html.split(text).length - 1

describe('WizardTrail', () => {
  it('tells the done steps from the current one and those to come', () => {
    expect(count(trail('map', null, null, -1), 'À venir')).toBe(2)
    const html = trail('initiative', 'cursed-hollow', null, -1)
    expect(html).toContain('Cursed Hollow')
    expect([count(html, '(fait)'), count(html, 'À choisir'), count(html, 'À venir')]).toEqual([1, 1, 1])
    expect(trail('draft', 'cursed-hollow', false, 6)).toContain('7 sur 16')
    expect(trail('draft', 'cursed-hollow', false, -1)).toContain('Terminé')
  })

  it('lets the initiative change only before the first ban', () => {
    expect(count(trail('draft', 'cursed-hollow', true, 0), 'Modifier')).toBe(2)
    expect(count(trail('draft', 'cursed-hollow', true, 1), 'Modifier')).toBe(1)
  })
})
