/**
 * The coordinating session's ruling R222 (2026-12-22; night-step-52: "A few steps past the gate, mid stride, a card. No last
 * look back, no chase"): the way out's last moment (GATE_LEAVE). Through the town's gate the night is won. For a few
 * seconds the rules walk you on out of the gap and turn you back to it as its leaves come together; what was after you as
 * you passed runs on to them and hits the other side; then the night ends. Your input is not asked for and nothing lands.
 */
import { IDLE_INPUT, type BreachState, type FirstPersonInput, type PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { ActorId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GateLeave, WayLevel } from '../../contract/way.ts'
import { GATE_LEAVE, GATE_WARNS, TOWN_GATE } from '../data/mapNight.ts'
import { BITE } from '../data/opening.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { gapHalf, gateFrame, gateParted } from './gateWay.ts'
import { drawnBearings, tightened } from './mapNight.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { HEIGHTS } from '../data/ground.ts'
import { floorAt, groundAt, inTheWay, isEdge, worldOf } from '../ground/world.ts'
import { stride, wrapAngle } from './player.ts'
import { bigGoes } from './animals/bigWay.ts'
import { IGNORING } from './animals/step.ts'
import { stooped } from './stoop.ts'
import { aloft, underGround } from './aloft.ts'
import { stepPackAnimals, preyOf } from './animals/pack.ts'
import { litAt } from './sight.ts'
import { downTheWay, gunGiven, stepTown, townOf, townOver } from './townRoad.ts'

/** The level with the town's gate: every night that is leaving by it. */
type GateLevel = BreachLevel & { readonly way: WayLevel }

/** The point of the gate's own frame (gateFrame) in the world. */
export function fromGateFrame(way: Pick<WayLevel, 'town'>, across: number, out: number): Vec2 {
  const { at, yaw } = way.town.gate
  const c = exact.cos(yaw)
  const s = exact.sin(yaw)
  return { x: at.x + across * c - out * s, z: at.z - across * s - out * c }
}

/** Whether what hits the leaves is one of the large ones: the big one, or an animal of no pack. */
export const heavy = (b: Pick<BreachState, 'actors'>, by: NonNullable<GateLeave['after']>): boolean => by === 'headline' || b.actors[by]?.pack === null

/** R335: whether his last steps are his own. */
const ownSteps = (b: Pick<BreachState, 'hands'>): boolean => GATE_LEAVE.free.on && b.hands !== undefined

/** What was after you as you passed: the big one coming near, else the nearest animal awake to you, on its feet and near. */
export function after(level: BreachLevel, b: BreachState, gate: Vec2): GateLeave['after'] {
  const big = b.headline
  if (level.bigOne !== undefined && (big.phase === 'called' || big.phase === 'striking') && distance(big.at, gate) <= (ownSteps(b) ? GATE_LEAVE.free.big : GATE_LEAVE.after.big)) return 'headline'
  const near = b.actors.filter((a) => a.mode !== 'dead' && a.mode !== 'stunned' && b.attention[a.id]?.state === 'hostile' && distance(a.at, gate) <= GATE_LEAVE.after.pack)
  if (near.length === 0) return undefined
  return near.reduce((best, a) => (distance(a.at, gate) < distance(best.at, gate) ? a : best)).id
}

/** The tick you pass the gate: the night begins to close. Null: GATE_LEAVE is off, the night ends at once. */
export function passGate(level: GateLevel, b: BreachState, events: GameEvent[]): BreachState | null {
  const by = after(level, b, level.way.town.gate.at)
  const free = ownSteps(b) ? { free: true as const } : {}
  if (lasts({ after: by, ...free }) <= 0) return null
  const { at, yaw, pitch } = b.player
  events.push({ kind: 'gatePassed', at: level.way.town.gate.at })
  const leaving: GateLeave = { since: b.tick, from: { at, yaw, pitch, pace: b.player.stance === 'sprint' ? PLAYER.sprint : PLAYER.walk }, ...(by === undefined ? {} : { after: by }), ...free }
  // The paper comes down and nothing is held: there is nothing more to do with your hands.
  return { ...b, leaving, holding: null, noises: [], map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null } }
}

