/**
 * R389, 327: whoever stands quietly for a while at the pen of an animal he is fond of (journey/loved.ts) meets it, or what is true of it tonight (data/atHome.ts has every number).
 *
 * - `kept`: it is in its pen, or in the stall it was brought in to. It gets up if it lay, comes to the fence where he stands, and stands there and breathes at him; it goes along with him, and back as he goes.
 *   A pair that hunts comes to look at him through the wire as at anything it has heard.
 * - `pair`: it is out and leads a pack. It answers from where they are, and they come home to look.
 * - `big`: it is out, and is the night's large one. It answers from where it is, comes to its own ground across from him, and looks.
 * - `out`: it is out and hunts nobody. It answers, comes out of the dark over its own ground, stands before him, and goes out again.
 * - `away`, `dead`: nothing answers.
 * Where it is not at home its round is trodden into the ground inside its fence, and the way it went out (`tracksOf`).
 *
 * He is told nothing, nothing is counted, and no hunter is held off by it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { PenId } from '../../contract/ids.ts'
import type { HomeNight, LovedPen, PrintOf } from '../../contract/journey.ts'
import type { BreachLevel, LevelPack } from '../../contract/level.ts'
import type { PenNight } from '../../contract/room.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { BIG_ONE_NIGHT } from '../data/animals.ts'
import { AT_HOME as H } from '../data/atHome.ts'
import { FELT } from '../data/felt.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { TIDE } from '../data/tide.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { groundAt, isEdge, worldOf } from '../ground/world.ts'
import { aloft, underGround } from './aloft.ts'
import { pensOfPacks } from './animals/alongside.ts'
import { laidWith } from './animals/spawn.ts'
import { bigComesTo } from './animals/bigWay.ts'
import { homeward } from './animals/bigOneNight.ts'
import { comesHome, setLooking } from './animals/prowl.ts'
import { nothingAfterHim } from './mapNight.ts'
import { eatsYet } from './eats.ts'
import { alongRing, onFoot, penSquare, ringLength } from './roomPlace.ts'

/** An entity's facing that looks from one place to another. */
const toward = (from: Vec2, to: Vec2): number => exact.atan2(to.x - from.x, to.z - from.z)
const turnedBy = (from: number, to: number): number => exact.atan2(exact.sin(to - from), exact.cos(to - from))

/** Half as long as an animal of a kind is. */
const halfOf = (l: Pick<LovedPen, 'species'>): number => assetSpec(SPECIES[l.species].asset).size[2] / 2
const within = (p: Vec2, b: Bounds, by: number): Vec2 => {
  const one = (v: number, a: number, z: number): number => (a + by > z - by ? (a + z) / 2 : Math.min(z - by, Math.max(a + by, v)))
  return { x: one(p.x, b.min.x, b.max.x), z: one(p.z, b.min.z, b.max.z) }
}
/** How far outside a piece of ground a place is; 0 on it. */
const offGround = (p: Vec2, b: Bounds): number => exact.hypot2(Math.max(0, b.min.x - p.x, p.x - b.max.x), Math.max(0, b.min.z - p.z, p.z - b.max.z))

const hatchOf = (level: BreachLevel, pen: PenId): PenNight | undefined => level.rooms?.flatMap((r) => r.pens).find((h) => h.pen === pen)
/** The ground of its pen, whatever is on it tonight. */
function squareOf(level: BreachLevel, pen: PenId): Bounds | null {
  const a = level.animals.find((x) => x.pen === pen)
  return a === undefined ? null : penSquare(a.cells, level.cellWorldMetres)
}
/** The hunters that go about tonight as the pack of a pen's own (animals/alongside.ts `pensOfPacks`): it leads each of them. */
const packsOf = (level: BreachLevel, pen: PenId): readonly LevelPack[] => { const pens = pensOfPacks(level); return level.packs.filter((p) => pens.get(p.id) === pen) }

const isPackSpecies = (s: LovedPen['species']): boolean => s === 'velociraptor' || s === 'dilophosaurus'

export type Whereabouts =
  | { readonly is: 'kept'; readonly at: Vec2; readonly ground: Bounds; readonly pack: LevelPack | null }
  | { readonly is: 'pair'; readonly at: Vec2; readonly pack: LevelPack }
  | { readonly is: 'big'; readonly at: Vec2 }
  | { readonly is: 'out' }
  | { readonly is: 'away' }
  | { readonly is: 'dead' }

