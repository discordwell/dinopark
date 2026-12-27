/**
 * The keeper rooms in the first-person frame (src/contract/room.ts; docs/design/round-11/rooms.md): above ground every zone's
 * hatches, keeper's gates, beds and masts that stand near enough to be seen; below it the zone you are under, whole. Their look
 * is branch home/room-art's, laid by roomPieces.ts and named there (ART). A thing stands on the ground of its place, and a
 * zone's room lies as much deeper as its lowest pen is sunk (depthUnder). A night without rooms gets nothing from here.
 */
import { usableOf } from '../breach/usable.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomHatch, RoomMove, RoomView, ZoneNight, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, LampView, OpeningMoment, Vec3 } from '../../contract/view.ts'
import type { WorldReach } from '../../contract/ownHands.ts'
import type { PenId } from '../../contract/ids.ts'
import { watched } from '../breach/room.ts'
import { moveSeconds, moveShare, rimShares } from '../breach/rooms.ts'
import type { RoomUsable } from '../breach/usable.ts'
import { atWheel, fromDoor } from '../breach/roomDoors.ts'
import { byClock, cardNow } from '../breach/timeClock.ts'
import { clockIn } from '../breach/behindHim.ts'
import { furnitureOf } from '../breach/roomFurniture.ts'
import { liftFloor } from '../breach/chair.ts'
import { depthUnder, hatchAt, hatchesOf, hatchOfPen, inTheRoom, atLeaf, ladderAt, machineAt, planOf, tunnelLegs, zoneBelow } from '../breach/roomPlace.ts'
import { groundAt } from '../ground/world.ts'
import { eyeHeightOf } from '../ground/sight.ts'
import { BOLT_AREAS } from '../data/journey.ts'
import { PLAYER } from '../data/breach.ts'
import { ALL_CLEAR, FIRST_DOWN, HATCH_PEEK, KEEPER_GATE, LADDER, ROOM, ROOM_LOOK } from '../data/room.ts'
import { FURNITURE, HATCH_OPEN, ROOM_ART } from '../data/roomArt.ts'
import { HAPPENS } from '../data/tunnelHappens.ts'
import { TICK_HZ } from '../data/scale.ts'
import { WARNING } from '../data/look.ts'
import { CLEAR_SOUND, KEEPER_SOUND } from '../data/sound.ts'
import { HALL_SOUND } from '../data/hallSound.ts'
import { beatsOf, STIRS } from '../data/sirens.ts'
import { add, distance, forward, length, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { acrossWheel } from './acrossWheel.ts'
import { entity, v3 } from './parkPlan.ts'
import { breathes, DRESSES } from './roomDress.ts'
import { withGaps } from './bottleView.ts'
import { hallLife, hallMoments, windTurns } from './hallView.ts'
import { slingNow } from './unaskedView.ts'
import { lampOut, tunnelMoments, tunnelThings } from './belowView.ts'
import { hoistNow, mouthVariant, pastTheNet, wayLit, wayMoments, waySigns, wayThings } from './wayInView.ts'
import { onTheWay, wayMouth } from '../breach/wayPlaces.ts'
import { WAY_SHAPE } from '../data/waysIn.ts'
import { chestThings } from './chestView.ts'
import { asksPush, rodeDark, rodeHeavy, trolleyMoments, trolleyThings } from './trolleyView.ts'
import { DINNER } from '../data/dinner.ts'
import { isAtIt } from '../breach/dinner.ts'
import { dinnerThings } from './dinnerView.ts'
import { inTunnel } from '../breach/tunnelHappens.ts'
import { currentIn, heldFor, nothingAtAll } from '../breach/sirens.ts'
import { sirenMoments } from './sirenView.ts'
import { hallWorkOf, workHand } from '../breach/hallAt.ts'
import { ART, FLOOR_Y, dressOf, facingAlong, plateOf, roomDoors, roomLife, roomPieces, shaftOf } from './roomPieces.ts'
import * as exact from '../geom/exactMath.ts'

type Rooms = Pick<BreachState, 'player' | 'rooms' | 'tick'>

/** The drop that puts the eye at the lid's gap (HATCH_PEEK), and the one past which the pen's ground is over it. */
const AT_LID = HATCH_PEEK.eyeMetres - PLAYER.eyeHeight
const UNDER_LID = AT_LID - 0.7

/** How high the eye rises as you go over a hatch's rim, metres. */
const OVER_RIM = 0.22
/** A lid shuts over you while your eye goes from the first of these below where it stood to the second. */
const LID_SHUTS = [-1.15, -2.9] as const

/** 540: hand under hand, a rung at a time, a rest on each: how far down, 0 to 1. */
const rungByRung = (u: number): number => { const k = Math.min(1, Math.max(0, u)) * FIRST_DOWN.rungs, i = Math.floor(k); return Math.min(1, (i + ease((k - i) / (1 - FIRST_DOWN.rests))) / FIRST_DOWN.rungs) }

/** How far down a ladder the eye is, from 0 on your feet in the pen to FLOOR_Y on the tunnel's floor: only while you are in its shaft (LADDER). */
function downTheLadder(b: Rooms): number {
  const move = b.rooms?.move
  if (move !== undefined && move.kind !== 'gate') {
    const t = moveShare(move, b.tick)
    if (move.kind === 'up') return AT_LID * (1 - t)
    if (move.kind === 'down') {
      const [from, to] = rimShares(move), u = (t - to) / (1 - to)
      return t < from ? 0 : t < to ? OVER_RIM * exact.sin((Math.PI * (t - from)) / (to - from)) : FLOOR_Y * (move.first === true ? rungByRung(u) : ease(u))
    }
    return move.kind === 'peek' ? FLOOR_Y + (AT_LID - FLOOR_Y) * ease((t - LADDER.footShare) / (1 - LADDER.footShare)) : AT_LID + (FLOOR_Y - AT_LID) * ease(t)
  }
  return b.rooms?.peek !== undefined ? AT_LID : b.player.underground !== null ? FLOOR_Y : 0
}

/** How much of a crouch the ladder takes from the eye, 0 to 1: on its rungs you hang at the same height however you came. */
function upright(b: Rooms): number {
  const move = b.rooms?.move
  if (move === undefined || move.kind === 'gate') return b.rooms?.peek !== undefined ? 1 : 0
  const t = moveShare(move, b.tick)
  if (move.kind === 'down') { const [from, to] = rimShares(move); return Math.min(ease((t - from) / (to - from)), ease((1 - t) / 0.25)) }
  return move.kind === 'peek' ? ease(t / LADDER.footShare) : ease((1 - t) / 0.4)
}

/** Your own way down a hatch while you are in it. */
const goingDown = (b: Pick<BreachState, 'rooms'>, zone: number, hatch: number): RoomMove | undefined => {
  const move = b.rooms?.move
  return move?.kind === 'down' && move.zone === zone && move.hatch === hatch ? move : undefined
}

/** Whether you are below ground under a zone's room: in a tunnel or the room or on its ladder, and not once your eye is out from under the lid, whichever way you are going. */
export const belowRoom = (level: BreachLevel, b: Rooms): boolean => level.rooms !== undefined && b.player.underground !== null && downTheLadder(b) < UNDER_LID

/**
 * How far the eye stands from where it would on level ground at 0, while your feet are not on it: on the floor below, as deep as the
 * zone's room lies; on a ladder; at a lid, by the ground of its pen. 0 on your feet (feetOf says how high those are).
 */
export function eyeDrop(level: BreachLevel, b: Rooms): number {
  const under = zoneBelow(level, b.player)
  if (under === undefined) return 0
  // R402: let down the shaft of the high land's hall he stands on the floor of a cabin; and stepping off it, from that to the hall's.
  if (b.player.up?.on === 'cabin') return liftFloor(level, b.player)
  const down = downTheLadder(b) + (PLAYER.eyeHeight - eyeHeightOf(b.player)) * upright(b)
  // Below the lid the room's own depth, above it the pen's ground: between the two, where a pen lies higher than its zone's lowest, the shaft is not seen.
  if (belowRoom(level, b)) return down - depthUnder(level, under)
  const on = b.rooms!.peek ?? b.rooms!.move
  return down + groundAt(level, on === undefined ? b.player.at : level.rooms![on.zone]!.hatches[on.hatch]!.at)
}

/** A pen of a zone whose fence stands whole and its gate shut, whatever today's night did to it (layZones' colliders). */
export const zonePen = (level: BreachLevel, pen: number): boolean => {
  const h = hatchOfPen(level, pen as PenId)?.at
  return h?.fence === 'whole' && h.stall === undefined
}

/** Pieces laid for a room at ROOM.floorDepthMetres, as deep as its zone's lies. */
const sunk = (level: BreachLevel, room: ZoneRoom, pieces: readonly EntityView[]): EntityView[] => {
  const by = depthUnder(level, room)
  return by === 0 ? [...pieces] : pieces.map((e) => ({ ...e, at: { ...e.at, y: e.at.y - by } }))
}
const insideMemo = new WeakMap<ZoneRoom, EntityView[]>()

/** R354: a tunnel's lamps with those out that the dark coming down it has reached. */
function darkened(b: BreachState, room: ZoneRoom, inside: readonly EntityView[], key: string): readonly EntityView[] {
  const below = b.rooms?.below, t = below?.at === undefined ? undefined : below.things.find((x) => x.hatch === below.at && x.what === 'dark' && x.since !== undefined)
  const rides = b.rooms?.trolleys?.some((x) => (x.happens?.what === 'dark' || x.happens?.what === 'heavy') && x.happens.since !== undefined) === true
  if (below?.at === undefined || ((t === undefined || (b.tick - t.since!) / TICK_HZ > HAPPENS.over.dark) && !rides)) return inside
  const lamp = `${key}:tunnel:${below.at}:lamp:`, metres = (e: EntityView): number => inTunnel(room, { x: e.at.x, z: e.at.z })?.metres ?? 0
  return inside.map((e) => (e.key.startsWith(lamp) && e.variant !== 2 && (lampOut(b, below.at!, metres(e), ROOM_ART.tunnel.lampEvery, inTunnel(room, b.player.at)?.metres) || (rides && (rodeDark(b, metres(e)) || rodeHeavy(b, metres(e))))) ? { ...e, variant: LAMP_OUT } : e))
}
/** The keepers' lamp with nothing burning in it (keeper.lamp), hanging as it did. */
const LAMP_OUT = 3

/**
 * What of the zones is drawn this tick: above, the hatches, keeper's gates, beds and masts near enough to be seen (ROOM_LOOK.seenMetres);
 * below, the zone you are under, whole. A mast's lamp burns once its all-clear is signalled.
 */
export function roomEntities(level: BreachLevel, b: BreachState, journey?: Pick<Journey, 'areas' | 'done' | 'seen'>): EntityView[] {
  if (level.rooms === undefined || b.rooms === undefined) return []
  const under = hatchOfPen(level, b.player.underground)
  const below = belowRoom(level, b)
  // Under the lid the block and the lid are round your own head.
  const lid = b.rooms.peek ?? (b.rooms.move?.kind === 'gate' || b.rooms.move?.kind === 'down' ? undefined : b.rooms.move)
  return level.rooms.flatMap((room, z) => {
    const night = b.rooms!.zones[z]!
    const key = `zone${z}:room`
    if (below) {
      if (under?.zone !== z) return []
      let inside = insideMemo.get(room)
      if (inside === undefined) insideMemo.set(room, (inside = sunk(level, room, roomPieces(level, room, key))))
      return [...pastTheNet(level, b, key, [...withGaps(b, darkened(b, room, room.hatches.some((h) => h.own !== undefined) ? inside.map((e) => wayLit(level, b, e)) : inside, key)), ...sunk(level, room, [
        ...room.hatches.map((h, i) => hatchOf(level, b, h, night, z, i, key, true)),
        ...roomDoors(level, room, b.rooms!.doors, key, (heldFor(night, b.tick) ?? 0) >= HALL_SOUND.work.bolts.after ? night.bolted : undefined, b.rooms!.dogs), ...roomLife(level, room, b.tick / TICK_HZ, key, slingNow(level, b, z) ?? stirNow(level, b, room, z), isAtIt(b) ? (level.bigOne!.pen as number) : null), ...dinnerThings(level, b, room, key),
        ...hallLife(level, b, room, z, key, FLOOR_Y), ...tunnelThings(level, b, room, key, FLOOR_Y), ...trolleyThings(b, room, key), ...wayThings(level, b, room, key), ...chestThings(level, b, room, z, key, FLOOR_Y), allClear(level, b, room, night, z, key, journey),
      ])])]
    }
    const near = (p: Vec2): boolean => distance(p, b.player.at) <= ROOM_LOOK.seenMetres
    const out: EntityView[] = []
    room.hatches.forEach((h, i) => {
      if (near(h.at) && !(lid !== undefined && lid.zone === z && lid.hatch === i)) {
        out.push(hatchOf(level, b, h, night, z, i, key, false))
        // The lid up and you at it: the shaft itself under it, down to its lamp and its floor.
        if (openTo(b, h, night, z, i)) out.push(shaftOf(level, h, `${key}:tunnel:${i}`, groundAt(level, h.at), room.hall !== undefined))
      }
      // A stall's half door is its house's own.
      if (h.fence !== 'broken' && h.stall === undefined && near(h.gate.at)) out.push(gateOf(level, b, h, night, i, key))
      // The bed and its heat lamp, in every pen whose fence stands (ZoneHatch.bed): turned so the lamp hangs in from the far side.
      if (h.bed !== undefined && near(h.bed)) out.push(entity(`${key}:bed:${i}`, ART.bed, at3(h.bed, groundAt(level, h.bed)), { facing: facingAlong({ x: h.at.x - h.bed.x, z: h.at.z - h.bed.z }) }))
    })
    const afar = (p: Vec2): boolean => distance(p, b.player.at) <= WAY_SIGN_SEEN
    out.push(...waySigns(level, afar), ...hoistNow(level, b, afar))
    if (near(room.mast.at)) out.push(entity(`${key}:mast`, ART.mast, at3(room.mast.at, groundAt(level, room.mast.at)), { variant: night.thrownAt === undefined ? 1 : 0 }))
    return out
  })
}

/** So far off an area's boards for its own way are drawn (R402). */
const WAY_SIGN_SEEN = 130
/** Whether a hatch stands open before you, so that you see down it. */
const openTo = (b: BreachState, h: RoomHatch, night: ZoneNight, zone: number, i: number): boolean =>
  goingDown(b, zone, i) !== undefined || (night.hatches[i]?.state === 'ajar' && distance(h.at, b.player.at) <= ROOM.reachMetres)

/**
 * 542 (ROOM_ART.lid): how far open the lid is `seconds` after he puts his weight under it, from `from` on: up, slower and slower, to its height, and over by itself. Then, as he goes down, it comes to again over his head,
 * past its height once more and shut, faster and faster.
 */
export function lidUp(seconds: number, from: number, takes: number = ROOM_ART.lid.up): number {
  const L = ROOM_ART.lid
  if (seconds < takes) return from + (L.height - from) * ease(seconds / takes)
  const f = (seconds - takes) / L.falls, after = (seconds - takes - L.falls) / (0.8 * L.falls)
  return f < 1 ? L.height + (L.over - L.height) * f * f : L.over - (after < 1 ? L.knock * exact.sin(Math.PI * after) : 0)
}
/** Whether E, held on, took him down: his weight was under the lid already. */
const heldDown = (b: BreachState, move: RoomMove): boolean => move.since - b.rooms!.zones[move.zone]!.hatches[move.hatch]!.since === Math.round(ROOM.ajarSeconds * TICK_HZ)
const liftsIn = (move: RoomMove): number => (move.first === true ? ROOM_ART.lid.slow : ROOM_ART.lid.up)
function lidOver(b: BreachState, move: RoomMove): number {
  const L = ROOM_ART.lid, k = Math.min(1, Math.max(0, (downTheLadder(b) - LID_SHUTS[0]) / (LID_SHUTS[1] - LID_SHUTS[0])))
  return Math.min(L.over * (1 - k * k), lidUp((b.tick - move.since) / TICK_HZ, heldDown(b, move) ? L.strains : L.ajar, liftsIn(move)))
}
/** How far a room's bay lies behind its wall, metres. */
const BAY = FURNITURE.kinds.bay.behind
/** An area's own hall has none; with that margin the lamps of the last five metres of every tunnel to it were out as well (seen on the page, 2026-12-27). */
const backOf = (room: Pick<ZoneRoom, 'hall'>): number => (planOf(room) === undefined ? BAY : 0.4)

/** How far the hand at a lid's edge has it up over its hand's width, a share of the lid's way: tried, let down, and tried again, till E takes it up. */
function triesLid(level: BreachLevel, b: BreachState, x: { readonly zone: number; readonly hatch: number }): number {
  const hatch = b.rooms!.zones[x.zone]!.hatches[x.hatch]!
  if (hatch.state !== 'ajar' || b.useHeld || b.player.underground !== null) return 0
  const works = usableOf(level, b)
  if (works?.kind !== 'wheel' || works.x.zone !== x.zone || works.x.hatch !== x.hatch) return 0
  const { lifts, everySeconds } = ROOM_ART.grip.rim
  return lifts * exact.square(Math.max(0, exact.sin((2 * Math.PI * (b.tick - hatch.since)) / TICK_HZ / everySeconds)))
}

/** How far open a lid stands ajar: a hand's width; from the pen a little more with his weight under it, E held on (ROOM.ajarSeconds), or as he tries it. */
function lidAjar(level: BreachLevel, b: BreachState, x: { readonly zone: number; readonly hatch: number }, below = false): number {
  const L = ROOM_ART.lid, age = (b.tick - b.rooms!.zones[x.zone]!.hatches[x.hatch]!.since) / TICK_HZ
  return L.ajar * ease(age / L.seconds) + (below ? 0 : b.useHeld ? (L.strains - L.ajar) * ease((age - L.seconds) / (ROOM.ajarSeconds - L.seconds)) : triesLid(level, b, x))
}

/** A hatch: its wheel, its lid; from below its underside, with what stands at its window. */
function hatchOf(level: BreachLevel, b: BreachState, h: RoomHatch, night: ZoneNight, zone: number, i: number, key: string, below: boolean): EntityView {
  const turn = Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds)
  const down = goingDown(b, zone, i)
  const lid = down !== undefined ? { clip: 'open' as const, clipTime: lidOver(b, down) } : night.hatches[i]?.state === 'ajar' ? { clip: 'open' as const, clipTime: lidAjar(level, b, { zone, hatch: i }, below) } : { clip: 'turn' as const, clipTime: turn }
  // R402: where an area's own way goes down there is no lid and no wheel.
  if (h.own !== undefined) return entity(`${key}:hatch:${i}`, 'keeper.way.mouth', at3(h.at, below ? 0 : groundAt(level, h.at)), { facing: hatchFacing(h), variant: mouthVariant(h), ...lid, clipTime: Math.min(1, lid.clipTime) })
  return entity(`${key}:hatch:${i}`, ART.hatch, at3(h.at, below ? 0 : groundAt(level, h.at)), { facing: hatchFacing(h), variant: below ? windowOf(b, h) : openTo(b, h, night, zone, i) ? HATCH_OPEN : 0, ...lid })
}

