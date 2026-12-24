import { expect, it } from 'vitest'
import { ROLES } from '../types/model'
import { roleKey } from './assets'
import { gameRole } from './roles'

it('plays the Offlaner as a Bruiser, and every other role as itself', () => {
  expect(ROLES.filter((r) => gameRole(r) !== r)).toEqual(['Offlaner'])
  expect(gameRole('Offlaner')).toBe('Bruiser')
  expect(roleKey('Offlaner')).toBe('bruiser')
})