/** Where an animal of his is tonight, and how. */
export function whereIs(level: BreachLevel, b: Pick<BreachState, 'actors' | 'headline'>, l: LovedPen): Whereabouts {
  const own = level.animals.find((a) => a.pen === l.pen), h = hatchOf(level, l.pen), ground = h?.stall ?? squareOf(level, l.pen)
  if (own === undefined || ground === null || own.away === true) return { is: 'away' }
  if (own.night === 'den') return { is: 'dead' }
  if (isPackSpecies(l.species)) {
    const kept = h?.keeps?.pack != null && h.hold !== 'feeding' ? level.packs.find((p) => p.id === h.keeps!.pack) : undefined, packs = kept === undefined ? packsOf(level, l.pen) : [kept]
    if (packs.length === 0) return { is: 'away' }
    // The nearest of them to its pen that lives.
    const mid = { x: (ground.min.x + ground.max.x) / 2, z: (ground.min.z + ground.max.z) / 2 }
    let first: { readonly at: Vec2; readonly pack: LevelPack } | null = null
    for (const pack of packs) { const a = b.actors.find((x) => laidWith(x) === pack.id && x.mode !== 'dead'); if (a !== undefined && (first === null || distance(a.at, mid) < distance(first.at, mid))) first = { at: a.at, pack } }
    // R431: it is on its way over from the last ground, and not here yet.
    if (first === null && b.actors.some((x) => x.gone?.until !== undefined && packs.some((p) => p.id === x.pack))) return { is: 'away' }
    return first === null ? { is: 'dead' } : kept === undefined ? { is: 'pair', ...first } : { is: 'kept', ground, ...first }
  }
  if (level.bigOne?.pen === l.pen && b.headline.hunt !== undefined) return { is: 'big', at: b.headline.at }
  const it = b.actors.find((a) => a.pen === l.pen && a.pack === null)
  if (it === undefined) return { is: 'out' }
  return it.mode === 'dead' ? { is: 'dead' } : { is: 'kept', at: it.at, ground, pack: null }
}

/** Whom of those he is fond of he stands by, on his feet and outside: at its pen, or at the stall it was brought in to. */
export function standsBy(level: BreachLevel, b: Pick<BreachState, 'player' | 'opening' | 'leaving'>): LovedPen | null {
  const { player } = b
  if (level.loved === undefined || b.opening !== null || b.leaving !== undefined || underGround(level, player) || player.jeep !== undefined || player.up !== undefined || player.inside !== null) return null
  // On his gondola or his coaster's head, or on the feeding deck before it (decks.ts).
  const up = aloft(level, player) || (player.feet ?? 0) - groundAt(level, player.at) > 1.5, by = up ? H.above : H.by
  let best: LovedPen | null = null, near = Infinity
  for (const l of level.loved) for (const ground of [squareOf(level, l.pen), hatchOf(level, l.pen)?.stall ?? null]) {
    if (ground === null) continue
    const off = offGround(player.at, ground)
    // In its pen he is its guest, and it is as it ever is; over it on a deck he is by it.
    if (off > by || off >= near || (off === 0 && !up)) continue
    best = l; near = off
  }
  return best
}

const nightOf = (b: Pick<BreachState, 'homes'>, pen: PenId): HomeNight | undefined => b.homes?.find((h) => h.pen === pen)

/** Where one that is kept comes to, for him: the place of its own ground nearest to him, from the middle of its body. */
export const besideHim = (l: LovedPen, ground: Bounds, you: Vec2): Vec2 => within(you, ground, halfOf(l) + H.inside)