/** R402: in an area with a way of its own the lanterns of its pens' gates are out: their hatches are on the map, for whoever looks for them (gate.wicket). */
const WICKET_DARK = 1000
/** 541: how far a shut keepers' gate gives in its frame while he walks into it, radians: to its latch, shaking on it at first (KEEPER_GATE.gives). */
export function leafGives(b: Pick<BreachState, 'player'>, h: Pick<RoomHatch, 'gate'>): number {
  const { stoppedMetres, at, underground } = b.player, G = KEEPER_GATE.gives
  if (stoppedMetres === undefined || underground !== null || !atLeaf(h.gate, at)) return 0
  const t = stoppedMetres / PLAYER.walk
  return G.radians * (1 - exact.dies(9 * t)) + G.shakes * exact.sin(41 * t) * exact.dies(4 * t)
}
/** A keeper's gate in its fence. */
function gateOf(level: BreachLevel, b: BreachState, h: RoomHatch, night: ZoneNight, i: number, key: string): EntityView {
  const swung = night.gates[i]
  const since = swung === null || swung === undefined ? Infinity : (b.tick - swung) / TICK_HZ
  const gate = h.hold === 'out' ? { clip: 'bent' as const, clipTime: 0 } : since < KEEPER_GATE.openSeconds ? { clip: 'open' as const, clipTime: 0.6 * (1 - since / KEEPER_GATE.openSeconds) } : { clip: 'closed' as const, clipTime: leafGives(b, h) }
  // At the foot of a sunk pen's wall, on the level of the lane that comes to it.
  return entity(`${key}:wicket:${i}`, ART.wicket, at3(h.gate.at, groundAt(level, h.gate.outside)), { facing: facingAlong(forward(h.gate.facing)), variant: 200 + plateOf(level, h) + (wayMouth(level) === null ? 0 : WICKET_DARK), ...gate })
}

