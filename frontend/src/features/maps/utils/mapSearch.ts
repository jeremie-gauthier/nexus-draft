import { joined } from '@/shared/utils/searchText'
import { MAPS } from '../api/maps'

/** The maps whose French or English name contains the text. */
export const searchMaps = (text: string) =>
  MAPS.filter((m) => [m.name, m.name_en].some((name) => joined(name).includes(joined(text))))
