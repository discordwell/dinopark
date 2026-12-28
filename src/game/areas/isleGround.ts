/**
 * The one ground the whole island is printed on by day (R449; looks/brochure/fields.ts isleFields): the seed's own, and on his zones what their sites have. Whoever draws an area binds it
 * once and says where the area's corner lies (`ground(area)`): then wild land and zones side by side are one print, however many of them are drawn in a frame.
 */
import { isleFields, lookStock } from '../../assets/looks/brochure/index.ts'
import { landOf, zonesOn, type Area } from '../../core/areas/state.ts'
import { areaSpec, SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { SQUARE_CELLS, squareAt } from '../../core/data/squares.ts'
import { W } from '../../core/frontback/park.ts'
import { DEEP, WIDE, groundOf } from '../../core/squares/ground.ts'

export function createIsleGround(seed: number): {
  /** The island as these areas have it, bound for whatever is drawn next. */
  bind(areas: readonly Area[]): void
  /** The world's origin lies on this area's corner now; null: on the island's own. */
  on(id: HeartId | null): void
  dispose(): void
} {
  const stock = lookStock('builder'), ground = groundOf(seed)
  let made: { readonly of: readonly unknown[]; readonly field: ReturnType<typeof isleFields> } | null = null
  return {
    bind(areas) {
      const of = areas.flatMap((a) => [a.id, a.site.terrain, a.squares])
      if (made === null || made.of.length !== of.length || of.some((o, i) => o !== made!.of[i])) {
        const zones = zonesOn({ areas }), whose = new Map(zones.flatMap((z, i) => z.squares.map((q) => [q, i] as const)))
        const at = (x: number, y: number): number => squareAt(Math.floor(x / SQUARE_CELLS), Math.floor(y / SQUARE_CELLS))
        const field = isleFields(WIDE, DEEP, (x, y) => {
          const i = whose.get(at(x, y))
          if (i === undefined || areas[i]!.squares !== undefined) return ground.squares[at(x, y)] ?? null
          const land = landOf(areas[i]!)
          return land === 'cliff' ? 'high' : land
        }, (x, y) => {
          const i = whose.get(at(x, y))
          if (i === undefined) return ground.cells[y * WIDE + x]!
          const s = areaSpec(areas[i]!.id), cell = SQUARE_M / SQUARE_CELLS
          return areas[i]!.site.terrain[(y - s.z / cell) * W + (x - s.x / cell)]!
        })
        made = { of, field }
      }
      stock.setGround(made.field)
    },
    on(id) { const s = id === null ? { x: 0, z: 0 } : areaSpec(id); stock.setOrigin(s.x, s.z) },
    dispose() { stock.setOrigin(0, 0) },
  }
}