/** The all-clear at its wall, wound as far as it has been. */
function allClear(level: BreachLevel, b: BreachState, room: ZoneRoom, night: ZoneNight, zone: number, key: string, journey?: Pick<Journey, 'areas' | 'done' | 'seen'>): EntityView {
  const toWall = forward(room.lever.facing)
  const at = add(room.lever.at, scale(toWall, ROOM.leverOffWallMetres - ROOM_ART.clearBack))
  const share = Math.min(1, night.lever / ALL_CLEAR.seconds)
  const clip = night.thrownAt !== undefined ? { clip: 'dead' as const, clipTime: (b.tick - night.thrownAt) / TICK_HZ } : share > 0 ? { clip: 'hold' as const, clipTime: share } : { clip: 'on' as const, clipTime: ((windTurns(level, b, zone) ?? 0) % 1 + 1) % 1 }
  return entity(`${key}:panel`, ART.clear, at3(at, FLOOR_Y), { variant: journey === undefined ? boltsOf(b, zone) : areasBolts(journey), facing: facingAlong({ x: -toWall.x, z: -toWall.z }), ...clip })
}

/**
 * The drawn fences of the zone's pens stop either side of each keeper's gate (ROOM_LOOK.wicketSpanMetres, the gate's own
 * piece of fence drawn with it). `entities` are a pen's fence pieces as firstPersonView's penEntities lays them.
 */
