import type { Stage } from '../types/model'
import type { SavedDraft } from './draftUrl'

/** Ranked asks for the map, then the initiative; `editingMap` goes back to the map with the draft kept. */
export const stageOf = ({ mode, map, first }: Pick<SavedDraft, 'mode' | 'map' | 'first'>, editingMap: boolean): Stage =>
  mode !== 'ranked' ? 'draft' : !map || editingMap ? 'map' : first === null ? 'initiative' : 'draft'
