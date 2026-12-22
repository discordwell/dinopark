// The hatchery for sale with nothing ready-built in it but a halt and a keepers' yard, for measuring what an island of five
// leaves room for while that heart is being built. `--five` in table.ts and trace.ts; no page reads this.
import { AREAS, HEART, HEARTS, LAND, WISHES, type HeartId, type HeartSpec } from '../../src/core/data/areas.ts'

export function withFive(priceM = 38): void {
  const id = 'hatchery' as unknown as HeartId
  if (HEARTS.includes(id)) return
  ;(AREAS.find((a) => a.id === 'hatchery') as { priceM: number | null }).priceM = priceM
  ;(HEARTS as HeartId[]).push(id)
  ;(HEART as Record<HeartId, HeartSpec>)[id] = { halt: { x: 4, y: 0, turn: 'south' }, keepers: { x: 14, y: 0, turn: 'south' }, control: null, pieces: [], paths: [], lanes: [], ride: null, jeepGate: null, pens: [] }
  ;(LAND as Record<HeartId, unknown>)[id] = { stream: true, pools: [1, 2], woods: [3, 4], ridges: [1, 2] }
  ;(WISHES as Record<HeartId, unknown>)[id] = []
}
if (process.argv.includes('--five')) withFive()