export function keeperGaps(level: BreachLevel, entities: readonly EntityView[]): EntityView[] {
  const gates = level.rooms?.flatMap((r) => r.hatches.filter((h) => h.fence === 'whole' && h.stall === undefined))
  if (gates === undefined) return [...entities]
  const half = ROOM_LOOK.wicketSpanMetres / 2
  return entities.flatMap((e) => {
    const m = /^pen:(\d+):fence:/.exec(e.key)
    if (m === null || e.length === null) return [e]
    const h = gates.find((x) => x.pen === Number(m[1]))
    if (h === undefined) return [e]
    const alongX = Math.abs(exact.sin(e.facing)) < 0.5
    const [along, across, gAlong, gAcross] = alongX ? [e.at.x, e.at.z, h.gate.at.x, h.gate.at.z] : [e.at.z, e.at.x, h.gate.at.z, h.gate.at.x]
    if (Math.abs(across - gAcross) > 0.5 || Math.abs(gAlong - along) > e.length / 2) return [e]
    const pieces: [number, number][] = [[along - e.length / 2, gAlong - half], [gAlong + half, along + e.length / 2]]
    return pieces.filter(([a, b]) => b - a > 0.5).map(([a, b], i) => ({
      ...e,
      key: `${e.key}:keeper${i}`,
      at: alongX ? v3((a + b) / 2, e.at.y, e.at.z) : v3(e.at.x, e.at.y, (a + b) / 2),
      length: b - a,
    }))
  })
}

