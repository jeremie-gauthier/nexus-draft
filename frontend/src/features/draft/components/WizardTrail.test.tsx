import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Stage } from '../types/model'
import { draftSteps } from '../utils/draftOrder'
import WizardTrail from './WizardTrail'

const trail = (stage: Stage, map: string | null, first: boolean | null, now: number) =>
  renderToStaticMarkup(
    <WizardTrail
      stage={stage}
      map={map}
      first={first}
      now={now}
      turns={draftSteps(first ?? true, [], [])}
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
    // The map can be changed during the draft: the segment then only keeps its place.
    expect(trail('map', 'cursed-hollow', false, 6)).toContain('7 sur 16')
  })

  it('tells whose turn it is, in the colour of the team', () => {
    // The enemy has the initiative: it opens the bans, you answer.
    const enemy = trail('draft', 'cursed-hollow', false, 0)
    expect(enemy).toContain('L’adversaire bannit')
    expect(enemy).toContain('at-draft them')
    const own = trail('draft', 'cursed-hollow', false, 1)
    expect(own).toContain('À vous de bannir')
    expect(own).toContain('at-draft us')
    expect(trail('draft', 'cursed-hollow', false, -1)).toContain('Draft terminé')
  })

  it('lets the initiative change only before the first ban', () => {
    expect(count(trail('draft', 'cursed-hollow', true, 0), 'Modifier')).toBe(2)
    expect(count(trail('draft', 'cursed-hollow', true, 1), 'Modifier')).toBe(1)
  })
})
