/** What the "?" of an island window opens of the handbook (bar/ask.ts), by what the window is about; null: it has none. */
import type { ArticleId } from '../../core/view/handbookIds.ts'
import type { Inspect } from './areasUi.ts'

const OF: Readonly<Partial<Record<Inspect['kind'], ArticleId>>> = {
  nursery: 'breeding', resort: 'resorts', range: 'fields', loop: 'riding-trails', mast: 'pteranodons', lookout: 'pteranodons', flyer: 'pteranodons',
}
/** `building`: what kind of house it is, where it is one. */
export const cardArticle = (kind: Inspect['kind'], building?: string): ArticleId | null => (building === 'station' || building === 'control' ? 'safety-of-a-zone' : OF[kind] ?? null)