/** The kinds a window shows (the hatch's underside variants): grass and rain, then a raptor, a crested one, a large one. */
const AT_WINDOW: Readonly<Record<string, number>> = { velociraptor: 2, dilophosaurus: 3 }

/** What a hatch's window shows from below: 1 grass and rain, else the animal standing nearest it (ROOM.windowMetres). */
export function windowOf(b: Pick<BreachState, 'actors'>, h: Pick<RoomHatch, 'at'>): number {
  if (!watched(h.at, b.actors)) return 1
  const near = b.actors.filter((a) => a.mode !== 'dead').reduce((p, a) => (distance(a.at, h.at) < distance(p.at, h.at) ? a : p))
  return AT_WINDOW[near.kind] ?? 4
}

/** The way a hatch's wheel and slope face as drawn: toward its keeper's gate, where you come from. */
const hatchFacing = (h: RoomHatch): number => facingAlong(h.stall !== undefined ? forward(h.facing) : { x: h.gate.at.x - h.at.x, z: h.gate.at.z - h.at.z })

const ease = (t: number): number => {
  const k = Math.min(1, Math.max(0, t))
  return k * k * (3 - 2 * k)
}

/** The all-clear's variant (keeper.clear): a bolt on the town's gate for each keeper room, which is this one's, which are drawn. */
function boltsOf(b: Pick<BreachState, 'rooms'>, own: number): number {
  const zones = b.rooms!.zones
  return zones.length + 10 * own + 100 * zones.reduce((bits, z, i) => (i !== own && z.thrownAt !== undefined ? bits | (1 << i) : bits), 0)
}

/**
 * The same on the journey (R339), where the gate has a bolt for each area of the night, and on each the area's name (two strangers took the others for this hall's
 * own, which would fall in their time): those he has seen to, the one he is in, and the rest, a digit each past the hundred thousands (BOLT_AREAS).
 */
export function areasBolts({ areas, done, seen }: Pick<Journey, 'areas' | 'done' | 'seen'>): number {
  const here = seen.at(-1)!, order = [...done.filter((a) => a !== here), here, ...areas.filter((a) => a !== here && !done.includes(a))]
  const own = order.indexOf(here), names = order.reduceRight((n, a) => n * 10 + BOLT_AREAS.indexOf(a) + 1, 0)
  return areas.length + 10 * own + 100 * ((1 << own) - 1) + 100_000 * names
}

const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)

/** home/rooms: the lamp on each hatch's block and the heat lamp over each bed; signalled, a zone's mast lamp burns white over it, as the park's do by day. Below, each lamp is its own piece's light (roomPieces.ts). */
export function roomLamps(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): LampView[] {
  if (level.rooms === undefined || belowRoom(level, b)) return []
  const near = (p: Vec2): boolean => distance(p, b.player.at) <= ROOM_LOOK.seenMetres
  return level.rooms.flatMap((r, z) => {
    const out: LampView[] = []
    r.hatches.forEach((h, i) => {
      if (near(h.at)) {
        const at = turned(h.at, hatchFacing(h), ROOM_LOOK.hatchLampAside, -ROOM_LOOK.hatchLampBack)
        out.push({ key: `lamp:hatch:${z}:${i}`, at: v3(at.x, 0, at.z), lightY: groundAt(level, h.at) + ROOM_LOOK.hatchLampMetres, colour: ROOM_LOOK.lampColour, on: true, light: { power: ROOM_LOOK.hatchLampPower, mark: 'hatch' } })
      }
      if (h.bed !== undefined && near(h.bed)) out.push({ key: `lamp:bed:${z}:${i}`, at: v3(h.bed.x, 0, h.bed.z), lightY: groundAt(level, h.bed) + ROOM_LOOK.bedLampMetres, colour: ROOM_LOOK.bedLampColour, on: true, light: { power: ROOM_LOOK.bedLampPower, pool: 'ember' } })
    })
    if (b.rooms?.zones[z]?.thrownAt !== undefined) out.push({ key: `lamp:mast:${z}`, at: v3(r.mast.at.x, groundAt(level, r.mast.at) + ROOM_LOOK.mastLampMetres, r.mast.at.z), colour: ROOM_LOOK.lampColour, on: true })
    return out
  })
}

/** The frame's `room`: below or not, in the room, each hatch's turn, hand's width and glass, the all-clear: of the zone you are under, or the one whose room is nearest. */
export function roomViewOf(level: BreachLevel, b: BreachState): RoomView | undefined {
  if (level.rooms === undefined || b.rooms === undefined) return undefined
  const zone = hatchOfPen(level, b.player.underground)?.zone ?? level.rooms.reduce((best, r, z) => (distance(r.mast.at, b.player.at) < distance(level.rooms![best]!.mast.at, b.player.at) ? z : best), 0)
  const room = level.rooms[zone]!
  const night = b.rooms.zones[zone]!
  const below = belowRoom(level, b)
  const move = b.rooms.move
  const lid = b.rooms.peek !== undefined ? 1 : (move?.kind === 'peek' || move?.kind === 'back') && !below ? 1 : move?.kind === 'up' ? 1 - moveShare(move, b.tick) : 0
  return {
    below,
    inRoom: below && inTheRoom(room, b.player.at),
    ...(planOf(room) === undefined ? {} : { own: true as const }),
    ...(below && !inTheRoom(room, b.player.at) && (b.rooms!.doors ?? room.hatches.map((h) => (fromDoor(h, b.player.at) <= ROOM_ART.door.opens ? 1 : 0))).every((up) => up < 0.02) ? { behindDoor: { min: { x: room.room.at.x - room.room.half.x - backOf(room), z: room.room.at.z - room.room.half.z - backOf(room) }, max: { x: room.room.at.x + room.room.half.x + backOf(room), z: room.room.at.z + room.room.half.z + backOf(room) } } } : {}),
    deeper: depthUnder(level, room),
    ...(asksPush(b) ? { pushes: true as const } : {}),
    ...(currentIn(room, night, b.tick) === 1 ? {} : { current: currentIn(room, night, b.tick) }),
    ...(nothingAtAll(level, b) ? { still: true as const } : {}),
    hatches: room.hatches.map((h, i) => ({ turn: Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds), ajar: night.hatches[i]?.state === 'ajar', watched: watched(h.at, b.actors) })),
    lever: { share: Math.min(1, night.lever / ALL_CLEAR.seconds), thrown: night.thrownAt !== undefined },
    at: room.hatches.map((h) => ({ x: h.at.x, z: h.at.z })),
    ...(lid > 0 ? { lid } : {}),
  }
}

