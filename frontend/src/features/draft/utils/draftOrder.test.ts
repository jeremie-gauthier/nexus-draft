import { describe, expect, it } from 'vitest'
import { draftSteps, PHASES, stepLabel } from './draftOrder'

const none = Array(16).fill('')
const confirmed = ['a', 'b']

describe('draftSteps', () => {
  it.each([true, false])('gives each team 3 bans and 5 picks (initiative: %s)', (first) => {
    const steps = draftSteps(first, confirmed, none)
    const count = (ours: boolean, ban: boolean) => steps.filter((s) => s.ours === ours && s.ban === ban).length
    expect([count(true, true), count(true, false), count(false, true), count(false, false)]).toEqual([3, 5, 3, 5])
    expect(steps[0].ours).toBe(first)
  })

  it('reads your picks from the confirmed heroes, the rest from the drafted heroes', () => {
    const steps = draftSteps(true, confirmed, none.with(0, 'x').with(5, 'y'))
    expect([steps[0].slug, steps[4].slug, steps[5].slug, steps[7].slug, steps[8].slug]).toEqual([
      'x',
      'a',
      'y',
      'b',
      '',
    ])
    expect(stepLabel(steps[5])).toBe('L’adversaire choisit')
  })

  it('splits the turns into phases of bans or picks only', () => {
    const steps = draftSteps(true, confirmed, none)
    for (const p of PHASES) expect(steps.slice(p.from, p.to).every((s) => s.ban === (p.title === 'Bans'))).toBe(true)
    expect(PHASES.at(-1)!.to).toBe(steps.length)
  })
})
