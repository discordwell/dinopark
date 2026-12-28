/**
 * An area as the day draws it: the zoo's own drawing of its site (builder/fbScene.ts), less what belongs to the suburb,
 * and what the area has that the zoo had not: its heart's pieces, the resorts, the ranges' fences and gates, the loop.
 * Drawn only: every rule is the core's.
 */
import type { AreaPiece, AreaVariant } from '../../assets/looks/brochure/areas/hearts.ts'
import type { NameBoard } from '../../assets/looks/brochure/areas/nameBoard.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { NURSERY, heartOf, type Hearted, type HeartId } from '../../core/data/areas.ts'
import { BLOCK, SQUARE_CELLS } from '../../core/data/squares.ts'
import { inBlock, squareOfCell } from '../../core/squares/zones.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { beside } from '../../core/areas/range.ts'
import { rideGates } from '../../core/areas/ride.ts'
import { groundOf } from '../../core/areas/site.ts'
import type { Area, Crate, Nursery } from '../../core/areas/state.ts'
import { W, cellOf, xOf, yOf, type FbGround, type Turn } from '../../core/frontback/park.ts'
import { clearOfRides } from '../builder/clearOfRides.ts'
import { buildingEntities, fbEntities } from '../builder/fbScene.ts'

/** A piece of art's areas/ in an area, in the site's metres. */
export interface PlacedPiece {
  readonly key: string
  readonly name: AreaPiece
  readonly variant: AreaVariant
  readonly x: number
  readonly z: number
  readonly turn: number
  readonly scale: number
}

/** The yaw that turns a piece's front (+Z) to the side it faces. */
export const YAW: Readonly<Record<Turn, number>> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }
export const mid = (c: number): { x: number; z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })

const entity = (key: string, asset: EntityView['asset'], x: number, z: number, extra: Partial<EntityView> = {}): EntityView => ({
  key, asset, at: { x, y: 0, z }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...extra,
})

export const cratesAt = (id: HeartId, crates: readonly Crate[]): Crate[] => crates.filter((c) => (c.at ?? 'landing') === id)

/** Where each stands: the zoo's animals wait by the plane, and one crated up in another area beside its road until it is sent for. */
export const crateStands = (area: Hearted, crates: readonly Crate[]): readonly { readonly crate: Crate; readonly x: number; readonly z: number }[] => {
  const { id } = area, { halt } = heartOf(area), east = halt.turn === 'east' || halt.turn === 'west'
  return cratesAt(id, crates).slice(0, 11).map((crate, i) => ({ crate, ...(id === 'landing' ? { x: 2.72 * M, z: (4.1 + i * 1.12) * M } : { x: (halt.x + (halt.turn === 'west' ? 1.4 - i * 1.1 : (east ? 0.6 : 3) + i * 1.1)) * M, z: (halt.y + (east ? 2.7 : 0.6)) * M }) }))
}

/** The heart's pieces, the resorts and the gates. `full`: the beds are taken (the resorts' lights and parasols); `board`: what is painted over the nursery's door (breedBoard.ts). */
export function areaPieces(area: Area, full: boolean, crates: readonly Crate[] = [], board: NameBoard | null = null): PlacedPiece[] {
  const h = heartOf(area), over = board ? { board } : {}
  // The gorge is under the ground, and drawn with the cliffs (cliffs.ts).
  const out: PlacedPiece[] = h.pieces.flatMap((p) => p.what === 'gorge' ? [] : [{
    key: `piece:${p.key}`, name: p.what, variant: p.what === 'hotel' ? { full, ...signed(area.resorts.find((r) => r.given)?.name) } : p.what === 'incubator' ? over : {},
    x: (p.x + p.w / 2) * M, z: (p.y + p.d / 2) * M, turn: p.what === 'strip' || p.what === 'rideYard' || p.what === 'jeepYard' ? 0 : YAW[p.turn], scale: 1,
  }])
  if (area.id !== 'landing') out.push({ key: 'halt', name: 'halt', variant: {}, x: (h.halt.x + 1) * M, z: (h.halt.y + 1) * M, turn: YAW[h.halt.turn], scale: 1 })
  for (const r of area.resorts) if (!r.given) out.push(resortPiece(r, `resort:${r.id}`, full))
  if (area.nursery) out.push({ ...nurseryPiece(area.nursery, 'ownNursery'), variant: over })
  for (const { crate: c, x, z } of crateStands(area, crates)) out.push({ key: `crate:${c.key}`, name: 'crate', variant: { name: c.name, ...(c.wood ? { wood: c.wood } : {}) }, turn: Math.PI / 2, scale: 0.92, x, z })
  const gates = rideGates(area)
  if (gates) for (const [c, home] of [[gates.out, false], [gates.home, true]] as const) out.push({ key: `ride:${home}`, name: 'rideGate', variant: { home }, x: mid(c).x, z: yOf(c) * M + 2, turn: 0, scale: 1 })
  if (h.jeepGate) {
    const [x, y] = h.jeepGate[0]!
    out.push({ key: 'jeepGate', name: 'jeepGate', variant: {}, x: (x + h.jeepGate.length / 2) * M, z: y * M + 1, turn: 0, scale: 1 })
  }
  return out
}