/**
 * Where your free hand goes to a thing of the rooms (usable.ts), and how far it has it: round with the knob of a hatch's wheel or the
 * all-clear's crank as the art turns them (zone.hatch, keeper.clear: ROOM_ART.grip), flat on a gate's push bar, on a ladder's rung.
 */
export function roomReachOf(level: BreachLevel, b: BreachState, u: RoomUsable): WorldReach {
  const G = ROOM_ART.grip
  if (u.kind === 'gate') return { grip: 'press', at: u.at, done: b.useHeld ? 1 : null, strain: 0 }
  if (u.kind === 'ladder') {
    const foot = FLOOR_Y - depthUnder(level, zoneBelow(level, b.player)!)
    return { grip: 'lever', at: v3(u.at.x, foot + G.rungMetres, u.at.z), done: null, strain: 0 }
  }
  // R433: to the bottle he looks at.
  if (u.kind === 'bottle') return { grip: 'take', at: v3(u.at.x, FLOOR_Y - depthUnder(level, zoneBelow(level, b.player)!) + u.at.y, u.at.z), done: null, strain: 0 }
  // R354: the cord, the lever, the lamp of an area's own hall: it goes with the hand, and gives with a will.
  if (u.kind === 'own') {
    const own = b.rooms!.zones[u.zone]!.own?.share ?? 0, work = hallWorkOf(level, u.zone)!, at = workHand(level.rooms![u.zone]!, work, b.player.at)
    return { grip: 'lever', at: v3(at.x, FLOOR_Y - depthUnder(level, level.rooms![u.zone]!) + at.y - HALL_PULL[work.what] * own, at.z), done: b.useHeld ? own : null, strain: b.useHeld && work.what !== 'lamp' ? 0.35 : 0 }
  }
  // R384: to the trolley's bar.
  if (u.kind === 'chest') return { grip: 'lever', at: v3(u.at.x, FLOOR_Y - depthUnder(level, level.rooms![u.use.zone]!) + u.at.y, u.at.z), done: null, strain: 0 }
  if (u.kind === 'card') return { grip: 'take', at: v3(u.at.x, FLOOR_Y - depthUnder(level, level.rooms![u.use.zone]!) + u.at.y, u.at.z), done: null, strain: 0 }
  if (u.kind === 'trolley') return { grip: 'lever', at: v3(u.at.x, FLOOR_Y - depthUnder(level, zoneBelow(level, b.player)!) + u.at.y, u.at.z), done: null, strain: 0 }
  // R435: to the bar of the other one, or its edge; and the lever of its lift, which goes down with the hand.
  if (u.kind === 'dinner') {
    const pull = u.part === 'lever' ? Math.min(1, (b.rooms!.dinner?.pull ?? 0) / DINNER.lift.pull) : 0
    return { grip: 'lever', at: v3(u.at.x, FLOOR_Y - depthUnder(level, zoneBelow(level, b.player)!) + u.at.y - 0.42 * pull, u.at.z), done: b.useHeld && pull > 0 ? pull : null, strain: b.useHeld && pull > 0 ? 0.5 : 0 }
  }
  const share = b.useHeld ? roomHoldShare(level, b) : null
  if (u.kind === 'wheel') {
    const { h } = u.x
    // R402: no wheel there: his hand has hold of the rope, the quilt's edge, the bolt, and it gives toward him.
    if (h.own !== undefined) {
      const { x, y, z } = WAY_SHAPE[h.own].handle, done = share ?? Math.min(1, b.rooms!.zones[u.x.zone]!.wheels[u.x.hatch]! / ROOM.wheelSeconds), up = b.rooms!.zones[u.x.zone]!.hatches[u.x.hatch]!.state === 'ajar', at = turned(h.at, hatchFacing(h), x, z + 0.12 * done)
      return { grip: 'lever', at: v3(at.x, groundAt(level, h.at) + y + 0.1 * done, at.z), done: b.useHeld ? (up ? 1 : done) : null, strain: b.useHeld ? 0.3 : 0 }
    }
    const lifted = b.rooms!.zones[u.x.zone]!.hatches[u.x.hatch]!.state === 'ajar'
    const a = -2 * Math.PI * G.wheel.turns * (lifted ? 1 : (share ?? Math.min(1, b.rooms!.zones[u.x.zone]!.wheels[u.x.hatch]! / ROOM.wheelSeconds)))
    // The wheel lies on the lid's slope: its knob in the lid's own frame, tipped with it, then turned the way the hatch faces.
    const [x, y, z] = lifted ? G.rim.at : [G.wheel.radius * exact.sin(a), G.wheel.hub[1] + G.wheel.knob, G.wheel.hub[2] + G.wheel.radius * exact.cos(a)]
    const [c, s] = [exact.cos(G.wheel.slope), exact.sin(G.wheel.slope)]
    const at = turned(h.at, hatchFacing(h), x, y * s + z * c - c)
    if (lifted) return { grip: 'lever', at: onLid(level, h, lidAjar(level, b, u.x), [x, y, z]), done: b.useHeld ? 1 : null, strain: b.useHeld ? 0.9 : 0.2 }
    return { grip: 'crank', at: v3(at.x, groundAt(level, h.at) + 0.8 + s + y * c - z * s, at.z), done: b.useHeld ? (share ?? 1) : null, strain: b.useHeld ? 0.35 : 0 }
  }
  const room = level.rooms![u.zone]!
  const toWall = forward(room.lever.facing)
  const base = add(room.lever.at, scale(toWall, ROOM.leverOffWallMetres - ROOM_ART.clearBack))
  const wound = b.rooms!.zones[u.zone]!.lever / ALL_CLEAR.seconds
  const a = 2 * Math.PI * G.crank.turns * Math.min(1, wound)
  const at = turned(base, facingAlong({ x: -toWall.x, z: -toWall.z }), -G.crank.radius * exact.sin(a), G.crank.outMetres)
  return { grip: 'crank', at: v3(at.x, FLOOR_Y - depthUnder(level, room) + G.crank.hubMetres - G.crank.radius * exact.cos(a), at.z), done: share, strain: share === null ? 0 : 0.35 + 0.4 * share }
}