/** What the animals' step is told: whose fence to go to, and whom to look at. */
export interface HomePlace { readonly pen: PenId; readonly at: Vec2; readonly toward: Vec2; readonly pace: number; /** It has a treat in its mouth (treats.ts). */ readonly eats?: true }
export function homePlaces(level: BreachLevel, b: Pick<BreachState, 'homes' | 'player' | 'actors' | 'headline' | 'tick'>): readonly HomePlace[] | undefined {
  const out = (b.homes ?? []).flatMap((n): HomePlace[] => {
    if ((n.does !== 'comes' && n.does !== 'stands') || n.at === undefined) return []
    const l = level.loved!.find((x) => x.pen === n.pen)!
    const w = whereIs(level, b, l), pace = SPECIES[l.species].breach.role.kind === 'flock' ? H.pace.quick : H.pace.heavy
    return w.is !== 'kept' ? [] : [{ pen: n.pen, at: n.at, toward: b.player.at, pace: distance(w.at, n.at) > H.pace.near ? pace.far : pace.near, ...(eatsYet(n.fed, b.tick) ? { eats: true as const } : {}) }]
  })
  return out.length === 0 ? undefined : out
}

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
/** A way over the whole ground is looked for no oftener than this, ticks. */
const ASKS = 15
const PLACES = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1]

export function stepHomes(level: BreachLevel, given: BreachState, before: Vec2, shot: boolean, events: GameEvent[]): BreachState {
  if (level.loved === undefined || level.loved.length === 0) return given
  const by = standsBy(level, given)
  let b = given
  if (by !== null) b = waited(level, b, by, distance(before, b.player.at) <= H.still.pace * TICK_SECONDS, shot, events)
  if (b.homes === undefined) return b
  const now = b.homes.map((n) => (n.does === 'quiet' ? n : goesOn(level, b, n, shot)))
  return now.every((n, i) => n === b.homes![i]) ? b : { ...b, homes: now }
}

const set = (b: BreachState, n: HomeNight): BreachState => ({ ...b, homes: [...(b.homes ?? []).filter((x) => x.pen !== n.pen), n] })

/** He stands by it: what that comes to this tick. */
function waited(level: BreachLevel, b: BreachState, l: LovedPen, stands: boolean, shot: boolean, events: GameEvent[]): BreachState {
  const n: HomeNight = nightOf(b, l.pen) ?? { pen: l.pen, does: 'quiet', still: 0, since: b.tick }
  if (n.does !== 'quiet') return b
  const where = whereIs(level, b, l), hunted = !nothingAfterHim(b)
  if (n.left !== undefined && (where.is !== 'kept' || b.tick - n.left < ticks(H.again))) return b
  // A round fired beside its pen calls it, as nothing else he has does (day-4 did it, and nobody came).
  const still = hunted || b.player.stance === 'sprint' ? 0 : shot ? Math.max(n.still, H.still.hears) : stands ? n.still + TICK_SECONDS : n.still
  if (still === n.still) return b
  let next: HomeNight = { ...n, still }
  if (next.called === undefined && still >= H.still.hears && where.is !== 'away' && where.is !== 'dead') next = { ...next, called: b.tick }
  if (still < H.still.comes || where.is === 'away' || where.is === 'dead') return set(b, next)
  switch (where.is) {
    case 'kept':
      if (where.pack !== null) return looksHere(level, set(b, { ...next, does: 'gone', since: b.tick, came: b.tick }), where.pack, besideHim(l, where.ground, b.player.at), events)
      return set(b, { ...next, does: 'comes', since: b.tick, at: besideHim(l, where.ground, b.player.at) })
    case 'pair': {
      // One place near him an ask, first on the side they are, for not every one has a way to it.
      const { at } = b.player, turn = PLACES[Math.floor(b.tick / ASKS) % PLACES.length]!, way = exact.atan2(where.at.z - at.z, where.at.x - at.x) + turn
      const prowl = b.tick % ASKS !== 0 ? null : comesHome(level, b, where.pack.id, { x: at.x + exact.cos(way) * H.pair.off, z: at.z + exact.sin(way) * H.pair.off }, H.pair.hurries)
      return prowl === null ? set(b, next) : set({ ...b, prowl }, { ...next, does: 'gone', since: b.tick, came: b.tick })
    }
    case 'big': {
      const to = b.tick % ASKS !== 0 ? null : across(level, l, b.player.at), walks = to === null ? null : homeward(level, b, to)
      return walks === null ? set(b, next) : set({ ...b, headline: walks }, { ...next, does: 'gone', since: b.tick, came: b.tick })
    }
    case 'out': {
      const way = overItsGround(level, l, b.player.at)
      return way === null ? set(b, next) : set(b, { ...next, does: 'comes', since: b.tick, at: way.from, facing: toward(way.from, way.to), to: way.to, home: way.from })
    }
  }
}

