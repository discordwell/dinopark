/**
 * The keepers' tunnels on the plan: which squares of the staff paths run below, where their doors and mouths stand, and what of today's road on the
 * ground stays (looks/brochure/staffway has the pieces). On trial behind the address (2026-12-29): `?tunnel=inside` draws every staff path
 * as a tunnel, `?tunnel=inside.12.15` leaves pens 12 and 15 their back area on the ground. Without it nothing here is asked. Drawn only: no rule reads it.
 */
import { ALL_SKY, FAR, WHOLE, staffway, doorOf as doorPiece, doorVariant, mouthOf, mouthVariant, runOf, runVariant, shinesOf, type Door, type Lit, type Mouth, type Open, type Quarter, type Run, type Shine } from '../../assets/looks/brochure/staffway/index.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { Disc, EntityView, GuestView } from '../../contract/view.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, TURNS, W, cellOf, doorOf, isLane, isPath, isSolid, penEnds, sideOf, xOf, yOf, type FbBuilding, type FbPark, type FbPen, type Turn } from '../../core/frontback/park.ts'
import { joinMask, pathMasks } from '../../core/frontback/meadow.ts'
import { laidOn, spotAt } from '../../core/frontback/pieces.ts'
import { createRng } from '../../core/rng.ts'
import { keeperSteps } from '../../core/frontback/rules.ts'
import { nextCell } from '../../core/frontback/ways.ts'

interface Asked { /** The pens that keep their back area on the ground. */ readonly road: ReadonlySet<number> }
let asked: Asked | null = null, lines = new WeakMap<FbPark, Map<number, readonly EntityView[]>>()
export function chooseStaffway(word: string | null): void {
  const [on, ...road] = word?.split('.') ?? []
  lines = new WeakMap()
  above = new WeakMap()
  asked = on === 'inside' ? { road: new Set(road.map(Number)) } : null
}
/** Whether the staff paths are tunnels. */
export const tunnelled = (): boolean => asked !== null
/** Whether a pen is served from below. */
export const fromBelow = (pen: number): boolean => asked !== null && !asked.road.has(pen)

/** Metres from a pen's fence in to the middle of its keepers' door. */
export const DOOR_IN = 4.6
const TO: Readonly<Record<Turn, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }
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
export function doorEntity(key: string, side: Turn, gate: { readonly x: number; readonly z: number }, tint: EntityView['tint'] = 'none', lit: Lit = 'still'): EntityView {
  const d = doorAt(side, gate)
  return entity(key, 'staff.door', d.x, d.z, d.facing, doorVariant({ from: d.from, lit, turn: quarters(d.facing) }), tint)
}

/** One square of it, by the sides it goes on to (1 north, 2 east, 4 south, 8 west), and what of each lies open to the sky: one of six pieces, turned. */
export function runEntity(cell: number, mask: number, over: Run['over'], lit: Lit = 'still', open: Run['sky'] = ALL_SKY, shut: Pick<Run, 'fence' | 'ends'> = { fence: 0, ends: 0 }): EntityView {
  let joins = mask, turn = 0, sky = open, { fence, ends } = shut
  const next = (bits: number): number => (bits >> 1) | ((bits & 1) << 3)
  while (![0, 1, 3, 5, 7, 15].includes(joins)) { joins = next(joins); fence = next(fence); ends = next(ends); sky = [sky[1], sky[2], sky[3], sky[0]]; turn++ }
  const { x, z } = middle(cell)
  // Its key says all that it is, for what repeats is laid again by its key.
  return entity(`tunnel:${cell}:${mask}:${over}:${lit}${open === ALL_SKY ? '' : `:${open.map((o) => o?.join('-') ?? 'x').join()}`}`, 'staff.tunnel', x, z, (-turn * Math.PI) / 2, runVariant({ joins: joins as Run['joins'], over, sky, lit, ...(lit === 'still' ? { turn: (turn % 4) as Quarter, fence, ends, pick: ((cell * 7 + yOf(cell) * 5) % 4) as Quarter } : { turn: 0, fence: 0, ends: 0, pick: 0 }), far: false }), 'none')
}

