import type { Candidate } from '../types/model'
import { heroNames } from './heroNames'

/** Suffix for a hero's label, e.g. « Ajouter Sonya, contre Illidan, craint Valla ». */
export const matchupLabel = ({ beats, fears }: Candidate) =>
  `${beats.length ? `, contre ${heroNames(beats)}` : ''}${fears.length ? `, craint ${heroNames(fears)}` : ''}`
