/**
 * What stands in an area by day that has a name of its own or is looked for by what it is (R445): his resorts, the houses of its heart, the
 * keepers' yards, the guards' stations, the command center, the halt on its road, his rides. Read from the area as he left it and from
 * nothing of the night: the sheet writes these names (src/game/paper/slantedSheet.ts), and the night is held against them (nightMatches.ts).
 */
import type { PaperDay } from '../../contract/paper.ts'
import { HEART, NURSERY } from '../data/areas.ts'
import { BUILDING_SIDE, type BuildingKind } from '../data/frontBack.ts'
import { LINE } from '../data/gondola.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { xOf, yOf } from '../frontback/park.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { HEART_NAMES } from './heartNames.ts'

export interface DayThing {
  readonly key: string
  readonly kind: BuildingKind | 'halt' | 'heart' | 'resort' | 'nursery' | 'gondola' | 'coaster'
  /** What the sheet calls it; none where it is plain what it is. */
  readonly name: string | null
  /** Its north-west corner, its size on the ground, and how high it stands, metres. */
  readonly at: Vec2
  readonly size: Vec2
  readonly high: number
}

const NAMES: Readonly<Record<BuildingKind, string>> = { visitorCenter: 'Arrivals', lab: "Keepers' yard", yard: "Keepers' yard", station: 'Guards', control: 'Command center', shelter: 'Shelter' }
/** Metres they stand high by day. */
const HIGH: Readonly<Record<BuildingKind, number>> = { visitorCenter: 22, lab: 16, yard: 16, station: 24, control: 20, shelter: 16 }

export function dayThings({ area }: PaperDay): readonly DayThing[] {
  const { site } = area, heart = HEART[area.id], side = BUILDING_SIDE * M
  const cell = (x: number, y: number): Vec2 => ({ x: x * M, z: y * M }), corner = (c: number): Vec2 => cell(xOf(c), yOf(c))
  return [
    ...site.buildings.map((b): DayThing => {
      const halt = b.kind === 'visitorCenter' && area.id !== 'landing'
      return { key: `building:${b.id}`, kind: halt ? 'halt' : b.kind, name: halt ? 'Road' : NAMES[b.kind], at: corner(b.corner), size: { x: side, z: side }, high: halt ? 12 : HIGH[b.kind] }
    }),
    // The hotel is one of his resorts, and has the name he gave that.
    ...heart.pieces.map((p): DayThing => ({ key: `piece:${p.key}`, kind: 'heart', name: (p.what === 'hotel' ? area.resorts.find((r) => r.given)?.name : undefined) ?? HEART_NAMES[p.what] ?? null, at: cell(p.x, p.y), size: { x: p.w * M, z: p.d * M }, high: Math.max(0, p.highM) })),
    ...area.resorts.filter((r) => !r.given).map((r): DayThing => ({ key: `resort:${r.id}`, kind: 'resort', name: r.name ?? 'Resort', at: corner(r.corner), size: { x: r.side * M, z: r.side * M }, high: 34 })),
    ...(area.nursery ? [{ key: 'nursery', kind: 'nursery', name: 'Nursery', at: corner(area.nursery.corner), size: { x: NURSERY.side * M, z: NURSERY.side * M }, high: 20 } satisfies DayThing] : []),
    ...(site.lines ?? []).flatMap((l) => l.posts.flatMap((p) => (p.what === 'station' ? [p.corner] : [])).slice(0, 1).map((c): DayThing => ({ key: `gondola:${l.id}`, kind: 'gondola', name: l.name, at: corner(c), size: { x: LINE.side * M, z: LINE.side * M }, high: 14 }))),
    ...(site.coasters ?? []).map((c): DayThing => ({ key: `coaster:${c.id}`, kind: 'coaster', name: c.name, at: corner(c.station.corner), size: { x: side, z: side }, high: 14 })),
  ]
}