/** Whoever goes down here: a yard's and the laboratory's keepers with their cart. The other houses of the works have a door of their own. */
const CARTS = (b: Pick<FbBuilding, 'kind'>): boolean => b.kind === 'yard' || b.kind === 'lab'
function mouthEntity(b: FbBuilding, cell: number, lit: Lit = 'still'): EntityView {
  const { x, z } = middle(cell)
  if (!CARTS(b)) { const facing = b.turn === 'west' || b.turn === 'south' ? EAST : SOUTH; return entity(`mouth:${b.id}`, 'staff.door', x, z, facing, doorVariant({ from: 'behind', lit, turn: quarters(facing) }), 'none') }
  // The house lies behind its door's square: to the south of one that opens north, and so on round.
  const at = ({ north: [SOUTH, 'front'], west: [EAST, 'front'], south: [EAST, 'right'], east: [SOUTH, 'left'] } as const satisfies Record<Turn, readonly [number, Mouth['yard']]>)[b.turn]
  return entity(`mouth:${b.id}`, 'staff.mouth', x, z, at[0], mouthVariant({ yard: at[1], lit, turn: quarters(at[0]) }), 'none')
}

/**
 * The staff paths below the site, square by square as `kind` has them: those of `kind`, and those of the layer of their own that the rules are to have (home/all-round), as
 * `laneParent` is: -2 where there is none. Until it is there the picture tools set it, for the squares something stands on.
 */
type WithBelow = FbPark & { readonly below?: Int16Array }
const grounds = new WeakMap<Int16Array, Uint8Array>()
function groundBelow(park: WithBelow): Uint8Array {
  if (!park.below) return park.kind
  let out = grounds.get(park.below)
  if (!out) grounds.set(park.below, (out = park.kind.map((k, c) => (park.below![c] === -2 ? k : isPath(k) ? KIND.under : KIND.lane))))
  return out
}

/** Metres from a square's middle to where a walk's paving ends. */
const PAVED = 4
/** What of a tunnel's arms lies open to the sky on a square: nothing under a house or a pen; to the edge of a walk's paving where that goes across; and of the garden, spot by spot, what no piece of his stands on. */
function skyOver(park: FbPark, c: number, mask: number, rails: ReadonlySet<string>): Run['sky'] {
  const k = park.kind[c]!, walk = isPath(k) ? pathMasks(park).get(c) ?? 0 : null, laid = laidOn(park.decor), x = xOf(c) * 4, y = yOf(c) * 4
  // The two spots on either side of an arm's middle line, in its inner half and in its outer.
  const bed = ([dx, dy]: readonly [number, number], out: 0 | 1): boolean => [1, 2].some((side) => laid.has(spotAt(x + (dx ? (dx > 0 ? 2 + out : 1 - out) : side), y + (dy ? (dy > 0 ? 2 + out : 1 - out) : side))))
  const sky = TURNS.map((t, i): Open => {
    if (!(mask & (1 << i))) return WHOLE
    if (isSolid(k) || (walk !== null && walk & (1 << i)) || rails.has(`${c}:${t}`)) return null
    const [near, far] = [bed(TO[t], 0), bed(TO[t], 1)]
    return near ? (far ? null : [6, 12]) : far ? (walk === null ? [0, 6] : null) : walk === null ? WHOLE : [PAVED, 12]
  })
  return sky.every((o) => o === WHOLE) ? ALL_SKY : [sky[0]!, sky[1]!, sky[2]!, sky[3]!]
}

