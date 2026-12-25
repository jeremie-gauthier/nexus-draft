import { heroNames } from './heroNames'

/** Where a hero out of the picker went: « Johanna est déjà dans votre équipe. » */
export function whereTaken(slug: string, team: string[], enemy: string[]): string {
  const name = heroNames([slug])
  if (team.includes(slug)) return `${name} est déjà dans votre équipe.`
  if (enemy.includes(slug)) return `${name} est déjà dans l'équipe adverse.`
  // Neither « banni » nor « bannie »: the data does not know a hero's gender.
  return `${name} fait partie des héros bannis.`
}