/** How long the night takes to close (GATE_LEAVE.seconds). */
export const lasts = (l: Pick<GateLeave, 'after' | 'free'>): number => (l.free === true ? GATE_LEAVE.free : GATE_LEAVE).seconds[l.after === undefined ? 'quiet' : 'struck']

/** When its leaves begin to come and meet, and when what is after him is at them, seconds after he passed. */
export const leavesOf = (l: Pick<GateLeave, 'free'>): { readonly from: number; readonly to: number } => (l.free === true ? GATE_LEAVE.free.leaves : GATE_LEAVE.leaves)
const hitsOf = (l: Pick<GateLeave, 'free'>): readonly number[] => (l.free === true ? GATE_LEAVE.free.hits : [GATE_LEAVE.hit.at])

/** R335: how far the picture has gone to black, and how many of the town's lamps burn, `t` seconds after he passed. */
export const leavingFade = (l: GateLeave, t: number): number => (l.goes === undefined ? 0 : share(t - (l.goes - l.since) / TICK_HZ, 0, GATE_LEAVE.free.fade - 0.15))
export const townLampsLit = (l: GateLeave, t: number): number => Math.max(0, Math.floor(l.free !== true ? t / GATE_LEAVE.lamps.every
  // R335: lit as he comes out; gone with the blow, or the slam; and back one by one.
  : t < (l.after === undefined ? GATE_LEAVE.free.leaves.to : GATE_LEAVE.free.hits[0]!) ? GATE_LEAVE.lamps.along.length : 1 + (t - GATE_LEAVE.free.lampsFrom) / GATE_LEAVE.free.every))

/** Seconds since you passed. */
export const leavingFor = (b: Pick<BreachState, 'tick'>, l: GateLeave): number => (b.tick - l.since) / TICK_HZ

const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)))
const smooth = (k: number): number => k * k * (3 - 2 * k)
const turned = (from: number, to: number, k: number): number => wrapAngle(from + wrapAngle(to - from) * k)

/** Where you stand and look `t` seconds after you passed, on from where you passed (GATE_LEAVE.walk and look). */
export function leavingPose(way: Pick<WayLevel, 'town'>, l: GateLeave, t: number, struck = false): { readonly at: Vec2; readonly yaw: number; readonly pitch: number } {
  const { walk, look } = GATE_LEAVE
  const start = gateFrame(way, l.from.at)
  // On from the pace you came at, to a stop.
  const u = share(t, 0, walk.seconds)
  const pace = (l.from.pace * walk.seconds) / (start.out + walk.out)
  const k = pace * u * (1 - u) * (1 - u) + smooth(u)
  const { hit } = GATE_LEAVE
  const started = struck ? hit.recoil * smooth(share(t, hit.at, hit.at + 0.2)) : 0
  const at = fromGateFrame(way, start.across * (1 - k), start.out + (-walk.out - start.out) * k - started)
  // The gate seen from the town's side is along its own yaw; the way out is the other way.
  const back = way.town.gate.yaw
  const backing = Math.abs(wrapAngle(l.from.yaw - back)) <= look.backing
  const ahead = turned(l.from.yaw, backing ? back : back + Math.PI, smooth(share(t, 0, look.ahead)))
  const toBack = smooth(share(t, look.from, look.to))
  // Turned by the right, where the ground beyond the gate lies open.
  const yaw = backing ? ahead : t < look.from ? ahead : wrapAngle(back + Math.PI - Math.PI * toBack)
  const pitch = l.from.pitch * (1 - smooth(share(t, 0, look.ahead))) + look.pitch * toBack
  return { at, yaw, pitch }
}

/** The leaves `t` seconds after you passed: 1 in the piers, 0 together; they start slowly and meet at speed, by their own weight. */
export function leavesOpen(l: Pick<GateLeave, 'free'>, t: number): number {
  const come = share(t, leavesOf(l).from, leavesOf(l).to)
  return 1 - come * come
}