/** The lane squares from a pen's back to the house that feeds it, its own first. */
function wayOf(park: FbPark, pen: FbPen): number[] {
  const out: number[] = []
  const ground = groundBelow(park)
  for (let c = penEnds(pen).back; c >= 0 && isLane(ground[c]!) && out.length < ground.length; c = park.laneParent[c]!) out.push(c)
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
  const ground = groundBelow(park), rails = new Set(roundPens(park).map(({ cell, to }) => `${cell}:${to}`))
  const below = (c: number): boolean => isLane(ground[c]!) && shown(c) && !road.has(c)
  const mouths = new Map<number, FbBuilding>(), into = new Map<number, number>()
  for (const b of park.buildings) if (b.kind !== 'visitorCenter') { const door = doorOf(b); if (door >= 0 && below(door)) mouths.set(door, b) }
  for (const p of park.pens) { const { back } = penEnds(p); if (back >= 0 && below(back)) into.set(back, (into.get(back) ?? 0) | (1 << TURNS.indexOf(p.turn))) }
  const pieces: EntityView[] = [], squares = new Map<number, { readonly mask: number; readonly over: Run['over']; readonly sky: Run['sky']; readonly fence: number }>()
  for (let c = 0; c < park.kind.length; c++) {
    if (!below(c)) continue
    const house = mouths.get(c), fence = into.get(c) ?? 0, mask = joinMask(c, below) | fence
    squares.set(c, { mask, fence, over: house && CARTS(house) ? 'mouth' : park.terrain[c] === 'water' ? 'water' : 'grass', sky: skyOver(park, c, mask, rails) })
  }
  for (const [c, { mask, over, sky, fence }] of squares) {
    // It lies open to the edge there, and beyond that it does not.
    const ends = TURNS.reduce((n, t, i) => { const to = squares.get(c + TO[t][0] + TO[t][1] * W); return mask & (1 << i) && sky[i]?.[1] === M / 2 && (fence & (1 << i) || to?.over !== 'grass' || to.sky[(i + 2) % 4]?.[1] !== M / 2) ? n | (1 << i) : n }, 0)
    pieces.push(runEntity(c, mask, over, 'still', sky, { fence, ends }))
    const house = mouths.get(c)
    if (house) pieces.push(mouthEntity(house, c))
  }
  return { pieces, road }
}

/** The middle of the bay in a pen's fence that its back is at. */
function gateOf(p: FbPen): { x: number; z: number } {
  const { x, z } = middle(penEnds(p).back), [dx, dz] = TO[p.turn]
  return { x: x + (dx * M) / 2, z: z + (dz * M) / 2 }
}
/**
 * Which tunnel serves which pen, laid over them while a pen or a yard is in the hand or its window is open: of one pen its way to the nearest yard, of a
 * yard the ways of all it is nearest to. Beyond the squares its keepers walk for that animal the way is broken, and so is what stands at its door.
 */
export function litWays(park: FbPark, of: number): readonly EntityView[] {
  if (!asked) return []
  // It is asked for in every picture while a window is open.
  let all = lines.get(park), out = all?.get(of)
  if (!all) lines.set(park, (all = new Map()))
  if (!out) all.set(of, (out = lineOf(park, of)))
  return out
}
function lineOf(park: FbPark, of: number): EntityView[] {
  if (!park.pens.some((p) => p.id === of) && !park.buildings.some((b) => b.id === of && CARTS(b))) return []
  const steps = keeperSteps({ buildings: park.buildings, kind: groundBelow(park) }), house = park.buildings.find((b) => b.id === of), out: EntityView[] = [], joins = new Map<number, number>(), near = new Set<number>()
  const link = (a: number, b: number): void => TURNS.forEach((t, i) => { if (xOf(a) + TO[t][0] === xOf(b) && yOf(a) + TO[t][1] === yOf(b)) joins.set(a, (joins.get(a) ?? 0) | (1 << i)) })
  for (const p of park.pens) {
    const { back } = penEnds(p)
    if ((house ? false : p.id !== of) || !fromBelow(p.id) || back < 0) continue
    const way = [back]
    for (let c = nextCell(steps, back, 0); c >= 0; c = nextCell(steps, c, 0)) way.push(c)
    const reaches = steps[way.at(-1)!] === 0
    if (house && way.at(-1) !== doorOf(house)) continue
    const reach = FB_SPECIES[p.species].reach, lit: Lit = reaches && steps[back]! <= reach ? 'serves' : 'tooFar'
    out.push(doorEntity(`lit:${p.id}:${lit}`, across(p.turn), gateOf(p), 'none', lit))
    if (!reaches) continue
    joins.set(back, (joins.get(back) ?? 0) | (1 << TURNS.indexOf(p.turn)))
    way.forEach((c, i) => { if (steps[c]! <= reach) near.add(c); const next = way[i + 1]; if (next !== undefined) { link(c, next); link(next, c) } })
  }
  for (const [c, mask] of joins) { const e = runEntity(c, mask, 'grass', near.has(c) ? 'serves' : 'tooFar'); out.push({ ...e, key: `lit:${e.key}` }) }
  for (const b of park.buildings) if (CARTS(b) && joins.has(doorOf(b))) { const e = mouthEntity(b, doorOf(b), 'serves'); out.push({ ...e, key: `lit:${e.key}` }) }
  return out
}

