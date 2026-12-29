/**
 * One of his that goes for good is fetched (R391): a van comes over the keepers' lane to the back of its pen, turns and lets its ramp down; a keeper
 * leads the animal out by the keepers' gate and up into it; and it drives off the way it came. It goes by the page's own time beside everything else:
 * nothing waits for it, nobody has to watch, and a game opened again has it behind it. For the zoo and the island alike. Pure.
 */
import { RAMP_SECONDS } from '../../assets/looks/brochure/assets/vehicle.box.ts'
import { KEEPER_SIX } from '../../assets/looks/brochure/assets/person.keeper.ts'
import { WALKS_AT, animalRoom, planScale } from '../../assets/looks/brochure/day-pen.ts'
import type { EntityView } from '../../contract/view.ts'
import { drawnScale, lookOf } from '../../core/data/genes.ts'
import { SPECIES } from '../../core/data/species.ts'
import { penEnds, sideOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { cellCentre } from './fbScene.ts'
import { fromBelow } from './staffway.ts'

interface At { readonly x: number; readonly z: number }
/** How large the van is drawn, times life size: as the animals are beside it. */
const VAN = 2.7
/** Metres a second the van goes over the lane, the animal is led at, and a keeper's walk goes at life size; and how large a keeper is drawn. */
const DRIVES = 13, LED = 6, /** Seconds the van takes over the longest lane. */ LONGEST = 15, KEEPER = { size: 1.7, walks: 0.77 } as const
/** Seconds the van takes to turn before the gate, and the animal to go up its ramp. */
const TURNS = 1.8, UP = 2.6
/** Metres from the middle of the lane's last square to where the van stands, away from the gate, and to the foot of its ramp. */
const STANDS = 7, RAMP = 13

export interface Fetch {
  readonly pen: FbPen
  /** The middles of the lane's squares, from the yard it comes from to the pen. */
  readonly lane: readonly At[]
  readonly long: number
  readonly from: At & { readonly facing: number }
  /** Where the lane ends behind its pen, the way from the pen to there a metre long, and metres from where the animal stood to the ramp. */
  readonly gate: At
  readonly out: At
  readonly walk: number
  /** When, in seconds: the van is there; it has turned; the animal is at the ramp; it is in; the ramp is up; the van is gone. */
  readonly times: { readonly there: number; readonly turned: number; readonly led: number; readonly in: number; readonly shut: number; readonly gone: number }
}

/** What it takes to fetch one from where it stands; null where no lane leads to its pen, and it is only gone. */
export function fetchOf(park: Pick<FbPark, 'laneParent'>, pen: FbPen, from: Fetch['from']): Fetch | null {
  // No van drives over the grass that lies on a tunnel.
  if (fromBelow(pen.id)) return null
  const { back } = penEnds(pen), cells: number[] = []
  for (let c = back; c >= 0 && cells.length < 80 && park.laneParent[c] !== -2; c = park.laneParent[c]!) cells.push(c)
  if (cells.length < 2) return null
  const lane = cells.reverse().map(cellCentre), gate = lane.at(-1)!, side = (sideOf(pen) * 24) / 2, c = cellCentre(pen.corner), mid = { x: c.x - 12 + side, z: c.z - 12 + side }
  const dx = gate.x - mid.x, dz = gate.z - mid.z, out = Math.abs(dx) > Math.abs(dz) ? { x: Math.sign(dx), z: 0 } : { x: 0, z: Math.sign(dz) }
  const long = lane.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - lane[i]!.x, p.z - lane[i]!.z), 0), walk = Math.hypot(gate.x - from.x, gate.z - from.z)
  const there = Math.min(LONGEST, long / DRIVES), turned = there + TURNS, led = turned + Math.max(2, walk / LED), up = led + UP, shut = up + RAMP_SECONDS
  return { pen, lane, long, from, gate, out, walk, times: { there, turned, led, in: up, shut, gone: shut + there } }
}

