import type { Hero } from '../types/model'

/** Suffix for an accessible label, e.g. "Ajouter Jaina, bon waveclear". */
export const waveclearLabel = (hero: Hero | undefined) => (hero?.waveclear ? ', bon waveclear' : '')