/** How far the shut leaves are pushed toward the town, metres: in at the blow, back over GATE_LEAVE.hit.seconds with one swing past. */
export function leavesGive(b: Pick<BreachState, 'actors'>, l: GateLeave, t: number): number {
  const { hit } = GATE_LEAVE
  const k = hitsOf(l).findLastIndex((at) => t >= at)
  if (l.after === undefined || k < 0) return 0
  const since = t - hitsOf(l)[k]!
  return ((heavy(b, l.after) ? hit.jolt.big : hit.jolt.pack) / (k + 1)) * exact.cos((since / hit.seconds) * 3 * Math.PI) * Math.max(0, 1 - since / hit.seconds)
}

/** How near the gate's line an animal's middle comes with its head at the leaves, metres: half its length and a hand's breadth. */
export const reach = (kind: keyof typeof BITE.lengthMetres): number => BITE.lengthMetres[kind] / 2 + 0.6

/**
 * Where an animal in the gap's way stands: its head no farther than the leaves, which come together in front of it (the
 * rules' own stop, WAY_BODIES.gate, holds its middle alone, and a tyrannosaur's head stood 5 m out through the shut steel).
 */
export function heldBack(way: Pick<WayLevel, 'town'>, at: Vec2, kind: keyof typeof BITE.lengthMetres): Vec2 {
  const { across, out } = gateFrame(way, at)
  const least = reach(kind)
  return out <= -TOWN_GATE.gap.deep || out >= least || Math.abs(across) > TOWN_GATE.gap.half + 2 ? at : fromGateFrame(way, across, least)
}

/** Whether the lamps under the lintel are out, at a large one's blow (GATE_LEAVE.hit.dark). */
export const lampsOut = (b: Pick<BreachState, 'actors'>, l: GateLeave, t: number): boolean =>
  // R335: with the blow, or the slam where nothing is after him, and not on again: the light that comes back is the town's.
  l.free === true ? t >= (l.after === undefined ? GATE_LEAVE.free.leaves.to : GATE_LEAVE.free.hits[0]!)
    : l.after !== undefined && heavy(b, l.after) && GATE_LEAVE.hit.dark.some(([from, to]) => t - GATE_LEAVE.hit.at >= from! && t - GATE_LEAVE.hit.at < to!)

/** Every animal where it stands, done with him. */
function quietBehind(b: BreachState): BreachState {
  if (b.prowl?.some((m) => m.knows !== 'unaware') !== true && b.headline.phase === 'away') return b
  const { goal: _g, way: _w, until: _u, ...big } = b.headline
  return {
    ...b, headline: { ...big, phase: 'away' }, attention: b.attention.map(() => IGNORING),
    actors: b.actors.map((a) => (a.mode === 'dead' || a.pack === null ? a : { ...a, mode: 'prowl' as const, timer: 0, prowl: { does: 'listens' as const, since: b.tick } })),
    ...(b.prowl === undefined ? {} : { prowl: b.prowl.map((m) => ({ pack: m.pack, knows: 'unaware' as const, since: b.tick, sure: 0, along: m.along })) }),
  }
}