/** 545: the free hand at the wheel of the door he goes for below, round with it, and up with the leaf till that is out of it (ROOM_ART.door.wheel). Null: at none. */
export function doorHand(level: BreachLevel, b: BreachState): WorldReach | null {
  const room = zoneBelow(level, b.player), W = ROOM_ART.door.wheel, { doors, dogs } = b.rooms ?? {}
  if (room === undefined || doors === undefined || dogs === undefined || b.rooms!.move !== undefined) return null
  const left = b.rooms!.zones[level.rooms!.indexOf(room)]!.left
  const hatch = room.hatches.findIndex((h, i) => h.own === undefined && dogs[i]! > 0 && doors[i]! < W.lets && atWheel(h, b.player.at))
  if (hatch < 0 || (doors[hatch] === 0 && left?.includes(hatch) === true)) return null
  const h = room.hatches[hatch]!, [mouth, on] = tunnelLegs(h)[0]!, into = scale(sub(on, mouth), 1 / Math.max(1e-6, distance(on, mouth)))
  const [high, deep] = W.hub, { x, z } = b.player.at, side = (x - mouth.x) * into.x + (z - mouth.z) * into.z < deep ? -1 : 1, up = doors[hatch]!
  const at = add(mouth, scale(into, deep + side * W.off))
  return { grip: 'wheel', at: v3(at.x, FLOOR_Y - depthUnder(level, room) + high + W.rises * up * up * (3 - 2 * up), at.z), done: W.turns * dogs[hatch]!, strain: 0.5, rim: W.rim, across: acrossWheel(facingAlong(into), b.player.yaw) }
}

/** A point of a hatch's lid (in the lid's own frame, ROOM_ART.grip) in the world, with the lid so far open. */
function onLid(level: BreachLevel, h: RoomHatch, open: number, [x, y, z]: readonly [number, number, number]): Vec3 {
  const { slope } = ROOM_ART.grip.wheel, [c, s] = [exact.cos(slope), exact.sin(slope)], [co, si] = [exact.cos(slope - 1.91 * open), exact.sin(slope - 1.91 * open)]
  const at = turned(h.at, hatchFacing(h), x, y * si + z * co - c)
  return v3(at.x, groundAt(level, h.at) + 0.8 + s + y * co - z * si, at.z)
}

/** 542, 540: his free hand on the way down a hatch: under the lid's edge till that is out of it; and the first time from rung to rung, as long as he looks at the ladder. Null: at neither. */
export function ladderHand(level: BreachLevel, b: BreachState): WorldReach | null {
  const move = b.rooms?.move, L = ROOM_ART.lid
  if (move?.kind !== 'down') return null
  const h = level.rooms![move.zone]!.hatches[move.hatch]!, seconds = (b.tick - move.since) / TICK_HZ
  if (h.own !== undefined) return null
  if (seconds < liftsIn(move)) { const open = lidOver(b, move); return open < L.lets ? { grip: 'lever', at: onLid(level, h, open, ROOM_ART.grip.rim.at), done: 1, strain: 0.8 } : null }
  const [, to] = rimShares(move), u = (moveShare(move, b.tick) - to) / (1 - to), hangs = ladderAt(h), way = sub(hangs, b.player.at), look = forward(b.player.yaw)
  if (move.first !== true || u <= 0 || seconds > moveSeconds(move) - FIRST_DOWN.turns || look.x * way.x + look.z * way.z < 0.4 * length(way)) return null
  // Every other rung is this hand's: it holds it while he sinks past it, and goes down to the next.
  const k = (u * FIRST_DOWN.rungs) / 2, held = Math.floor(k), goes = (k - held - 0.72) / 0.28, rung = (2 * (held + ease(goes)) + 0.75) / FIRST_DOWN.rungs
  const eye = eyeDrop(level, b) + eyeHeightOf(b.player), side = right(b.player.yaw)
  return { grip: 'lever', at: v3(hangs.x - 0.12 * side.x, eye + FLOOR_Y * rung - downTheLadder(b) - 0.06, hangs.z - 0.12 * side.z), done: goes > 0 ? null : 1, strain: 0.3 }
}

/** 585: his hand with his card, on its way through the clock and into the rack (breach/timeClock.ts). Null: it is not in it. */
export function cardHand(level: BreachLevel, b: BreachState): WorldReach | null {
  const room = zoneBelow(level, b.player), zone = room === undefined ? -1 : level.rooms!.indexOf(room), card = room === undefined ? null : cardNow(b, zone), clock = room === undefined ? undefined : clockIn(room as ZoneRoom)
  if (card === null || !card.held || clock === undefined) return null
  const p = byClock(clock, card.at)
  return { grip: 'take', at: v3(p.x, FLOOR_Y - depthUnder(level, room!) + card.at[1], p.z), done: 1, strain: 0 }
}

/** How far down the hand has each hall's thing when it is done, metres. */
const HALL_PULL = { lamp: 0.22, feed: 0.62, damper: 0.62, hoist: 0.55, beam: 0, smoke: 0.5, bell: 0.34 } as const

/** A point of a frame at `o` turned by `facing` (local +Z the front). */
const turned = (o: Vec2, facing: number, x: number, z: number): Vec2 => ({ x: o.x + x * exact.cos(facing) + z * exact.sin(facing), z: o.z - x * exact.sin(facing) + z * exact.cos(facing) })

