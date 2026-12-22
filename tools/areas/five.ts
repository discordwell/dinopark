// Two more areas for sale with nothing ready-built in them but a halt and a keepers' yard, for measuring what an island of
// five leaves room for while the hearts themselves are being built. `--five` in table.ts and trace.ts; no page reads this.
import { AREAS, HEART, HEARTS, LAND, WISHES, type HeartId, type HeartSpec } from '../../src/core/data/areas.ts'

export function withFive(prices: readonly [number, number] = [38, 52]): void {
  const heart: HeartSpec = { halt: { x: 4, y: 0, turn: 'south' }, keepers: { x: 14, y: 0, turn: 'south' }, control: null, pieces: [], paths: [], lanes: [], ride: null, jeepGate: null, pens: [] }
  ;(['aviary', 'hatchery'] as const).forEach((id, i) => {
    const h = id as unknown as HeartId
    ;(AREAS.find((a) => a.id === id) as { priceM: number | null }).priceM = prices[i]!
    ;(HEARTS as HeartId[]).push(h)
    ;(HEART as Record<HeartId, HeartSpec>)[h] = heart
    ;(LAND as Record<HeartId, unknown>)[h] = { stream: i === 1, pools: [1, 2], woods: [3, 4], ridges: [1, 2] }
    ;(WISHES as Record<HeartId, unknown>)[h] = []
  })
}
if (process.argv.includes('--five')) withFive()