/** Metres from a door and from a mouth's arch within which keepers are seen above the ground; between them they are below. */
const SEEN = { door: 9, mouth: 5 } as const
let above = new WeakMap<FbPark, readonly (Disc & { readonly pen?: number })[]>()
/** Whether whoever goes by the staff paths is above the ground at a place. */
export function seenThere(park: FbPark, x: number, z: number): boolean {
  if (!asked) return true
  let at = above.get(park)
  if (!at) above.set(park, (at = [
    ...park.pens.flatMap((p) => { if (penEnds(p).back < 0) return []; if (!fromBelow(p.id)) return wayOf(park, p).map((c) => ({ ...middle(c), r: M })); const { x, z } = doorstep(p); return [{ x, z, r: SEEN.door }] }),
    ...park.buildings.filter((b) => b.kind !== 'visitorCenter' && doorOf(b) >= 0).map((b) => ({ ...middle(doorOf(b)), r: SEEN.mouth })),
  ]))
  return at.some((d) => (d.x - x) ** 2 + (d.z - z) ** 2 < d.r * d.r)
}
/** Where whoever goes by the staff paths is below, along the wall away from the eye; null: there is ground over him. */
export function belowAt(park: FbPark, x: number, z: number): { readonly x: number; readonly y: number; readonly z: number } | null {
  if (!asked) return null
  const c = Math.floor(z / M) * W + Math.floor(x / M), run = runs(park).get(c)
  if (!run) return null
  const at = middle(c), [dx, dz] = [x - at.x, z - at.z], arm = run.runs === 'x' || (run.runs === null && Math.abs(dx) > Math.abs(dz)) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0, open = run.sky[arm], far = Math.max(Math.abs(dx), Math.abs(dz))
  // Round a bend from the one wall to the other; beyond its middle there is no way on.
  if (!open || far < open[0] || far > (run.mask & (1 << arm) ? open[1] : BEND)) return null
  const own = run.runs === null ? 0.5 + 0.5 * Math.min(1, far / BEND) : 1, [byX, byZ] = arm % 2 ? [1 - own, own] : [own, 1 - own], { deep, aside } = staffway.floor
  return { x: x - aside * byX, y: -deep, z: z - aside * byZ }
}
/** Metres of a bend, from its middle. */
const BEND = 6
/** So much larger than life they are drawn below at the most: from high up a guest is three times as large, and the cart would stand in the walls. */
const LARGEST = 1.8
/** A keeper below and the cart he goes with, before him, as large as people are drawn; whatever of the two has ground over it is not seen. */
export function belowViews(park: FbPark, key: string, k: { readonly x: number; readonly z: number; readonly facing: number }, who: Pick<EntityView, 'variant' | 'clip' | 'clipTime'>, size: number): EntityView[] {
  const scale = Math.min(LARGEST, size), [s, c] = [Math.sin(k.facing), Math.cos(k.facing)], on = (by: number) => belowAt(park, k.x + s * by * scale, k.z + c * by * scale), him = on(0), cart = on(CART.before)
  if (!him) return []
  const as = (asset: AssetName, at: { readonly x: number; readonly y: number; readonly z: number }, variant: number): EntityView => ({ ...entity(`${key}:${asset}`, asset, at.x, at.z, k.facing, variant, 'none', at.y), scale })
  return [{ ...as('person.keeper', him, who.variant ?? 0), clip: who.clip, clipTime: who.clipTime }, ...(cart && on(CART.before + CART.half) ? [{ ...as('staff.cart', cart, 0), clip: 'idle' as const }] : [])]
}
/** Metres his cart goes before him, and half its length. */
const CART = { before: 2.4, half: 1.6 } as const
/** With the whole zoo in view a tunnel's square is a quieter one, under a key of its own. */
export const fromAfar = (e: EntityView): EntityView => (e.asset === 'staff.tunnel' ? { ...e, variant: (e.variant ?? 0) + FAR, key: `${e.key}:far` } : e)
/** A square of it: what lies open, the sides it goes on to, and the way it runs; null where it turns or forks. */
interface Below { readonly sky: Run['sky']; readonly mask: number; readonly runs: 'x' | 'z' | null }
const opens = new WeakMap<FbPark, ReadonlyMap<number, Below>>()
function runs(park: FbPark): ReadonlyMap<number, Below> {
  let out = opens.get(park)
  if (!out) {
    const rails = new Set(roundPens(park).map(({ cell, to }) => `${cell}:${to}`)), ground = groundBelow(park), below = (c: number): boolean => isLane(ground[c]!)
    const all = new Map<number, Below>()
    for (let c = 0; c < ground.length; c++) if (below(c) && park.terrain[c] !== 'water') { const mask = joinMask(c, below); all.set(c, { sky: skyOver(park, c, 15, rails), mask, runs: !(mask & 5) ? 'x' : !(mask & 10) ? 'z' : null }) }
    opens.set(park, (out = all))
  }
  return out
}
/** Where a keeper stands who has come up at a pen's door: before it, a step aside. */
export function doorstep(p: FbPen): { readonly x: number; readonly z: number } {
  const d = doorAt(across(p.turn), gateOf(p)), [s, c] = [Math.sin(d.facing), Math.cos(d.facing)]
  return { x: d.x + s * 4.6 + c * 3.4, z: d.z + c * 4.6 - s * 3.4 }
}