/** A pair by its own mind: it comes to look where he stands, and is up if it lay. */
function looksHere(level: BreachLevel, b: BreachState, pack: LevelPack, at: Vec2, events: GameEvent[]): BreachState {
  const pair = b.actors.filter((a) => a.pack === pack.id && a.mode !== 'dead')
  if (b.prowl === undefined || pair.length === 0) return b
  const rooms = b.rooms === undefined ? undefined : { ...b.rooms, zones: b.rooms.zones.map((z, i) => ({ ...z, risen: z.risen.map((r, k) => (r === null && level.rooms![i]!.pens[k]!.keeps?.pack === pack.id ? b.tick : r)) })) }
  return { ...b, prowl: setLooking(level, b.prowl, pack.id, at, pair, b.tick, events), ...(rooms === undefined ? {} : { rooms }) }
}

/** Whether he stands at the gate a pen is gone into by, and what lies below its zone is still to be done. */
function waitsToGoIn(level: BreachLevel, b: BreachState, pen: PenId): boolean {
  return level.rooms?.some((r, z) => b.rooms?.zones[z]?.thrownAt === undefined && r.pens.some((h) => h.pen === pen && h.fence === 'whole' && distance(b.player.at, onFoot(h).outside) < H.gate.by)) === true
}

/** What has come, one tick on: along the fence with him, away as he goes; the one that is out over its ground and out again. */
function goesOn(level: BreachLevel, b: BreachState, n: HomeNight, shot: boolean): HomeNight {
  if (n.does === 'gone') return n
  const l = level.loved!.find((x) => x.pen === n.pen), where = l === undefined ? null : whereIs(level, b, l)
  if (l === undefined || where === null) return n
  const you = b.player.at, away = Math.min(offGround(you, squareOf(level, n.pen)!), where.is === 'kept' ? offGround(you, where.ground) : Infinity)
  const leaves = away > H.leaves || shot || !nothingAfterHim(b) || underGround(level, b.player) || (n.does === 'stands' && b.tick - n.since > ticks(H.gate.stands) && waitsToGoIn(level, b, n.pen))
  if (where.is === 'kept') {
    // Whatever he does, it finishes what it has.
    if (eatsYet(n.fed, b.tick)) return n
    if (leaves) return { pen: n.pen, does: 'quiet', still: 0, since: b.tick, left: b.tick, ...(n.called === undefined ? {} : { called: n.called }), ...(n.came === undefined ? {} : { came: n.came }) }
    const at = besideHim(l, where.ground, you), along = distance(at, n.at!) > H.along, moved = along ? at : n.at!, left = distance(where.at, moved)
    // How far it had to go a little while ago: it has come no nearer.
    const asks = (b.tick - n.since) % ticks(H.heldUp) === 0, there = left <= 1.2 || (!along && asks && n.toGo !== undefined && left > n.toGo - 0.4)
    if (n.does === 'comes' && !there && asks && !along) return { ...n, toGo: left }
    if (there && n.does === 'comes') return { ...n, at: moved, does: 'stands', since: b.tick, came: n.came ?? b.tick }
    if (!along) return n
    const { toGo: _l, ...rest } = n
    return { ...rest, at: moved, does: 'comes', since: b.tick }
  }
  if (where.is !== 'out' || n.at === undefined || n.to === undefined || n.home === undefined) return { ...n, does: 'gone', since: b.tick }
  const near = distance(n.at, you) < H.out.to * 0.55
  if (n.does === 'goes' || n.does === 'runs') {
    if (distance(n.at, n.home) < 0.6) return { ...n, does: 'gone', since: b.tick, left: b.tick }
    return walked(n, n.home, shot || near ? 'runs' : n.does, b)
  }
  if (leaves || near) return { ...n, does: shot || near || !nothingAfterHim(b) ? 'runs' : 'goes', since: b.tick, came: n.came ?? b.tick }
  if (n.does === 'stands') return b.tick - n.since > ticks(H.out.stands) ? { ...n, does: 'goes', since: b.tick } : { ...n, facing: turned(n.facing ?? 0, toward(n.at, you)) }
  return distance(n.at, n.to) < 0.4 ? { ...n, does: 'stands', since: b.tick, came: n.came ?? b.tick } : walked(n, n.to, 'comes', b)
}
const turned = (from: number, to: number): number => { const off = turnedBy(from, to), most = H.out.turns * TICK_SECONDS; return from + Math.max(-most, Math.min(most, off)) }
function walked(n: HomeNight, to: Vec2, does: HomeNight['does'], b: BreachState): HomeNight {
  const at = n.at!, way = toward(at, to), facing = turned(n.facing ?? way, way), left = distance(at, to), go = Math.abs(turnedBy(facing, way)) > 0.9 ? 0 : Math.min(left, (does === 'runs' ? H.out.runs : H.out.walks) * TICK_SECONDS)
  return { ...n, at: left < 1e-6 ? to : add(at, scale(sub(to, at), go / left)), facing, ...(does === n.does ? {} : { does, since: b.tick }) }
}

