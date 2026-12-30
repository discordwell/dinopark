/**
 * What of the keepers' tunnels is on the ground: where their doors and arches stand, a grate here and there, and the rails all round a pen (looks/brochure/staffway has the pieces). What runs below and
 * what is a back area on the ground the rules say (core/frontback/staffWay.ts). The ground over a tunnel is any ground (R465); the tunnels themselves are underground.ts's.
 */
import { DEEP, door as doorPiece, doorOf as doorIs, doorVariant, grate, mouth as mouthPiece, mouthOf, mouthVariant, shinesOf, type Door, type Mouth, type Quarter, type Shine } from '../../assets/looks/brochure/staffway/index.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { Disc, EntityView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, TURNS, W, doorOf, doorSquare, isLane, isPath, sideSquares, xOf, yOf, type FbBuilding, type FbPark, type FbPen, type Turn } from '../../core/frontback/park.ts'
import { growthOf } from '../../core/frontback/growth.ts'
import { joinMask } from '../../core/frontback/meadow.ts'
import { sidesOf } from '../../core/frontback/rules.ts'
import { DOOR_IN, TO, openToSky } from '../../core/frontback/staffWay.ts'
import { hasMouth, isBelow } from '../../core/frontback/ways.ts'
import { createRng } from '../../core/rng.ts'

/** Whether a pen is served from below. */
export const fromBelow = (pen: Pick<FbPen, 'tunnel'>): boolean => pen.tunnel === true

/** The day looks from the south-east: what has a front turns it to the south or to the east. */
const SOUTH = 0, EAST = Math.PI / 2
/** The quarters a thing lies turned that faces so. */
const quarters = (facing: number): Quarter => ((((Math.round((-facing * 2) / Math.PI) % 4) + 4) % 4) as Quarter)

const across = (t: Turn): Turn => TURNS[(TURNS.indexOf(t) + 2) % 4]!
const middle = (c: number): { x: number; z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
const entity = (key: string, asset: AssetName, x: number, z: number, facing: number, variant: number, tint: EntityView['tint'], y = 0): EntityView => ({ key, asset, at: { x, y, z }, facing, clip: null, clipTime: 0, scale: 1, length: null, tint, variant })

/** The door of a pen whose back is to `side`: its middle, the way it faces, and where the tunnel comes from. `gate`: the middle of that side's bay. */
export function doorAt(side: Turn, gate: { readonly x: number; readonly z: number }): { readonly x: number; readonly z: number; readonly facing: number; readonly from: Door['from'] } {
  const [dx, dz] = TO[side], at = { x: gate.x - dx * DOOR_IN, z: gate.z - dz * DOOR_IN }
  return { ...at, ...({ north: { facing: SOUTH, from: 'behind' }, west: { facing: EAST, from: 'behind' }, south: { facing: EAST, from: 'left' }, east: { facing: SOUTH, from: 'right' } } as const)[side] }
}
/** A pen's door in place of its gate at the back. */
export function doorEntity(key: string, side: Turn, gate: { readonly x: number; readonly z: number }, tint: EntityView['tint'] = 'none'): EntityView {
  const d = doorAt(side, gate)
  return entity(key, 'staff.door', d.x, d.z, d.facing, doorVariant({ from: d.from, turn: quarters(d.facing) }), tint)
}

/** What stands before a house whose keepers go below: the arch of a yard, or a door. */
export function mouthEntity(b: FbBuilding, cell: number): EntityView {
  const { x, z } = middle(cell)
  // The other houses of the works have a door of their own.
  if (!hasMouth(b)) { const facing = b.turn === 'west' || b.turn === 'south' ? EAST : SOUTH; return entity(`mouth:${b.id}`, 'staff.door', x, z, facing, doorVariant({ from: 'behind', turn: quarters(facing) }), 'none') }
  // The house lies behind its door's square: to the south of one that opens north, and so on round.
  const at = ({ north: [SOUTH, 'front'], west: [EAST, 'front'], south: [EAST, 'right'], east: [SOUTH, 'left'] } as const satisfies Record<Turn, readonly [number, Mouth['yard']]>)[b.turn]
  return entity(`mouth:${b.id}`, 'staff.mouth', x, z, at[0], mouthVariant({ yard: at[1], turn: quarters(at[0]) }), 'none')
}

/**
 * Where a grate lies in the grass over a tunnel (the owner, 2026-12-30: "maybe instead of a skylight it's a grate"): about one in five of the squares on which nothing stands, at uneven distances; one at
 * the least on a stretch of three or more, and none on a shorter one. Where something is built it is gone, or lies at the next place that is free. Nobody pays for it and it stops nothing.
 */
const GRATE = { every: 5, least: 3, apart: 2, off: 7 } as const
const grated = new WeakMap<FbPark, readonly EntityView[]>()
export function grates(park: FbPark): readonly EntityView[] {
  let out = grated.get(park)
  if (out) return out
  const grown = new Set(growthOf(park).map((g) => g.cell)), free = (c: number): boolean => openToSky(park, c) && park.terrain[c] === 'open' && !grown.has(c), seen = new Set<number>(), all: EntityView[] = []
  const beside = (c: number): number[] => TURNS.map((t) => c + TO[t][0] + TO[t][1] * W), rng = createRng(park.mapSeed), roll = (c: number, k: string): number => rng.fork(`grate:${k}:${c}`).next()
  for (let c = 0; park.below && c < park.kind.length; c++) {
    if (seen.has(c) || !free(c)) continue
    const stretch = [c]
    seen.add(c)
    for (const at of stretch) for (const n of beside(at)) if (n >= 0 && n < park.kind.length && !seen.has(n) && free(n)) { seen.add(n); stretch.push(n) }
    if (stretch.length < GRATE.least) continue
    const lies: number[] = [], far = (a: number, b: number): number => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b))
    for (const at of [...stretch].sort((a, b) => roll(a, 'first') - roll(b, 'first'))) if (lies.length < Math.max(1, Math.round(stretch.length / GRATE.every)) && lies.every((o) => far(o, at) > GRATE.apart)) lies.push(at)
    for (const at of lies) {
      // Along the tunnel, off the middle of its square.
      const mask = joinMask(at, (n) => isBelow(park, n)), { x, z } = middle(at), by = (roll(at, 'off') - 0.5) * 2 * GRATE.off, along = (mask & 10) === 0
      all.push(entity(`grate:${at}`, 'staff.grate', x + (along || (mask & 5) !== 0 ? 0 : by), z + (along ? by : 0), along ? 0 : Math.PI / 2, 0, 'none'))
    }
  }
  grated.set(park, (out = all))
  return out
}

