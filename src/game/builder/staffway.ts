/**
 * The keepers' tunnels on the plan: which squares of the staff paths run below, where their doors and mouths stand, and what of today's road on the
 * ground stays (looks/brochure/staffway has the pieces). On trial behind the address (2026-12-29): `?tunnel=a` or `?tunnel=b` draws every staff path
 * as a tunnel, `?tunnel=a.12.15` leaves pens 12 and 15 their back area on the ground. Without it nothing here is asked. Drawn only: no rule reads it.
 */
import { STAFFWAY_LOOKS, doorVariant, mouthVariant, runVariant, type Door, type Lit, type Mouth, type Run, type StaffwayLook } from '../../assets/looks/brochure/staffway/index.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { Disc, EntityView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, TURNS, doorOf, isLane, penEnds, xOf, yOf, type FbBuilding, type FbPark, type FbPen, type Turn } from '../../core/frontback/park.ts'
import { joinMask } from '../../core/frontback/meadow.ts'

interface Asked { readonly look: StaffwayLook; /** The pens that keep their back area on the ground. */ readonly road: ReadonlySet<number> }
let asked: Asked | null = null
export function chooseStaffway(word: string | null): void {
  const [look, ...road] = word?.split('.') ?? []
  asked = STAFFWAY_LOOKS.includes(look as StaffwayLook) ? { look: look as StaffwayLook, road: new Set(road.map(Number)) } : null
}
/** The look the tunnels have; null: the staff paths are roads. */
export const staffwayLook = (): StaffwayLook | null => asked?.look ?? null
/** Whether a pen is served from below. */
export const fromBelow = (pen: number): boolean => asked !== null && !asked.road.has(pen)

/** Metres from a pen's fence in to the middle of its keepers' door. */
export const DOOR_IN = 4.6
const TO: Readonly<Record<Turn, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }
/** The day looks from the south-east: what has a front turns it to the south or to the east. */
const SOUTH = 0, EAST = Math.PI / 2