/** What he stands on at `p` in these steps of his, his feet as high as `before`: the planks of a footbridge too. A brook runs under some gates, and his last steps were in its bed (a zone's of island 1031, 2026-12-30). */
const footAt = (level: BreachLevel, p: Vec2, before: PlayerState): number => floorAt(worldOf(level), p, before.feet ?? groundAt(level, before.at))
/** Whether something stands at `p` out there: the visitor centre, a rock; not the gate he has come out by, nor the edge of the site. */
const stands = (level: BreachLevel, p: Vec2, before: PlayerState): boolean => {
  const y = footAt(level, p, before), r = PLAYER.radius
  return collidersIn(worldOf(level).set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove && c.lets !== 'person' && !isEdge(c) && !/^(way:gate|seen:way:gate|site)[:#]/.test(c.id) && inTheWay(c, y, HEIGHTS.you.stand)).some((c) => signedDistance(c.shape, p).distance < r)
}

/**
 * R335, R339: one step of his own at a gate `way`, its leaves `parted` so far: between them wherever he fits, and where he likes beyond. `out`: it is shutting behind him,
 * and he does not go back to it.
 */
export function goesOn(level: BreachLevel, way: Pick<WayLevel, 'town'>, before: PlayerState, parted: number, input: FirstPersonInput, isOut: boolean): PlayerState {
  const { free } = GATE_LEAVE
  // In the gap nothing stands in his way (the shut leaves' body does, which stays when they are open), and beyond it the night's ground ends on some parks
  // a step out: the road and its verges are his, up to what is seen to stand there. (Till 2026-12-23 he was held 16 m out, in the open.)
  const s = stride(before, input, TICK_SECONDS)
  const { fireHeld: _held, stoppedMetres: _stopped, ...body } = { ...before, yaw: s.yaw, pitch: s.pitch, stance: s.stance, sprintLeft: s.sprintLeft }
  const { across, out } = gateFrame(way, add(before.at, scale(s.dir, s.metres)))
  const to = Math.max(-free.road.out, isOut ? Math.min(out, -free.step) : out)
  const was = gateFrame(way, before.at)
  // Whoever came round the gate's side is not put on the road: he comes to it by himself.
  const half = to > -TOWN_GATE.gap.deep ? Math.max(0, Math.min(TOWN_GATE.gap.half - 0.5, gapHalf(parted))) : Math.max(free.road.half, Math.abs(was.across))
  const aside = Math.max(-half, Math.min(half, across))
  const ways = to > -TOWN_GATE.gap.deep ? [] : [[aside, to], [was.across, to], [aside, was.out]].map(([a, o]) => fromGateFrame(way, a!, o!))
  const at = to > -TOWN_GATE.gap.deep ? fromGateFrame(way, aside, to) : (ways.find((p) => !stands(level, p, before)) ?? (stands(level, before.at, before) ? ways[0]! : before.at))
  return { ...body, at, inside: null, underground: null, ...(level.heights === undefined ? {} : { feet: footAt(level, at, before) }), ...stooped(before, s.stance), walkedMetres: before.walkedMetres + distance(before.at, at), cooldown: Math.max(0, before.cooldown - 1) }
}

/**
 * His step in the gap of the gate he leaves by, once its leaves have parted wide enough for him where he is (their body, which stays when they are open, stops what
 * hunts him and not him: new-1 ran 2 s against nothing he could see, 2026-12-23), and just beyond it. Null: he is not there.
 */
export function throughTheGap(level: BreachLevel, b: BreachState, input: FirstPersonInput): { readonly player: PlayerState; readonly walkedCells: number } | null {
  const { way } = level, { player } = b, parted = gateParted(b)
  if (way === undefined || level.road?.ends.some((e) => e.to === 'town') === false || !ownSteps(b) || !TOWN_GATE.comes.on || parted <= 0 || underGround(level, player) || player.up !== undefined || aloft(level, player)) return null
  const { across, out } = gateFrame(way, player.at)
  if (out > GAP || out < -TOWN_GATE.comes.beyond || Math.abs(across) > (out > -TOWN_GATE.gap.deep ? gapHalf(parted) : GATE_LEAVE.free.road.half)) return null
  return { player: goesOn(level, way, player, parted, input, false), walkedCells: 0 }
}
/** The leaves' body, with a person's own, reaches so far before the line. */
const GAP = 1.6

/** The gates one can go out by from here, that stand open or are parting: the one of this ground, and those at a road's far ends. */
function openGates(level: BreachLevel, b: Pick<BreachState, 'tick' | 'mapNight'>): readonly Pick<WayLevel, 'town'>[] {
  const ends = (level.road?.ends ?? []).filter((e) => e.to !== null && e.to !== 'town').map((e) => ({ town: { cell: level.door, at: e.at, gate: { at: e.at, yaw: e.yaw } } }))
  return level.way !== undefined && gateParted(b) > 0 && (level.road === undefined || level.road.ends.some((e) => e.to === 'town')) ? [...ends, level.way] : ends
}
/** Whether he stands on an open gate's steel, its lintel over him: from five metres off neither its piers nor its name is in the frame, and one went through without knowing it. */
export function underGate(level: BreachLevel, b: Pick<BreachState, 'tick' | 'mapNight' | 'hands' | 'player'>, at: Vec2 = b.player.at): Vec2 | null {
  if (b.hands === undefined || underGround(level, b.player)) return null
  const way = openGates(level, b).find((w) => { const { across, out } = gateFrame(w, at); return Math.abs(across) <= TOWN_GATE.gap.half && Math.abs(out) <= TOWN_GATE.comes.under })
  return way === undefined ? null : way.town.gate.at
}

/**
 * Whether he goes on along the road, away from the gate `way` and `on` metres past it: by his own feet, or against something that stands in the way of them; held by that, a step or
 * two past the gate is enough (2026-12-25: a ditch's edge 2.4 m behind the hatchery's gate held whoever walked straight on, and the night stood still).
 */
export function goesAway(way: Pick<WayLevel, 'town'>, before: PlayerState, player: PlayerState, input: FirstPersonInput, on: number): boolean {
  const out = (p: Vec2): number => gateFrame(way, p).out
  const held = distance(before.at, player.at) < 0.01, past = held ? Math.min(on, TOWN_GATE.comes.past) : on
  return out(player.at) <= -past && (out(player.at) < out(before.at) - 0.01 || (input.moveZ > 0 && out(add(player.at, forward(player.yaw))) < out(player.at) - 0.5))
}

/**
 * His paper past a gate, where the night's own step no longer goes: up while M is held (R369; far-6, 231: "In the town I pressed M and no map came"), and his mark on it (three of four, 2027-01-01: gone from the sheet past
 * every gate): he stands by a gate whose name he knows, so the ring is as small as it gets.
 */
export function paperPast(b: Pick<BreachState, 'map' | 'mapNight' | 'player'>, input: FirstPersonInput, events: GameEvent[]): Pick<BreachState, 'map'> & Partial<Pick<BreachState, 'mapNight'>> {
  if (b.map === null) return { map: null }
  const up = input.map === true, was = b.map.raisedSeconds > 0
  if (up !== was) events.push({ kind: up ? 'mapUp' : 'mapDown' })
  const map = { ...b.map, raisedSeconds: up ? b.map.raisedSeconds + TICK_SECONDS : 0, circle: null }
  if (b.mapNight === undefined) return { map }
  const mapNight = { ...b.mapNight, bearings: tightened(b.mapNight.bearings) }, { centre, radiusMetres } = drawnBearings(mapNight.bearings, b.player.at, b.player.yaw)
  return { mapNight, map: up ? { ...map, circle: { at: centre, radiusMetres } } : map }
}

/** One tick of leaving: you go on and look back, what is after you runs to the leaves, and `done` says the night ends now. */
export function stepLeave(level: GateLevel, given: BreachState, l: GateLeave, events: GameEvent[], input: FirstPersonInput = IDLE_INPUT): { readonly state: BreachState; readonly done: boolean } {
  const b = l.free === true && townOf(level) !== undefined ? { ...given, ...paperPast(given, input, events) } : given
  const t = leavingFor(b, l)
  const was = t - 1 / TICK_HZ
  const now = (at: number): boolean => was < at - 1e-9 && t >= at - 1e-9
  const gate = level.way.town.gate.at
  const pose = leavingPose(level.way, l, t, l.after !== undefined && heavy(b, l.after))
  const before = b.player
  const step = distance(before.at, pose.at)
  const { fireHeld: _held, stoppedMetres: _stopped, ...body } = before
  const town = l.free === true ? townOf(level) : undefined
  const player: PlayerState = town !== undefined && gateFrame(level.way, before.at).out <= -GATE_LEAVE.free.step ? downTheWay(level, town, b, input) : l.free === true ? goesOn(level, level.way, before, Math.min(gateParted(b), leavesOpen(l, t)), input, true) : { ...body, ...pose, inside: null, underground: null, walkedMetres: before.walkedMetres + step, stance: step * TICK_HZ > PLAYER.walk ? 'sprint' : 'walk', cooldown: Math.max(0, before.cooldown - 1) }
  if (Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(before.walkedMetres / PLAYER.strideMetres)) events.push({ kind: 'footstep', stance: player.stance })
  // R335: the blows over, what was there stands behind the steel and is not heard again.
  if (l.free === true && t > (l.after === undefined ? GATE_LEAVE.free.leaves.to : GATE_LEAVE.free.hits.at(-1)!) + 0.6) {
    if (town !== undefined) {
      const out = quietBehind({ ...b, player, noises: [] }), leaving = stepTown(level, town, out, l, events, before.at)
      return { state: { ...out, leaving, ...(out.armed && gunGiven({ ...out, leaving }) ? { armed: false } : {}) }, done: townOver(out, leaving) }
    }
    const goes = l.goes ?? (t >= lasts(l) - GATE_LEAVE.free.fade && goesAway(level.way, before, player, input, GATE_LEAVE.free.away) ? b.tick : undefined)
    return { state: quietBehind({ ...b, player, noises: [], ...(goes === undefined ? {} : { leaving: { ...l, goes } }) }), done: goes !== undefined && (b.tick - goes) / TICK_HZ >= GATE_LEAVE.free.fade - 1e-9 }
  }
  // The animals go on as they were, against a gate whose leaves stop them (WAY_BODIES.gate); what would land, does not.
  const animals = stepPackAnimals(level, { tick: b.tick, player, from: before.at, shotFrom: null, shotHit: null, noises: [], actors: b.actors, attention: b.attention, headline: b.headline, walkedCells: 0, unarmed: !b.armed, doorGrace: false, lit: litAt(level, player.at), helpless: true }, b.fight, preyOf(b))
  const big = level.bigOne?.species
  let state: BreachState = {
    ...b, player, noises: [], attention: animals.attention,
    actors: animals.actors.map((a) => ({ ...a, at: a.mode === 'dead' ? a.at : heldBack(level.way, a.at, a.kind) })),
    headline: big === undefined ? animals.headline : { ...animals.headline, at: heldBack(level.way, animals.headline.at, big) },
  }
  if (now(leavesOf(l).from - GATE_WARNS.shuts)) events.push({ kind: 'gateWarns', at: gate })
  if (now(leavesOf(l).from)) events.push({ kind: 'gateCloses', at: gate })
  if (now(leavesOf(l).to)) events.push({ kind: 'gateSlams', at: gate })
  // R335: from as far as it was it is there as they meet, its feet heard all the way.
  if (l.free === true && l.after === 'headline' && t < hitsOf(l)[0]!) {
    const to = fromGateFrame(level.way, 0, reach(big!))
    const gap = distance(state.headline.at, to)
    if (gap > 1) state = { ...state, headline: bigGoes(level, { ...state.headline, phase: 'striking' }, to, Math.min(16, gap / Math.max(0.2, hitsOf(l)[0]! - t)), b.tick) }
  }
  if (l.after !== undefined && hitsOf(l).some(now)) {
    // It is at the leaves, behind them: whatever it had left to run, its blow and its voice come from there.
    const large = heavy(b, l.after)
    const by: 'headline' | ActorId = l.after
    const at = fromGateFrame(level.way, 0, reach(by === 'headline' ? big! : state.actors[by]!.kind))
    state = by === 'headline' ? { ...state, headline: { ...state.headline, at } } : { ...state, actors: state.actors.map((a) => (a.id === by ? { ...a, at } : a)) }
    events.push({ kind: 'gateStruck', at: fromGateFrame(level.way, 0, 0.4), by, heavy: large, from: at })
  }
  return { state, done: t >= lasts(l) - 1e-9 }
}