/** Its name on the sign over its roof, where it has one (D363). */
const signed = (name: string | undefined): Pick<AreaVariant, 'name'> => (name === undefined ? {} : { name })
export const resortPiece = (r: { readonly corner: number; readonly side: number; readonly turn: Turn; readonly name?: string }, key: string, full = false): PlacedPiece =>
  ({ key, name: 'resort', variant: { full, ...signed(r.name) }, x: (xOf(r.corner) + r.side / 2) * M, z: (yOf(r.corner) + r.side / 2) * M, turn: YAW[r.turn], scale: 0.97 })

export const nurseryPiece = (n: Pick<Nursery, 'corner' | 'turn'>, key: string): PlacedPiece =>
  ({ key, name: 'lampHouse', variant: {}, x: (xOf(n.corner) + NURSERY.side / 2) * M, z: (yOf(n.corner) + NURSERY.side / 2) * M, turn: YAW[n.turn], scale: 0.97 })

/** What the suburb's zoo has at its gate and an island's area has not. */
const LEFT_OUT = (key: string): boolean => key === 'containment' || key.startsWith('ground:') || key === 'building:visitorCenter' || key === 'building:lab'

/** What of a site is on his squares (R449), whose ground is laid square by square: the rest of the block is the island's to draw, or another zone's. */
function onHisSquares(id: HeartId, squares: readonly number[], all: readonly EntityView[]): EntityView[] {
  const his = new Set(inBlock(id, squares)), side = SQUARE_CELLS * M, inside = (x: number, z: number): boolean => his.has(squareOfCell(Math.floor(x / M), Math.floor(z / M)))
  return all.flatMap((e): EntityView[] => (e.key === 'ground'
    ? [...his].map((k) => ({ ...e, key: `ground${k}`, at: { x: ((k % BLOCK.w) + 0.5) * side, y: e.at.y, z: (Math.floor(k / BLOCK.w) + 0.5) * side }, length: side, scale: side / assetSpec('ground.park').size[2] }))
    : inside(e.at.x, e.at.z) || inside(e.at.x - 1, e.at.z - 1) ? [e] : []))
}

/** The site's entities: the zoo's own drawing, the keepers' yard as a yard, and each range's fence. */
export function areaEntities(area: Area, skip = -1): EntityView[] {
  const all = fbEntities(area.site, skip).filter((e) => !LEFT_OUT(e.key)), out = area.squares === undefined ? all : onHisSquares(area.id, area.squares, all)
  for (const b of area.site.buildings) {
    if (b.kind === 'lab') out.push(...buildingEntities({ ...b, kind: 'yard' }))
    if (b.kind === 'visitorCenter' && area.id === 'landing') out.push(...buildingEntities(b).map((e) => ({ ...e, key: 'arrivals' })))
  }
  for (const r of area.ranges) out.push(...rangeFence(groundOf(area, r.id)!, area))
  // The gates; the trees once more where they stand on a bank (areaStage.ts).
  return [...clearOfRides(out, area.site)]
}

/** A range's fence: a run of wire on each side a cell of it shares with none of its own, and the gate guests look from. */
export function rangeFence(g: Pick<FbGround, 'id' | 'cells' | 'front'>, area: Hearted, tint: EntityView['tint'] = 'none'): EntityView[] {
  const own = new Set(g.cells)
  const jeeps = new Set((heartOf(area).jeepGate ?? []).map(([x, y]) => cellOf(x, y)))
  const bay = assetSpec('fence.wire').size[0]
  const out: EntityView[] = []
  const sides = [
    { n: -W, dx: 0, dz: -0.5, facing: Math.PI, name: 'n' }, { n: W, dx: 0, dz: 0.5, facing: 0, name: 's' },
    { n: -1, dx: -0.5, dz: 0, facing: -Math.PI / 2, name: 'w' }, { n: 1, dx: 0.5, dz: 0, facing: Math.PI / 2, name: 'e' },
  ] as const
  for (const c of g.cells) {
    const at = mid(c), near = new Set(beside(c))
    for (const s of sides) {
      if (near.has(c + s.n) && own.has(c + s.n)) continue
      // The jeeps' gate stands open in the fence above it.
      if (s.name === 'n' && jeeps.has(c)) continue
      const x = at.x + s.dx * M, z = at.z + s.dz * M, key = `range:${g.id}:${c}:${s.name}`
      if (near.has(c + s.n) && c + s.n === g.front) {
        const along = s.dx === 0 ? [1, 0] as const : [0, 1] as const
        out.push(entity(`${key}:a`, 'fence.wire', x - along[0] * bay, z - along[1] * bay, { facing: s.facing, length: (M - bay) / 2, tint }))
        out.push(entity(`${key}:b`, 'fence.wire', x + along[0] * bay, z + along[1] * bay, { facing: s.facing, length: (M - bay) / 2, tint }))
        out.push(entity(`${key}:gate`, 'gate.pen', x, z, { facing: s.facing, clip: 'closed', variant: FB_VIEW.bareLintel + (g.id % 99) + 1, tint }))
        out.push(entity(`${key}:deck`, 'platform.viewing', mid(g.front).x, mid(g.front).z, { facing: s.facing + Math.PI, scale: 0.8, tint }))
        continue
      }
      out.push(entity(key, 'fence.wire', x, z, { facing: s.facing, length: M, tint }))
    }
  }
  return out
}

/** The riders' line in the site's metres, its ends run up into the yard. */
export function rideLine(line: readonly number[], home: boolean): (readonly [number, number])[] {
  const at = line.map((c) => { const p = mid(c); return [p.x, p.z] as const })
  const first = at[0]!, last = at[at.length - 1]!
  return [[first[0], first[1] - 20], ...at, ...(home ? [[last[0], last[1] - 20] as const] : [])]
}