const middle = (c: number): { x: number; z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
const entity = (key: string, asset: AssetName, x: number, z: number, facing: number, variant: number, tint: EntityView['tint'], y = 0): EntityView => ({ key, asset, at: { x, y, z }, facing, clip: null, clipTime: 0, scale: 1, length: null, tint, variant })

/** The door of a pen whose back is to `side`: its middle, the way it faces, and where the tunnel comes from. `gate`: the middle of that side's bay. */
export function doorAt(side: Turn, gate: { readonly x: number; readonly z: number }): { readonly x: number; readonly z: number; readonly facing: number; readonly from: Door['from'] } {
  const [dx, dz] = TO[side], at = { x: gate.x - dx * DOOR_IN, z: gate.z - dz * DOOR_IN }
  return { ...at, ...({ north: { facing: SOUTH, from: 'behind' }, west: { facing: EAST, from: 'behind' }, south: { facing: EAST, from: 'left' }, east: { facing: SOUTH, from: 'right' } } as const)[side] }
}
/** A pen's door in place of its gate at the back. */
export function doorEntity(key: string, side: Turn, gate: { readonly x: number; readonly z: number }, tint: EntityView['tint'] = 'none', lit: Lit = 'still'): EntityView {
  const d = doorAt(side, gate)
  return entity(key, 'staff.door', d.x, d.z, d.facing, doorVariant(asked!.look, { from: d.from, lit }), tint)
}

/** One square of it, by the sides it goes on to (1 north, 2 east, 4 south, 8 west): one of six pieces, turned. */
export function runEntity(cell: number, mask: number, over: Run['over'], lit: Lit = 'still', tint: EntityView['tint'] = 'none'): EntityView {
  let joins = mask, turn = 0
  while (![0, 1, 3, 5, 7, 15].includes(joins)) { joins = (joins >> 1) | ((joins & 1) << 3); turn++ }
  const { x, z } = middle(cell)
  return entity(`tunnel:${cell}:${mask}:${over}:${lit}`, 'staff.tunnel', x, z, (-turn * Math.PI) / 2, runVariant(asked!.look, { joins: joins as Run['joins'], over, lit }), tint)
}

/** Whoever goes down here: a yard's and the laboratory's keepers with their cart. The other houses of the works have a door of their own. */
const CARTS = (b: Pick<FbBuilding, 'kind'>): boolean => b.kind === 'yard' || b.kind === 'lab'
function mouthEntity(b: FbBuilding, cell: number): EntityView {
  const { x, z } = middle(cell), look = asked!.look
  if (!CARTS(b)) return entity(`mouth:${b.id}`, 'staff.door', x, z, b.turn === 'west' || b.turn === 'south' ? EAST : SOUTH, doorVariant(look, { from: 'behind', lit: 'still' }), 'none')
  // The house lies behind its door's square: to the south of one that opens north, and so on round.
  const at = ({ north: [SOUTH, 'front'], west: [EAST, 'front'], south: [EAST, 'right'], east: [SOUTH, 'left'] } as const satisfies Record<Turn, readonly [number, Mouth['yard']]>)[b.turn]
  return entity(`mouth:${b.id}`, 'staff.mouth', x, z, at[0], mouthVariant(look, { yard: at[1], lit: 'still' }), 'none')
}

/** The lane squares from a pen's back to the house that feeds it, its own first. */
function wayOf(park: FbPark, pen: FbPen): number[] {
  const out: number[] = []
  for (let c = penEnds(pen).back; c >= 0 && isLane(park.kind[c]!) && out.length < park.kind.length; c = park.laneParent[c]!) out.push(c)
  return out
}
export interface Laid {
  /** The tunnels, their mouths, and no doors: a pen has its own. */
  readonly pieces: readonly EntityView[]
  /** The squares that stay a road on the ground. */
  readonly road: ReadonlySet<number>
}
/** The staff paths of a park as they are drawn; null: all of them are roads. */
export function staffwayOf(park: FbPark, shown: (cell: number) => boolean = () => true): Laid | null {
  if (!asked) return null
  const road = new Set(park.pens.filter((p) => !fromBelow(p.id)).flatMap((p) => wayOf(park, p)))
  const below = (c: number): boolean => isLane(park.kind[c]!) && shown(c) && !road.has(c)
  const mouths = new Map<number, FbBuilding>(), into = new Map<number, number>()
  for (const b of park.buildings) if (b.kind !== 'visitorCenter') { const door = doorOf(b); if (door >= 0 && below(door)) mouths.set(door, b) }
  for (const p of park.pens) { const { back } = penEnds(p); if (back >= 0 && below(back)) into.set(back, (into.get(back) ?? 0) | (1 << TURNS.indexOf(p.turn))) }
  const pieces: EntityView[] = []
  for (let c = 0; c < park.kind.length; c++) {
    if (!below(c)) continue
    const house = mouths.get(c), mask = joinMask(c, below) | (into.get(c) ?? 0)
    pieces.push(runEntity(c, mask, house && CARTS(house) ? 'mouth' : park.kind[c] === KIND.under ? 'walk' : park.terrain[c] === 'water' ? 'water' : 'grass'))
    if (house) pieces.push(mouthEntity(house, c))
  }
  return { pieces, road }
}

/** What grows over a tunnel by itself keeps off the middle of it, where its gratings are, and off a mouth. */
const BARE = { every: 4, r: 2.7, mouth: 12 } as const
export function bareOver(park: FbPark): { readonly grown: readonly number[]; readonly bare: readonly Disc[] } {
  const laid = staffwayOf(park)
  if (!laid) return { grown: [], bare: [] }
  const grown: number[] = [], bare: Disc[] = []
  const below = (c: number): boolean => isLane(park.kind[c]!) && !laid.road.has(c)
  for (let c = 0; c < park.kind.length; c++) {
    if (park.kind[c] !== KIND.lane || laid.road.has(c)) continue
    if (park.terrain[c] === 'open') grown.push(c)
    const { x, z } = middle(c)
    bare.push({ x, z, r: BARE.r })
    TURNS.forEach((t, i) => { if (joinMask(c, below) & (1 << i)) for (let d = BARE.every; d <= M / 2; d += BARE.every) bare.push({ x: x + TO[t][0] * d, z: z + TO[t][1] * d, r: BARE.r }) })
  }
  for (const e of laid.pieces) if (e.key.startsWith('mouth:')) bare.push({ x: e.at.x, z: e.at.z, r: BARE.mouth })
  return { grown, bare }
}