/** How far a wheel or the all-clear is while it is held part way. */
export function roomHoldShare(level: BreachLevel, b: BreachState): number | null {
  if (b.rooms === undefined) return null
  const z = machineAt(level, b)
  if (z !== null) return b.rooms.zones[z]!.lever > 0 ? Math.min(1, b.rooms.zones[z]!.lever / ALL_CLEAR.seconds) : null
  const x = b.player.underground === null && b.useHeld ? hatchAt(level, b.player) : null
  const w = x === null ? ROOM.wheelSeconds : b.rooms.zones[x.zone]!.wheels[x.hatch]!
  return w < ROOM.wheelSeconds ? w / ROOM.wheelSeconds : null
}

/**
 * Branch home/room-art: what the keeper area sounds like by itself: water falling near you in a tunnel; from the bay, its
 * monitor's beat and the breath of the animal asleep in it. Moments, once a key (firstPersonView.ts).
 */
export function roomMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  if (level.rooms === undefined) return []
  const p = b.player.at
  const out: OpeningMoment[] = []
  const every = (key: string, period: number, offset: number, cue: (n: number) => OpeningMoment['cue'] | null): void => {
    const n = Math.floor((seconds + offset) / period)
    if (seconds + offset - n * period >= WARNING.momentWindow) return
    const c = cue(n)
    if (c !== null) out.push({ key: `${key}:${n}`, cue: c })
  }
  const K = KEEPER_SOUND
  if (!belowRoom(level, b)) {
    // 2026-12-23: above, the rain rings on a hatch's hollow lid, and nothing else in a pen does: found by ear when the dark has it.
    // No rain falls on one that lies in a house (far-5, 441 to 494: he heard it through the wall and tried the wall).
    for (const { h, zone, hatch } of hatchesOf(level)) if (h.stall === undefined && distance(h.at, p) <= K.rain.metres) every(`hatch:rain:${zone}:${hatch}`, K.rain.everySeconds, zone * 0.31 + hatch * 0.17, () => ({ sound: 'hatch.rain', at: at3(h.at, groundAt(level, h.at) + 0.8), volume: 1 }))
    out.push(...wayMoments(level, b, seconds, false))
    return out
  }
  const room = zoneBelow(level, b.player)
  if (room === undefined) return []
  const still = nothingAtAll(level, b)
  if (!still) out.push(...wayMoments(level, b, seconds, true))
  if (!inTheRoom(room, p) && !still && onTheWay(level, b.player) === null) {
    // One drop in three falls a beat late, and each from a side of its own.
    every('room:drip', K.drip.everySeconds, 0, (n) => {
      const turn = (n * 2.399963) % (2 * Math.PI)
      return n % 3 === 1 ? null : { sound: 'room.drip', at: v3(p.x + K.drip.metres * exact.cos(turn) * 0.7, FLOOR_Y, p.z + K.drip.metres * exact.sin(turn) * 0.7), volume: 1 }
    })
  }
  // R354: an area's own hall, and what happens in its tunnels.
  out.push(...(still ? [] : hallMoments(level, b, room, seconds, FLOOR_Y)), ...tunnelMoments(level, b, room, FLOOR_Y, still), ...trolleyMoments(level, b, room, seconds), ...sirenMoments(level, b, room, FLOOR_Y))
  // 547 (2026-12-27, far-11: "kettle silent" on a glowing plate): the bench that has one is the first dress's (keeper.bench).
  const bench = furnitureOf(room).find((f) => f.kind === 'bench'), pot = ROOM_LOOK.kettle
  if (!still && bench !== undefined && DRESSES.indexOf(dressOf(level, room)) === 0 && distance(bench.at, p) < pot.metres) every('room:kettle', pot.everySeconds, 0.4, () => ({ sound: 'still.kettle', at: at3(bench.at, FLOOR_Y + 1), volume: pot.volume }))
  const bay = furnitureOf(room).find((f) => f.kind === 'bay')
  const stirs = stirNow(level, b, room, level.rooms.indexOf(room))
  if (!still && bay !== undefined && breathes(dressOf(level, room)) && inTheRoom(room, p) && (stirs !== null || distance(bay.at, p) < K.monitor.metres)) {
    const inside = { x: bay.at.x - bay.front.x * 2.5, z: bay.at.z - bay.front.z * 2.5 }
    if (stirs === null) {
      every('room:monitor', K.monitor.everySeconds, 0.7, () => ({ sound: 'room.monitor', at: at3(inside, FLOOR_Y + 1.4), volume: 1 }))
      every('room:sleeper', CLEAR_SOUND.sleep.everySeconds, 1.9, () => ({ sound: 'animal.sleep', at: at3(inside, FLOOR_Y + 1.2), volume: 0.6 }))
    } else {
      const once = (at: number, key: string, cue: OpeningMoment['cue']): void => { if (stirs.clipTime >= at && stirs.clipTime < at + WARNING.momentWindow) out.push({ key, cue }) }
      BEATS.forEach((at, i) => once(at, `room:monitor:stir:${i}`, { sound: 'room.monitor', at: at3(inside, FLOOR_Y + 1.4), volume: STIRS.loud }))
      once(STIRS.down[0], 'room:sleeper:sinks', { sound: 'animal.sigh', at: at3(inside, FLOOR_Y + 1.2), volume: 0.7 })
    }
  }
  return out
}
const BEATS = beatsOf(KEEPER_SOUND.monitor.everySeconds)

/** 548: who sleeps in this room's bay, while its siren stands (keeper.bay's clip `stir`); null: nobody does, or it sleeps. */
function stirNow(level: BreachLevel, b: BreachState, room: ZoneRoom, zone: number): { readonly clip: 'stir'; readonly clipTime: number } | null {
  const t = heldFor(b.rooms!.zones[zone]!, b.tick)
  return t === null || t >= STIRS.over || !breathes(dressOf(level, room)) || nothingAtAll(level, b) ? null : { clip: 'stir', clipTime: t }
}
