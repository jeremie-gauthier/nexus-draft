import { describe, expect, it } from 'vitest'
import { draftSteps, STEP_COUNT } from './draftOrder'
import { erase, readTurns, record } from './turns'

// With the initiative, the enemy picks at turns 5, 6, 11, 12 and 15 (counted from 0).
const none: string[] = Array(STEP_COUNT).fill('')
const empty = ['', '', '', '', '']
const add = (drafted: string[], now: number, slug: string) => record(drafted, draftSteps(true, [], drafted), now, slug)

describe('readTurns', () => {
  it('has no turn until the initiative is known', () => {
    const { steps, now } = readTurns(empty, { first: null, drafted: none, picks: [] })
    expect([steps, now]).toEqual([[], -1])
  })

  it('plays the first empty turn, and none once the draft is over', () => {
    const drafted = Array.from({ length: STEP_COUNT }, (_, i) => `hero${i}`)
    const picks = ['jaina', 'uther', 'sonya', 'valla', 'johanna']
    expect(readTurns(empty, { first: true, drafted, picks: [] }).now).toBe(4)
    expect(readTurns(picks, { first: true, drafted, picks }).now).toBe(-1)
  })

  it('drops an intent that gets banned, and brings it back when the ban is erased', () => {
    const slots = ['jaina', 'uther', '', '', '']
    const drafted = none.with(0, 'jaina')
    expect(readTurns(slots, { first: true, drafted, picks: [] }).team).toEqual(['', 'uther', '', '', ''])
    expect(readTurns(slots, { first: true, drafted: erase(drafted, 0), picks: [] }).team).toEqual(slots)
  })

  it('puts both twins out of reach when one is banned', () => {
    const slots = ['cho', 'gall', '', '', '']
    const { taken, team, enemy } = readTurns(slots, { first: true, drafted: none.with(0, 'gall'), picks: [] })
    expect([taken, team, enemy]).toEqual([['gall', 'cho'], empty, []])
  })

  it('lists the picks of the enemy without the bans', () => {
    const drafted = none.with(0, 'yrel').with(1, 'mei').with(5, 'illidan')
    expect(readTurns(empty, { first: true, drafted, picks: [] }).enemy).toEqual(['illidan'])
  })

  it("gives Cho'gall two of your picks", () => {
    const { steps } = readTurns(['cho', 'gall', '', '', ''], { first: true, drafted: none, picks: ['cho'] })
    expect([steps[4].slug, steps[7].slug]).toEqual(['cho', 'gall'])
  })
})

describe('record', () => {
  it('fills the current turn only', () => {
    expect(add(none, 0, 'yrel')).toEqual(none.with(0, 'yrel'))
    expect(add(none, 5, 'illidan')).toEqual(none.with(5, 'illidan'))
  })

  it("takes two picks of the enemy for Cho'gall, even across your turns", () => {
    expect(add(none, 5, 'cho')).toEqual(none.with(5, 'cho').with(6, 'gall'))
    expect(add(none, 6, 'gall')).toEqual(none.with(6, 'gall').with(11, 'cho'))
  })

  it("takes a single ban for Cho'gall", () => {
    expect(add(none, 1, 'cho')).toEqual(none.with(1, 'cho'))
  })

  it("today, records half of Cho'gall on the last pick of the enemy", () => {
    expect(add(none, 15, 'cho')).toEqual(none.with(15, 'cho'))
  })
})

describe('erase', () => {
  it('empties one turn', () => {
    expect(erase(none.with(0, 'yrel').with(1, 'mei'), 1)).toEqual(none.with(0, 'yrel'))
  })

  it('erases the other twin too, from either half', () => {
    const drafted = none.with(0, 'yrel').with(5, 'cho').with(6, 'gall')
    expect(erase(drafted, 6)).toEqual(none.with(0, 'yrel'))
    expect(erase(drafted, 5)).toEqual(none.with(0, 'yrel'))
  })

  it('changes nothing before the first turn', () => {
    expect(erase(none.with(5, 'illidan'), -1)).toEqual(none.with(5, 'illidan'))
  })
})
