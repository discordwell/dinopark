/**
 * What stands in a place by day that is looked for by what it is (R445): the resorts, the houses of an area's heart, the keepers' yards, the guards' stations, the command center, the halt on its
 * road, the rides. Read from the place as he left it and from nothing of the night. The sheet writes the names (src/game/paper/areaSheet.ts), and only those: what a house, a silo or a yard is, its
 * picture says (the coordinating session, 2026-12-27).
 */
import type { PaperDay } from '../../contract/paper.ts'
import { RESORT_NAMES } from '../areas/resortNames.ts'
import { heartOf, NURSERY } from '../data/areas.ts'
import { BUILDING_SIDE, type BuildingKind } from '../data/frontBack.ts'
import { LINE } from '../data/gondola.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { linesHere, xOf, yOf, type FbPark } from '../frontback/park.ts'
import type { Vec2 } from '../geom/vec2.ts'

export interface DayThing {
  readonly key: string
  readonly kind: BuildingKind | 'halt' | 'heart' | 'resort' | 'nursery' | 'gondola' | 'coaster'
  /** What the sheet writes by it: what he has named, and the command center. */
  readonly name: string | null
  /** Its north-west corner, its size on the ground, and how high it stands, metres. */
  readonly at: Vec2
  readonly size: Vec2
  readonly high: number
}

/** Metres they stand high by day. */
const HIGH: Readonly<Record<BuildingKind, number>> = { visitorCenter: 22, lab: 16, yard: 16, station: 24, control: 20, shelter: 16 }
/** A resort has a name from the first (resortNames.ts); on the sheet it is a name once he has given it one of his own. */
const hisOwn = (name: string | undefined): string | null => (name === undefined || RESORT_NAMES.some((n) => name === n || name.startsWith(`${n} `)) ? null : name)

/** The ground of a day: its site, whichever it is. */
export const siteOf = (day: PaperDay): FbPark => ('zoo' in day ? day.zoo : day.area.site)

export function dayThings(day: PaperDay): readonly DayThing[] {
  const site = siteOf(day), area = 'zoo' in day ? null : day.area, side = BUILDING_SIDE * M, square = { x: side, z: side }
  const cell = (x: number, y: number): Vec2 => ({ x: x * M, z: y * M }), corner = (c: number): Vec2 => cell(xOf(c), yOf(c))
  return [
    ...site.buildings.map((b): DayThing => {
      const halt = b.kind === 'visitorCenter' && area !== null && area.id !== 'landing'
      return { key: `building:${b.id}`, kind: halt ? 'halt' : b.kind, name: b.kind === 'control' ? 'Command center' : null, at: corner(b.corner), size: square, high: halt ? 12 : HIGH[b.kind] }
    }),
    ...(area === null ? [] : [
      ...heartOf(area).pieces.map((p): DayThing => ({ key: `piece:${p.key}`, kind: 'heart', name: p.what === 'hotel' ? hisOwn(area.resorts.find((r) => r.given)?.name) : null, at: cell(p.x, p.y), size: { x: p.w * M, z: p.d * M }, high: Math.max(0, p.highM) })),
      ...area.resorts.filter((r) => !r.given).map((r): DayThing => ({ key: `resort:${r.id}`, kind: 'resort', name: hisOwn(r.name), at: corner(r.corner), size: { x: r.side * M, z: r.side * M }, high: 34 })),
      ...(area.nursery ? [{ key: 'nursery', kind: 'nursery', name: null, at: corner(area.nursery.corner), size: { x: NURSERY.side * M, z: NURSERY.side * M }, high: 20 } satisfies DayThing] : []),
    ]),
    ...linesHere(site).flatMap((l) => l.posts.flatMap((p) => (p.what === 'station' && !p.at ? [p.corner] : [])).map((c, i): DayThing => ({ key: `gondola:${l.id}:${i}`, kind: 'gondola', name: i === 0 ? l.name : null, at: corner(c), size: { x: LINE.side * M, z: LINE.side * M }, high: 14 }))),
    ...(site.coasters ?? []).map((c): DayThing => ({ key: `coaster:${c.id}`, kind: 'coaster', name: c.name, at: corner(c.station.corner), size: square, high: 14 })),
  ]
}
