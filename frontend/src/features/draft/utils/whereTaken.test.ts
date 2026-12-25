import { expect, it } from 'vitest'
import { whereTaken } from './whereTaken'

it.each([
  ['johanna', 'Johanna est déjà dans votre équipe.'],
  ['yrel', "Yrel est déjà dans l'équipe adverse."],
  ['sonya', 'Sonya fait partie des héros bannis.'],
])('says where %s went', (slug, text) => expect(whereTaken(slug, ['', 'johanna'], ['yrel'])).toBe(text))