const eased = (x: number): number => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }
/** A place so many metres along the lane, and the way it goes on there. */
function along({ lane }: Fetch, s: number): At & { readonly facing: number } {
  let left = Math.max(0, s)
  for (let i = 1; i < lane.length; i++) {
    const a = lane[i - 1]!, b = lane[i]!, d = Math.hypot(b.x - a.x, b.z - a.z), facing = Math.atan2(b.x - a.x, b.z - a.z)
    if (left <= d || i === lane.length - 1) { const u = Math.min(1, left / d); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, facing } }
    left -= d
  }
  return { ...lane[0]!, facing: 0 }
}
const between = (a: number, b: number, u: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u

export interface FetchNow {
  readonly views: readonly EntityView[]
  /** It is behind its fence yet, or on its way: whoever stands at the rail looks after it. */
  readonly leaves: boolean
  readonly at: At
  readonly done: boolean
  /** It is in the van, and whoever led it stands here, looking after it. */
  readonly shut: boolean
  readonly keeper: At & { readonly facing: number }
}
/** All there is to see of it, `t` seconds in; `half`: half the view's height in metres, by which the plan draws an animal larger from afar, and so all that is with it. */
export function fetchAt(f: Fetch, t: number, half: number): FetchNow {
  const { pen, times, gate, out, from, walk } = f, views: EntityView[] = [], born = pen.genes ? drawnScale(pen.genes) : 1
  const view = (key: string, asset: EntityView['asset'], at: At, facing: number, more: Partial<EntityView>): void => void views.push({ key: `fetch:${pen.id}:${key}`, asset, at: { x: at.x, y: 0.12, z: at.z }, facing, clip: 'idle', clipTime: t, scale: 1, length: null, tint: 'none', variant: 0, ...more })
  // The van: it comes nose first, turns its back to the gate, and leaves nose first again.
  const comes = t < times.there, leaves = t > times.shut, back = Math.atan2(out.x, out.z), stood = { x: gate.x + out.x * STANDS, z: gate.z + out.z * STANDS }, end = along(f, f.long)
  const on = comes ? along(f, f.long * (1 - (1 - t / times.there) ** 1.4)) : leaves ? along(f, f.long * (1 - Math.min(1, (t - times.shut) / (times.gone - times.shut)) ** 1.4)) : end
  const draws = eased(comes ? (t / times.there - 0.7) / 0.3 : leaves ? 1 - (t - times.shut) / 1.6 : 1), turned = eased((t - times.there) / TURNS), way = leaves ? on.facing + Math.PI : on.facing
  view('van', 'vehicle.box', { x: on.x + (stood.x - gate.x) * draws, z: on.z + (stood.z - gate.z) * draws }, comes ? on.facing : leaves ? between(way, back, draws) : between(end.facing, back, turned),
    { scale: VAN * (planScale(pen.species, half) / planScale(pen.species, 0)) ** 0.6, clip: t < times.turned - 0.5 || t > times.in ? 'closed' : 'open', clipTime: t > times.in ? t - times.in : t < times.turned - 0.5 ? 9 : t - times.turned + 0.5 })
  // The animal: it stands till the ramp is down, is led to it, and goes up.
  const foot = { x: gate.x + out.x * (STANDS - RAMP + 3), z: gate.z + out.z * (STANDS - RAMP + 3) }, u = eased((t - times.turned) / (times.led - times.turned)), up = eased((t - times.led) / UP)
  const at = { x: from.x + (foot.x - from.x) * u + (stood.x - foot.x) * up, z: from.z + (foot.z - from.z) * u + (stood.z - foot.z) * up }
  if (up < 1) {
    const near = planScale(pen.species, 0) * born, size = planScale(pen.species, half) * born * (1 - 0.62 * up), led = u > 0 && up < 1, goes = Math.atan2(foot.x - from.x, foot.z - from.z)
    view('animal', SPECIES[pen.species].asset, at, between(from.facing, up > 0 ? between(goes, back, Math.min(1, up * 3)) : goes, eased((t - times.turned) / 1.2)), {
      key: `pen:${pen.id}:walk`, at: { ...at, y: 0.12 + 2 * up }, scale: size, clip: led ? 'walk' : 'idle', clipTime: led ? (walk * u + RAMP * up) / (near * WALKS_AT[pen.species as keyof typeof WALKS_AT]) : t,
      ...(pen.genes ? { traits: lookOf(pen.species, pen.genes) } : {}),
    })
    // Before its head goes the keeper; and beside the ramp he waits.
    const ahead = (animalRoom(pen.species)[0] * born) * 0.6 + 4, by = up > 0 ? 1 : u, k = { x: at.x + (foot.x - from.x) / (walk || 1) * ahead * (1 - up), z: at.z + (foot.z - from.z) / (walk || 1) * ahead * (1 - up) }
    const side = { x: gate.x + out.z * 7, z: gate.z - out.x * 7 }, hold = eased((by * walk - (walk - ahead - 6)) / 8)
    if (t > times.there) view('keeper', 'person.keeper', { x: k.x + (side.x - k.x) * hold, z: k.z + (side.z - k.z) * hold }, goes, { variant: pen.carer === undefined ? 0 : KEEPER_SIX + pen.carer, scale: Math.max(KEEPER.size, Math.min(3.2, half / 30)), clip: led && hold < 1 ? 'walk' : 'idle', clipTime: led ? (walk * u) / (KEEPER.size * KEEPER.walks) : t })
  }
  return { views, leaves: t < times.in + 4, at, done: t >= times.gone, shut: up >= 1, keeper: { x: gate.x + out.z * 7, z: gate.z - out.x * 7, facing: back } }
}
