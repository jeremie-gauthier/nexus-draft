import raw from './data/hots.json'
import { createEngine } from './engine'
import type { HotsData } from './model'

// Regenerate with `npm run build-data` after a new scrape.
const data = raw as HotsData

export const heroes = data.heroes
export const engine = createEngine(data)