/** Whether something so wide goes straight from one place to another over open ground, no bank or step on it higher than it takes. */
function open(level: BreachLevel, from: Vec2, to: Vec2, wide: number): boolean {
  const w = worldOf(level), long = distance(from, to), n = Math.max(1, Math.ceil(long / 1.5))
  let was = groundAt(level, from)
  for (let k = 0; k <= n; k++) {
    const p = add(from, scale(sub(to, from), k / n)), foot = groundAt(level, p)
    if (Math.abs(foot - was) > FELT.shown.strides.bank) return false
    was = foot
    if (collidersIn(w.set, { min: { x: p.x - wide, z: p.z - wide }, max: { x: p.x + wide, z: p.z + wide } }, (c) => c.blocksMove && !isEdge(c) && !/^land:(hedge|bed|thicket|reeds):/.test(c.id)).some((c) => signedDistance(c.shape, p).distance < wide)) return false
  }
  return true
}

/** The way one that is out comes over its own ground to him: from the dark on the other side of it to some way before him; null: nowhere here. */
export function overItsGround(level: BreachLevel, l: LovedPen, you: Vec2): { readonly from: Vec2; readonly to: Vec2 } | null {
  const ground = squareOf(level, l.pen)!, mid = { x: (ground.min.x + ground.max.x) / 2, z: (ground.min.z + ground.max.z) / 2 }, wide = H.out.clear, base = exact.atan2(mid.z - you.z, mid.x - you.x)
  for (const turn of [0, 0.18, -0.18, 0.36, -0.36, 0.55, -0.55, 0.75, -0.75]) for (const near of [H.out.to, H.out.to + 4, H.out.to - 4, H.out.to + 8]) {
    const on = { x: exact.cos(base + turn), z: exact.sin(base + turn) }, to = add(you, scale(on, near)), inside = halfOf(l) + 1
    if (distance(within(to, ground, inside), to) > 0.1) continue
    for (const swing of [0, 0.3, -0.3, 0.6, -0.6]) for (const far of [H.out.from, H.out.from - 8, H.out.from - 16]) {
      const from = add(you, { x: exact.cos(base + turn + swing) * far, z: exact.sin(base + turn + swing) * far })
      if (distance(within(from, ground, 1), from) > 0.1 || !open(level, from, to, wide)) continue
      return { from, to }
    }
  }
  return null
}

/** Where the night's large one stands for him at its own pen: on its ground across from him, or beyond it; null: it can stand nowhere there. */
function across(level: BreachLevel, l: LovedPen, you: Vec2): Vec2 | null {
  const ground = squareOf(level, l.pen)!, mid = { x: (ground.min.x + ground.max.x) / 2, z: (ground.min.z + ground.max.z) / 2 }, base = exact.atan2(mid.z - you.z, mid.x - you.x)
  for (const turn of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) for (const far of H.big.from) {
    const at = bigComesTo(level, add(you, { x: exact.cos(base + turn) * far, z: exact.sin(base + turn) * far }))
    if (at !== null && distance(at, you) > BIG_ONE_NIGHT.home.nearest + 1) return { x: at.x, z: at.z }
  }
  return null
}

