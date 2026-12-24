import { describe, expect, it } from 'vitest'
import { heroes } from '@/features/heroes'
import { searchHeroes } from './heroSearch'

const found = (query: string) => [...searchHeroes(query)]

describe('searchHeroes', () => {
  it('finds every hero by its French and English names', () => {
    for (const { slug, name, name_en = name } of heroes) {
      expect(found(name)).toContain(slug)
      expect(found(name_en)).toContain(slug)
    }
    expect(found('')).toHaveLength(heroes.length)
  })

  it('ignores accents, case and punctuation', () => {
    expect(found('BALAFRE')).toEqual(['stitches'])
    expect(found('etc')).toEqual(['e-t-c'])
    expect(found('sgt marteau')).toEqual(['sgt-hammer'])
  })

  it.each([
    ['a missing letter', 'stiches', 'stitches'],
    ['an extra letter', 'illiddan', 'illidan'],
    ['a wrong letter', 'zeratil', 'zeratul'],
    ['two swapped letters', 'jiana', 'jaina'],
    ['two typos in a long name', 'blanshetette', 'whitemane'],
    ['a typo in a later word', 'marto', 'sgt-hammer'],
    ['a name still being typed', 'briht', 'brightwing'],
  ])('forgives %s', (_, query, slug) => expect(found(query)).toEqual([slug]))

  it('finds nothing for a short or far query', () => {
    expect(found('zzz')).toEqual([])
    expect(found('pikachu')).toEqual([])
  })
})
