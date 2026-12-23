import { heroes } from '@/features/heroes'

const list = new Intl.ListFormat('fr', { type: 'conjunction' })

/** « Valla, Uther et Johanna ». Looked up in every hero: the enemy's are out of the picker's own list. */
export const heroNames = (slugs: string[]) =>
  list.format(slugs.map((slug) => heroes.find((h) => h.slug === slug)?.name ?? slug))