export interface Track { readonly at: Vec2; readonly facing: number; readonly of: Exclude<PrintOf, 'many'> }
const printOf = (s: LovedPen['species']): Track['of'] => (s === 'velociraptor' || s === 'gallimimus' ? 'raptor' : s === 'dilophosaurus' ? 'crested' : s === 'tyrannosaurus' ? 'king' : 'heavy')
const tracks = new WeakMap<BreachLevel, Map<number, readonly Track[]>>()
/** Of one that is not in its pen: its round inside the fence, as it walked it all the time it lived there, and out by the gap; and round the fence from without, for it has been back. Every foot on open ground. */
export function tracksOf(level: BreachLevel, l: LovedPen): readonly Track[] {
  let known = tracks.get(level)
  if (known === undefined) tracks.set(level, (known = new Map()))
  let all = known.get(l.pen)
  if (all === undefined) {
    const sq = squareOf(level, l.pen)!, i = H.round.inside, of = printOf(l.species), P = TIDE.prints[of], w = worldOf(level)
    const ringAt = (by: number): Vec2[] => [{ x: sq.min.x + by, z: sq.min.z + by }, { x: sq.max.x - by, z: sq.min.z + by }, { x: sq.max.x - by, z: sq.max.z - by }, { x: sq.min.x + by, z: sq.max.z - by }], ring = ringAt(i), without = ringAt(-H.round.outside)
    const free = (p: Vec2): boolean => !collidersIn(w.set, { min: { x: p.x - 0.5, z: p.z - 0.5 }, max: { x: p.x + 0.5, z: p.z + 0.5 } }, (c) => c.blocksMove && !isEdge(c)).some((c) => signedDistance(c.shape, p).distance < 0.4)
    const along = (at: (s: number) => Vec2, long: number, wobble: boolean): Track[] => Array.from({ length: Math.floor(long / P.stride) }, (_, k): Track => {
      const s = k * P.stride, p = at(s), on = sub(at(s + 0.5), p), n = Math.max(1e-6, exact.hypot2(on.x, on.z)), side = { x: -on.z / n, z: on.x / n }, off = (k % 2 === 0 ? 1 : -1) * P.apart + (wobble ? 0.5 * exact.sin(s / 7.3) : 0)
      return { at: add(p, scale(side, off)), facing: exact.atan2(on.x, on.z) + (k % 2 === 0 ? 1 : -1) * 0.09, of }
    }).filter((t) => free(t.at))
    const round = along((s) => alongRing(ring, s), ringLength(ring), true), gate = hatchOf(level, l.pen)?.gate
    const goes = gate === undefined || gate.outside === undefined ? [] : ((): Track[] => {
      const out = sub(gate.outside, gate.inside), n = Math.max(1e-6, exact.hypot2(out.x, out.z)), from = add(gate.inside, scale(out, -i / n))
      return along((s) => add(from, scale(out, s / n)), i + n + H.round.goesOut, false)
    })()
    // Not one that got away days ago.
    const back = level.animals.find((a) => a.pen === l.pen)?.away === true ? [] : along((s) => alongRing(without, s), ringLength(without), true)
    known.set(l.pen, (all = [...round, ...goes, ...back]))
  }
  return all
}
/** Those whose pens stand without them: their round is seen in the ground. */
export const notAtHome = (level: BreachLevel, b: Pick<BreachState, 'actors' | 'headline'>, l: LovedPen): boolean => { const w = whereIs(level, b, l); return w.is !== 'kept' || hatchOf(level, l.pen)?.stall !== undefined }

/** Whose voice is heard, and from where: the way it is, no farther off than one hears. */
export function voiceOf(level: BreachLevel, b: BreachState, n: HomeNight): Vec2 | null {
  const l = level.loved!.find((x) => x.pen === n.pen)
  if (l === undefined) return null
  const w = whereIs(level, b, l), you = b.player.at
  if (w.is === 'away' || w.is === 'dead') return null
  const at = w.is === 'out' ? (n.at ?? (() => { const g = squareOf(level, l.pen)!; return add(you, scale(sub({ x: (g.min.x + g.max.x) / 2, z: (g.min.z + g.max.z) / 2 }, you), 1.6)) })()) : w.at, d = distance(at, you)
  return d <= H.voice ? at : add(you, scale(sub(at, you), H.voice / d))
}
