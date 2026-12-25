import { expect, it } from 'vitest'
import { ROLES } from '../types/model'
import { roleKey } from './assets'
import { gameRole, roleLabel } from './roles'

it('plays the Offlaner as a Bruiser, and every other role as itself', () => {
  expect(ROLES.filter((r) => gameRole(r) !== r)).toEqual(['Offlaner'])
  expect(gameRole('Offlaner')).toBe('Bruiser')
  expect(roleKey('Offlaner')).toBe('bruiser')
})

it('names the roles in French, shorter where the room is scarce', () => {
  expect(roleLabel('Offlaner')).toBe(roleLabel('Bruiser'))
  expect(roleLabel('Ranged Assassin')).toBe('Assassin à distance')
  expect(roleLabel('Ranged Assassin', true)).toBe('À distance')
  expect(roleLabel('Healer', true)).toBe('Soigneur')
})