/** The squares before a door from below on which nothing of a back area lies but that door's own. */
function mouthsAlone(park: FbPark): ReadonlySet<number> {
  return new Set(park.buildings.flatMap((b) => { const door = b.kind === 'visitorCenter' ? -1 : doorOf(b); return door >= 0 && isBelow(park, door) && joinMask(door, (n) => isLane(park.kind[n]!)) === 0 ? [door] : [] }))
}
export interface Laid {
  /** The arches and doors before houses, and the grates: a pen has its door by itself. */
  readonly pieces: readonly EntityView[]
  /** The squares that stay a road on the ground. */
  readonly road: ReadonlySet<number>
}
/** The staff paths of a park as they are drawn; null: all of them are back areas on the ground. */
export function staffwayOf(park: FbPark, shown: (cell: number) => boolean = () => true): Laid | null {
  if (!park.below) return null
  const alone = mouthsAlone(park), road = new Set(Array.from(park.kind, (k, c) => (isLane(k) && !alone.has(c) ? c : -1)).filter((c) => c >= 0)), pieces: EntityView[] = []
  for (const b of park.buildings) if (b.kind !== 'visitorCenter' && (b.tunnel || hasMouth(b))) { const door = doorOf(b); if (door >= 0 && isBelow(park, door) && shown(door)) pieces.push(mouthEntity(b, door)) }
  return { pieces: [...pieces, ...grates(park)], road }
}

/** The middle of the bay in a pen's fence that its back is at. */
export function gateOf(p: FbPen): { x: number; z: number } {
  const { x, z } = middle(doorSquare(p)), [dx, dz] = TO[across(p.turn)]
  return { x: x + (dx * M) / 2, z: z + (dz * M) / 2 }
}
/** Metres from a door and from a mouth's arch within which keepers are seen above the ground; between them they are below. */
const SEEN = { door: 9, mouth: 5 } as const
const above = new WeakMap<FbPark, readonly Disc[]>()
/** Whether whoever goes by the staff paths is above the ground at a place. */
export function seenThere(park: FbPark, x: number, z: number): boolean {
  if (!park.below) return true
  let at = above.get(park)
  if (!at) above.set(park, (at = [
    ...Array.from(park.kind).flatMap((k, c) => (isLane(k) ? [{ ...middle(c), r: M }] : [])),
    ...park.pens.flatMap((p) => { if (!fromBelow(p)) return []; const { x, z } = doorstep(p); return [{ x, z, r: SEEN.door }] }),
    ...park.buildings.filter((b) => b.kind !== 'visitorCenter' && doorOf(b) >= 0).map((b) => ({ ...middle(doorOf(b)), r: SEEN.mouth })),
  ]))
  return at.some((d) => (d.x - x) ** 2 + (d.z - z) ** 2 < d.r * d.r)
}
/** Where whoever goes by the staff paths is below; null: no tunnel is there. */
export function belowAt(park: FbPark, x: number, z: number): { readonly x: number; readonly y: number; readonly z: number } | null {
  if (!park.below) return null
  const c = Math.floor(z / M) * W + Math.floor(x / M)
  return isBelow(park, c) ? { x, y: -DEEP, z } : null
}
/** So much larger than life they are drawn below at the most: from high up a guest is three times as large, and the cart would stand in the walls. */
const LARGEST = 1.8
/** A keeper below and the cart he goes with, before him, as large as people are drawn: seen with "Show tunnels" alone (underground.ts). */
export function belowViews(park: FbPark, key: string, k: { readonly x: number; readonly z: number; readonly facing: number }, who: Pick<EntityView, 'variant' | 'clip' | 'clipTime'>, size: number): EntityView[] {
  const scale = Math.min(LARGEST, size), [s, c] = [Math.sin(k.facing), Math.cos(k.facing)], on = (by: number) => belowAt(park, k.x + s * by * scale, k.z + c * by * scale), him = on(0), cart = on(CART.before)
  if (!him) return []
  const as = (asset: AssetName, at: { readonly x: number; readonly y: number; readonly z: number }, variant: number): EntityView => ({ ...entity(`${key}:${asset}`, asset, at.x, at.z, k.facing, variant, 'none', at.y), scale })
  return [{ ...as('person.keeper', him, who.variant ?? 0), clip: who.clip, clipTime: who.clipTime }, ...(cart && on(CART.before + CART.half) ? [{ ...as('staff.cart', cart, 0), clip: 'idle' as const }] : [])]
}
/** Metres his cart goes before him, and half its length. */
const CART = { before: 2.4, half: 1.6 } as const
/** Where a keeper stands who has come up at a pen's door: before it, a step aside. */
export function doorstep(p: FbPen): { readonly x: number; readonly z: number } {
  const d = doorAt(across(p.turn), gateOf(p)), [s, c] = [Math.sin(d.facing), Math.cos(d.facing)]
  return { x: d.x + s * 4.6 + c * 3.4, z: d.z + c * 4.6 - s * 3.4 }
}