/** The squares of the guests' walk that run along a side of a pen other than its front, where nothing of the works is above the ground: each with the side the pen lies to. */
function roundPens(park: FbPark): { readonly pen: FbPen; readonly cell: number; readonly to: Turn }[] {
  return !asked ? [] : park.pens.filter((p) => fromBelow(p.id)).flatMap((p) => {
    const x0 = xOf(p.corner), y0 = yOf(p.corner), side = sideOf(p), { front } = penEnds(p)
    return TURNS.flatMap((t) => (t === p.turn ? [] : Array.from({ length: side }, (_, i) => t === 'north' ? cellOf(x0 + i, y0 - 1) : t === 'south' ? cellOf(x0 + i, y0 + side) : t === 'west' ? cellOf(x0 - 1, y0 + i) : cellOf(x0 + side, y0 + i))
      .flatMap((cell) => (cell >= 0 && cell !== front && isPath(park.kind[cell]!) ? [{ pen: p, cell, to: across(t) }] : []))))
  })
}
/** The rails people look in at all the way round a pen. On trial with the tunnels: no rule counts who stands there yet. */
export const lookouts = (park: FbPark): EntityView[] => roundPens(park).map(({ cell, to }) => {
  const { x, z } = middle(cell)
  return entity(`lookout:${cell}:${to}`, 'walk.lookout', x, z, { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[to], 0, 'none')
})
/** Metres to either side of a square's middle at which people stand at such a rail, and how far from the walk's middle. */
const STAND = { along: [-7.6, -5.4, 5.2, 7.4, -1.2, 1.4], out: 8.6 } as const
/** And those who stand there, by the square alone. */
export function atRails(park: FbPark): GuestView[] {
  return roundPens(park).flatMap(({ cell, to }, k) => {
    const rng = createRng(park.mapSeed).fork(`rail:${cell}:${to}`), { x, z } = middle(cell), [dx, dz] = TO[to]
    return STAND.along.flatMap((along, i): GuestView[] => (rng.next() < 0.3 ? [] : [{
      x: x + dx * STAND.out + dz * (along + rng.next()), z: z + dz * STAND.out + dx * (along + rng.next()), facing: Math.atan2(dx, dz) + (rng.next() - 0.5) * 0.7, variant: (k * 5 + i * 7) % 12, clip: rng.next() < 0.25 ? 'wave' : 'idle',
    }]))
  })
}

const shines = new Map<string, readonly Shine[]>(), litKept = new WeakMap<FbPark, readonly { readonly x: number; readonly z: number; readonly r: number }[]>()
/** Metres on the ground, away from the eye, that a metre of height covers in the day's view: a light up on a wall is laid on the ground behind it, where it is seen. */
const BEHIND = Math.SQRT1_2 * Math.sqrt(3), /** Metres of light round what shines. */ ROUND = 2
/** What of the tunnels gives light of an evening, as the dusk lays it (running/dusk.ts): each grating, and the lamps of doors and mouths. */
export function waysLit(park: FbPark): readonly { readonly x: number; readonly z: number; readonly r: number }[] {
  if (!asked) return []
  let out = litKept.get(park)
  if (out) return out
  const doors = park.pens.flatMap((p) => (fromBelow(p.id) && penEnds(p).back >= 0 ? [doorEntity(`${p.id}`, across(p.turn), gateOf(p))] : []))
  out = [...(staffwayOf(park)?.pieces ?? []), ...doors].flatMap((e) => {
    const key = `${e.asset}:${e.variant}`, v = e.variant ?? 0
    let of = shines.get(key)
    if (!of) shines.set(key, (of = shinesOf((m) => { if (e.asset === 'staff.tunnel') staffway.run(m, runOf(v)); else if (e.asset === 'staff.door') staffway.door(m, doorPiece(v)); else staffway.mouth(m, mouthOf(v)) })))
    const s = Math.sin(e.facing), c = Math.cos(e.facing)
    return of.map(([x, y, z, r]) => ({ x: e.at.x + x * c + z * s - (y > 1 ? y * BEHIND : 0), z: e.at.z - x * s + z * c - (y > 1 ? y * BEHIND : 0), r: r + ROUND + (y > 1 ? 1.5 : 0) }))
  })
  litKept.set(park, out)
  return out
}

/** What grows over a tunnel by itself keeps off the middle of it, where its gratings are, and off a mouth. */
const BARE = { every: 4, mouth: 12 } as const
export function bareOver(park: FbPark): { readonly grown: readonly number[]; readonly bare: readonly Disc[] } {
  const laid = staffwayOf(park)
  if (!laid) return { grown: [], bare: [] }
  const grown: number[] = [], bare: Disc[] = [], r = staffway.bare
  const ground = groundBelow(park), below = (c: number): boolean => isLane(ground[c]!) && !laid.road.has(c)
  for (let c = 0; c < park.kind.length; c++) {
    if (park.kind[c] !== KIND.lane || laid.road.has(c)) continue
    if (park.terrain[c] === 'open') grown.push(c)
    const { x, z } = middle(c)
    bare.push({ x, z, r })
    TURNS.forEach((t, i) => { if (joinMask(c, below) & (1 << i)) for (let d = BARE.every; d <= M / 2; d += BARE.every) bare.push({ x: x + TO[t][0] * d, z: z + TO[t][1] * d, r }) })
  }
  for (const e of laid.pieces) if (e.key.startsWith('mouth:')) bare.push({ x: e.at.x, z: e.at.z, r: BARE.mouth })
  return { grown, bare }
}