/** The squares of the guests' walk that run along a side of a pen guests look in from besides its front: each with the side the pen lies to. */
function roundPens(park: FbPark): { readonly pen: FbPen; readonly cell: number; readonly to: Turn }[] {
  return park.pens.flatMap((pen) => sidesOf(pen).flatMap((t) => sideSquares(pen, t).flatMap((cell) => (cell >= 0 && isPath(park.kind[cell]!) ? [{ pen, cell, to: across(t) }] : []))))
}
/** The rails people look in at all the way round a pen (core/running/sights.ts puts them there). */
export const lookouts = (park: FbPark): EntityView[] => roundPens(park).map(({ cell, to }) => {
  const { x, z } = middle(cell)
  return entity(`lookout:${cell}:${to}`, 'walk.lookout', x, z, { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[to], 0, 'none')
})

const shines = new Map<string, readonly Shine[]>(), litKept = new WeakMap<FbPark, readonly { readonly x: number; readonly z: number; readonly r: number }[]>()
/** Metres on the ground, away from the eye, that a metre of height covers in the day's view: a light up on a wall is laid on the ground behind it, where it is seen. */
const BEHIND = Math.SQRT1_2 * Math.sqrt(3), /** Metres of light round a lamp of a door or an arch. */ ROUND = 2
/** What of the tunnels gives light of an evening, as the dusk lays it (running/dusk.ts): the lamps of doors and arches, and a grate, whose light stays in it. */
export function waysLit(park: FbPark): readonly { readonly x: number; readonly z: number; readonly r: number }[] {
  if (!park.below) return []
  let out = litKept.get(park)
  if (out) return out
  const doors = park.pens.flatMap((p) => (fromBelow(p) ? [doorEntity(`${p.id}`, across(p.turn), gateOf(p))] : []))
  out = [...(staffwayOf(park)?.pieces ?? []), ...doors].flatMap((e) => {
    const key = `${e.asset}:${e.variant}`, v = e.variant ?? 0
    let of = shines.get(key)
    if (!of) shines.set(key, (of = shinesOf((m) => { if (e.asset === 'staff.grate') grate(m); else if (e.asset === 'staff.door') doorPiece(m, doorIs(v)); else mouthPiece(m, mouthOf(v)) })))
    const s = Math.sin(e.facing), c = Math.cos(e.facing)
    return of.map(([x, y, z, r]) => ({ x: e.at.x + x * c + z * s - (y > 1 ? y * BEHIND : 0), z: e.at.z - x * s + z * c - (y > 1 ? y * BEHIND : 0), r: e.asset === 'staff.grate' ? r : r + ROUND + (y > 1 ? 1.5 : 0) }))
  })
  litKept.set(park, out)
  return out
}

/** What grows by itself keeps off a grate and off an arch, metres; and where there is nothing of a back area but the square before a door, the meadow goes on. */
const BARE = { grate: 2.6, mouth: 12 } as const
export function bareOver(park: FbPark): { readonly grown: readonly number[]; readonly bare: readonly Disc[] } {
  const laid = staffwayOf(park)
  if (!laid) return { grown: [], bare: [] }
  const grown = [...mouthsAlone(park)].filter((c) => park.terrain[c] === 'open'), bare = laid.pieces.map(({ at, asset }): Disc => ({ x: at.x, z: at.z, r: asset === 'staff.grate' ? BARE.grate : BARE.mouth }))
  return { grown, bare }
}
