/**
 * The keeper rooms in the first-person frame (src/contract/room.ts; docs/design/round-11/rooms.md): above ground every zone's
 * gates, doors, beds and masts that stand near enough to be seen; below it the zone you are under, whole. Their look
 * is branch home/room-art's, laid by roomPieces.ts and named there (ART). A thing stands on the ground of its place, and a
 * zone's room lies as much deeper as its lowest pen is sunk (depthUnder). A night without rooms gets nothing from here.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { HallWay, PenNight, RoomView, ZoneNight, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, LampView, OpeningMoment, Vec3 } from '../../contract/view.ts'
import type { WorldReach } from '../../contract/ownHands.ts'
import type { PenId } from '../../contract/ids.ts'
import { moveShare, wellShares } from '../breach/rooms.ts'
import type { RoomUsable } from '../breach/usable.ts'
import { atPlate, fromDoor } from '../breach/roomDoors.ts'
import { byClock, cardNow } from '../breach/timeClock.ts'
import { clockIn } from '../breach/behindHim.ts'
import { furnitureOf } from '../breach/roomFurniture.ts'
import { liftFloor } from '../breach/chair.ts'
import { archAt, atLeaf, beforeDoor, depthUnder, inHisTunnel, inTheRoom, penOf, planOf, sillOf, standsOpen, terminalAt, tunnelLegs, wayOf, zoneBelow, tunnelWay } from '../breach/roomPlace.ts'
import { groundAt } from '../ground/world.ts'
import { PLAYER } from '../data/breach.ts'
import { LAND } from '../data/land.ts'
import { KEEPER_GATE, ROOM_LOOK } from '../data/room.ts'
import { FURNITURE, LOW_DOOR, ROOM_ART } from '../data/roomArt.ts'
import { HAPPENS } from '../data/tunnelHappens.ts'
import { TICK_HZ } from '../data/scale.ts'
import { WARNING } from '../data/look.ts'
import { CLEAR_SOUND, KEEPER_SOUND } from '../data/sound.ts'
import { beatsOf, STIRS } from '../data/silences.ts'
import { TERMINAL } from '../data/terminal.ts'
import { add, distance, forward, length, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'
import { DRESSES } from '../data/dresses.ts'
import { breathes } from './roomDress.ts'
import { withGaps } from './bottleView.ts'
import { hallLife, hallMoments } from './hallView.ts'
import { dazedBy, terminalEntities, terminalMoments, terminalReach } from './hubView.ts'
import { slingNow } from './unaskedView.ts'
import { lampOut, tunnelMoments, tunnelThings } from './belowView.ts'
import { hoistNow, mouthVariant, pastTheNet, wayLit, wayMoments, waySigns, wayThings } from './wayInView.ts'
import { onTheWay, wayMouth } from '../breach/wayPlaces.ts'
import { chestThings } from './chestView.ts'
import { asksPush, rodeDark, rodeHeavy, trolleyMoments, trolleyThings } from './trolleyView.ts'
import { DINNER } from '../data/dinner.ts'
import { isAtIt } from '../breach/dinner.ts'
import { dinnerThings } from './dinnerView.ts'
import { inTunnel } from '../breach/tunnelHappens.ts'
import { currentIn, heldFor, nothingAtAll } from '../breach/silences.ts'
import { silenceMoments } from './silenceView.ts'
import { hallWorkOf, workHand } from '../breach/hallAt.ts'
import { ART, FLOOR_Y, dressOf, facingAlong, plateOf, roomDoors, roomLife, roomPieces } from './roomPieces.ts'
import * as exact from '../geom/exactMath.ts'

type Rooms = Pick<BreachState, 'player' | 'rooms' | 'tick'>

/** So far down a stair one is out of the picture of where it begins, and in that of where it ends, a share of it. */
const DOWN_THERE = 0.3
/** How far down the stair of a hall he is, 0 at its door to 1 at its foot, slower the farther the first time (540). */
function downTheStair(level: BreachLevel, b: Rooms): number {
  const move = b.rooms?.move
  if (move === undefined || (move.kind !== 'down' && move.kind !== 'up')) return b.player.underground !== null ? 1 : 0
  return ease(wellShares(level, move, moveShare(move, b.tick)).fallen)
}

/** Down a well or up it his free hand is on a rail of it, before him to the left, and slides on that. */
export function railHand(level: BreachLevel, b: BreachState): WorldReach | null {
  const move = b.rooms?.move, way = move?.kind === 'down' || move?.kind === 'up' ? zoneBelow(level, b.player)?.ways[move.n] : undefined, t = downTheStair(level, b)
  if (way === undefined || way.own !== undefined || t < 0.04 || t > 0.74) return null
  const { radius, rail } = ROOM_ART.cage, on = tunnelWay(way), [s, c] = [exact.sin(rail), exact.cos(rail)]
  return { grip: 'crank', at: v3(way.at.x + (on.x * c + on.z * s) * radius, eyeDrop(level, b) + PLAYER.eyeHeight - 0.14, way.at.z + (on.z * c - on.x * s) * radius), across: v3(0, 1, 0), half: 0.0225, done: 0, strain: 0.25 }
}

/** Whether you are below ground under a zone's hall: in it, in its passages or most of the way down its stair. */
export const belowRoom = (level: BreachLevel, b: Rooms): boolean => level.rooms !== undefined && b.player.underground !== null && downTheStair(level, b) > DOWN_THERE

/**
 * How far the eye stands from where it would on level ground at 0, while your feet are not on it: on the floor below, as deep as the
 * zone's room lies; on a stair between its door and that. 0 on your feet (feetOf says how high those are).
 */
export function eyeDrop(level: BreachLevel, b: Rooms): number {
  const under = zoneBelow(level, b.player)
  if (under === undefined) return 0
  // R402: let down the shaft of the high land's hall he stands on the floor of a cabin; and stepping off it, from that to the hall's.
  if (b.player.up?.on === 'cabin') return liftFloor(level, b.player)
  const floor = FLOOR_Y - depthUnder(level, under), move = b.rooms?.move, way = move?.kind === 'down' || move?.kind === 'up' ? under.ways[move.n] : undefined
  if (way === undefined) return floor
  const door = beforeDoor(level, way) ?? 0
  return door + (floor - door) * downTheStair(level, b)
}

/** A pen of a zone whose fence stands whole and its gate shut, whatever today's night did to it (layZones' colliders). */
export const zonePen = (level: BreachLevel, pen: number): boolean => {
  const h = penOf(level, pen as PenId)?.at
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
  const below = b.rooms?.below, t = below?.at === undefined ? undefined : below.things.find((x) => x.way === below.at && x.what === 'dark' && x.since !== undefined)
  const rides = b.rooms?.trolleys?.some((x) => (x.happens?.what === 'dark' || x.happens?.what === 'heavy') && x.happens.since !== undefined) === true
  if (below?.at === undefined || ((t === undefined || (b.tick - t.since!) / TICK_HZ > HAPPENS.over.dark) && !rides)) return inside
  const lamp = `${key}:tunnel:${below.at}:lamp:`, metres = (e: EntityView): number => inTunnel(room, { x: e.at.x, z: e.at.z })?.metres ?? 0
  return inside.map((e) => (e.key.startsWith(lamp) && e.variant !== 2 && (lampOut(b, below.at!, metres(e), ROOM_ART.tunnel.lampEvery, inTunnel(room, b.player.at)?.metres) || (rides && (rodeDark(b, metres(e)) || rodeHeavy(b, metres(e))))) ? { ...e, variant: LAMP_OUT } : e))
}
/** The keepers' lamp with nothing burning in it (keeper.lamp), hanging as it did. */
const LAMP_OUT = 3

/**
 * What of the zones is drawn this tick: above, the pens' gates, the halls' doors, beds and masts near enough to be seen (ROOM_LOOK.seenMetres);
 * below, the zone you are under, whole. A mast's lamp burns once its sensor holds nothing any more.
 */
export function roomEntities(level: BreachLevel, b: BreachState, journey?: Pick<Journey, 'areas' | 'done' | 'seen'>): EntityView[] {
  if (level.rooms === undefined || b.rooms === undefined) return []
  const under = wayOf(level, b.player.underground)
  const below = belowRoom(level, b)
  return level.rooms.flatMap((room, z) => {
    const night = b.rooms!.zones[z]!
    const key = `zone${z}:room`
    if (below) {
      if (under?.zone !== z) return []
      let inside = insideMemo.get(room)
      if (inside === undefined) insideMemo.set(room, (inside = sunk(level, room, roomPieces(level, room, key))))
      return [...cameInBy(level, b).map(({ key: its, at, into }) => entity(its, 'keeper.exit', at, { facing: facingAlong(into) })), ...pastTheNet(level, b, key, [...withGaps(b, darkened(b, room, room.ways.some((h) => h.own !== undefined) ? inside.map((e) => wayLit(level, b, e)) : inside, key)), ...sunk(level, room, [
        ...roomDoors(level, room, b.rooms!.doors, key, b.rooms!.plates), ...roomLife(level, room, b.tick / TICK_HZ, key, slingNow(level, b, z) ?? stirNow(level, b, room, z), isAtIt(b) ? (level.bigOne!.pen as number) : null), ...dinnerThings(level, b, room, key),
        ...hallLife(level, b, room, z, key, FLOOR_Y), ...tunnelThings(level, b, room, key, FLOOR_Y), ...trolleyThings(b, room, key), ...wayThings(level, b, room, key), ...chestThings(level, b, room, z, key, FLOOR_Y), ...terminalEntities(level, b, room, night, z, key, FLOOR_Y, journey),
      ])])]
    }
    const near = (p: Vec2): boolean => distance(p, b.player.at) <= ROOM_LOOK.seenMetres
    const out: EntityView[] = []
    room.pens.forEach((h, i) => {
      // A stall's half door is its house's own; the ring and the hump a round door stands in are the land's (scene/below.ts).
      if ((h.fence !== 'broken' || h.comesUp === true) && h.stall === undefined && near(h.gate.at)) out.push(gateOf(level, b, h.gate, h, night, i, key))
      if (h.front !== undefined && near(h.front.at)) out.push(gateOf(level, b, h.front, h, night, i, `${key}:front`))
      // The bed and its heat lamp, in every pen whose fence stands (PenNight.bed): turned so the lamp hangs in from the far side.
      if (h.bed !== undefined && near(h.bed)) out.push(entity(`${key}:bed:${i}`, ART.bed, at3(h.bed, groundAt(level, h.bed)), { facing: facingAlong({ x: h.gate.inside.x - h.bed.x, z: h.gate.inside.z - h.bed.z }) }))
    })
    room.ways.forEach((w, i) => { if (near(w.door.at)) out.push(hallDoor(level, b, w, z, i, key)) })
    const afar = (p: Vec2): boolean => distance(p, b.player.at) <= WAY_SIGN_SEEN
    out.push(...waySigns(level, afar), ...hoistNow(level, b, afar))
    if (near(room.mast.at)) out.push(entity(`${key}:mast`, ART.mast, at3(room.mast.at, groundAt(level, room.mast.at)), { variant: night.thrownAt === undefined ? 1 : 0 }))
    return out
  })
}

/** The bars in the arches of his yards, as far up as each is wound; the arch itself is the ground's (scene/below.ts). */
export const archBars = (level: BreachLevel, b: BreachState): EntityView[] => (level.land?.below?.mouths ?? []).flatMap((m, n) => (distance(m.at, b.player.at) > ARCH_SEEN ? [] : [entity(`arch:${m.cell}`, ART.bars, at3(m.at, m.y), { facing: facingAlong(m.out), clip: 'open', clipTime: b.rooms?.arches?.[n] ?? 0 })]))
const ARCH_SEEN = 60
/** So far off an area's boards for its own way are drawn (R402). */
const WAY_SIGN_SEEN = 130
/** How far a room's bay lies behind its wall, metres. */
const BAY = FURNITURE.kinds.bay.behind
/** An area's own hall has none; with that margin the lamps of the last five metres of every tunnel to it were out as well (seen on the page, 2026-12-27). */
const backOf = (room: ZoneRoom): number => (furnitureOf(room).some((f) => f.kind === 'bay') ? BAY : 0.4)

/**
 * Where the lamp burns over a door down to a hall that stands above the ground: in the strip over the door's board (keeper.door); an area's own mouth is lit from before it. In his tunnels their own light it. It burned in the
 * air two steps before every door, with no lamp there: a disc of light on the empty sky (outside look at 336, row 12).
 */
function overDoor(level: BreachLevel, w: HallWay): Vec3 | null {
  const { at, before } = w.door, y = beforeDoor(level, w) ?? 0, k = w.own === undefined ? BOARD_LAMP.out / (distance(at, before) || 1) : 1
  return y > -1 ? v3(at.x + (before.x - at.x) * k, y + (w.own === undefined ? BOARD_LAMP.high : ROOM_LOOK.hatchLampMetres), at.z + (before.z - at.z) * k) : null
}
const BOARD_LAMP = { high: 4.35, out: 0.5 } as const

/** The door of a hall as it is come to from above: an area's own way down as its house has it, else the keepers' door, up while he goes in or out by it. */
function hallDoor(level: BreachLevel, b: BreachState, w: HallWay, zone: number, i: number, key: string): EntityView {
  const move = b.rooms!.move, goes = move !== undefined && (move.kind === 'down' || move.kind === 'up') && move.zone === zone && move.n === i ? moveShare(move, b.tick) : null, t = goes === null ? 0 : move!.kind === 'down' ? goes : 1 - goes, open = goes === null ? 0 : Math.min(1, Math.max(0, 1 - Math.max(0, t - 0.25) / 0.4)) * Math.min(1, t / 0.08)
  const y = beforeDoor(level, w) ?? 0, facing = facingAlong(forward(w.door.facing + Math.PI))
  return w.own !== undefined ? entity(`${key}:hatch:${i}`, 'keeper.way.mouth', at3(w.door.at, y), { facing, variant: mouthVariant(w), clip: 'open', clipTime: open }) : entity(`${key}:way:${i}`, ART.door, at3(w.door.at, y), { facing, clip: 'open', clipTime: open, ...(inHisTunnel(level, w) ? { variant: LOW_DOOR.variant } : {}) })
}

/** R402: in an area with a way of its own the lanterns of its pens' gates are out (gate.wicket). */
const WICKET_DARK = 1000
/** 541: how far a shut keepers' gate gives in its frame while he walks into it, radians: to its latch, shaking on it at first (KEEPER_GATE.gives). */
export function leafGives(b: Pick<BreachState, 'player'>, gate: PenNight['gate']): number {
  const { stoppedMetres, at, underground } = b.player, G = KEEPER_GATE.gives
  if (stoppedMetres === undefined || underground !== null || !atLeaf(gate, at)) return 0
  const t = stoppedMetres / PLAYER.walk
  return G.radians * (1 - exact.dies(9 * t)) + G.shakes * exact.sin(41 * t) * exact.dies(4 * t)
}
/** A pen's gate in its fence, or the small door in its big one. */
function gateOf(level: BreachLevel, b: BreachState, gate_: PenNight['gate'], h: PenNight, night: ZoneNight, i: number, key: string): EntityView {
  const swung = night.gates[i]
  const since = swung === null || swung === undefined ? Infinity : (b.tick - swung) / TICK_HZ
  const gate = h.hold === 'out' && (h.comesUp !== true || standsOpen(h, b.rooms)) ? { clip: 'bent' as const, clipTime: 0 } : since < KEEPER_GATE.openSeconds ? { clip: 'open' as const, clipTime: 0.6 * (1 - since / KEEPER_GATE.openSeconds) } : { clip: 'closed' as const, clipTime: leafGives(b, gate_) }
  const small = gate_ === h.front
  if (small || h.comesUp === true) return entity(`${key}:wicket:${i}`, small ? ART.small : ART.round, at3(gate_.at, small ? groundAt(level, gate_.outside) : sillOf(level, h)), { facing: facingAlong(forward(gate_.facing)), ...(small && h.hold === 'out' ? { clip: 'open' as const, clipTime: 0.6 } : gate) })
  return entity(`${key}:wicket:${i}`, ART.wicket, at3(gate_.at, groundAt(level, gate_.outside)), { facing: facingAlong(forward(gate_.facing)), variant: 200 + plateOf(level, h) + (wayMouth(level) === null || h.front !== undefined ? 0 : WICKET_DARK), ...gate })
}

/**
 * The drawn fences of the zone's pens stop either side of each keeper's gate (ROOM_LOOK.wicketSpanMetres, the gate's own
 * piece of fence drawn with it). `entities` are a pen's fence pieces as firstPersonView's penEntities lays them.
 */
export function keeperGaps(level: BreachLevel, entities: readonly EntityView[]): EntityView[] {
  const gates = level.rooms?.flatMap((r) => r.pens.filter((h) => h.fence === 'whole' && h.stall === undefined && h.comesUp !== true))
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

const ease = (t: number): number => {
  const k = Math.min(1, Math.max(0, t))
  return k * k * (3 - 2 * k)
}

const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)

/** The green lamp of a way out (land/outs.ts) in a hall: by the door he came in by, which leads out again, and by no other. It had none, and from inside that door looked like the rest (2026-12-31: all four players took another for it). */
function cameInBy(level: BreachLevel, b: Pick<BreachState, 'player'>): readonly { readonly key: string; readonly at: Vec3; readonly into: Vec2 }[] {
  const room = zoneBelow(level, b.player), way = room?.ways.find((w) => w.id === b.player.underground)
  if (room === undefined || way === undefined) return []
  const [mouth, on] = tunnelLegs(way)[0]!, d = Math.max(1e-6, distance(mouth, on)), into = { x: (mouth.x - on.x) / d, z: (mouth.z - on.z) / d }, { half, off, up } = JAMB
  return [{ key: `exit:${way.id}`, at: v3(mouth.x + into.z * half + into.x * off, FLOOR_Y - depthUnder(level, room) + up, mouth.z - into.x * half + into.z * off), into }]
}
/** On the door's jamb: so far off its middle, off its wall and over the floor. */
const JAMB = { half: 1.42, off: 0.32, up: 2.5 } as const

/** home/rooms: the heat lamp over each bed; its sensor seen to, a zone's mast lamp burns white over it, as the park's do by day. Below, each lamp is its own piece's light (roomPieces.ts). */
export function roomLamps(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): LampView[] {
  if (level.rooms === undefined) return []
  if (belowRoom(level, b)) return cameInBy(level, b).map(({ key, at }) => ({ key: `lamp:${key}`, at: v3(at.x, 0, at.z), lightY: at.y, colour: 0x9fe8b4, on: true, light: { power: LAND.up.lamp.power, pool: 'exit', mark: 'stairs' } }))
  const near = (p: Vec2): boolean => distance(p, b.player.at) <= ROOM_LOOK.seenMetres
  return level.rooms.flatMap((r, z) => {
    const out: LampView[] = []
    r.pens.forEach((h, i) => {
      if (h.bed !== undefined && near(h.bed)) out.push({ key: `lamp:bed:${z}:${i}`, at: v3(h.bed.x, 0, h.bed.z), lightY: groundAt(level, h.bed) + ROOM_LOOK.bedLampMetres, colour: ROOM_LOOK.bedLampColour, on: true, light: { power: ROOM_LOOK.bedLampPower, pool: 'ember' } })
    })
    // The door down to a hall above the ground, known from far off by its lamp; in his tunnels their own light it.
    r.ways.forEach((w, i) => { const at = overDoor(level, w); if (at !== null && near(w.door.at)) out.push({ key: `lamp:door:${z}:${i}`, at: v3(at.x, 0, at.z), lightY: at.y, colour: ROOM_LOOK.lampColour, on: true, light: { power: ROOM_LOOK.hatchLampPower, mark: 'hatch' } }) })
    if (b.rooms?.zones[z]?.thrownAt !== undefined) out.push({ key: `lamp:mast:${z}`, at: v3(r.mast.at.x, groundAt(level, r.mast.at) + ROOM_LOOK.mastLampMetres, r.mast.at.z), colour: ROOM_LOOK.lampColour, on: true })
    return out
  })
}

/** The frame's `room`: below or not, in the room, its terminal's wires: of the zone you are under, or the one whose room is nearest. */
export function roomViewOf(level: BreachLevel, b: BreachState): RoomView | undefined {
  if (level.rooms === undefined || b.rooms === undefined) return undefined
  const zone = wayOf(level, b.player.underground)?.zone ?? level.rooms.reduce((best, r, z) => (distance(r.mast.at, b.player.at) < distance(level.rooms![best]!.mast.at, b.player.at) ? z : best), 0)
  const room = level.rooms[zone]!
  const night = b.rooms.zones[zone]!
  const below = belowRoom(level, b)
  return {
    below,
    inRoom: below && inTheRoom(room, b.player.at),
    ...(planOf(room) === undefined ? {} : { own: true as const }),
    ...(below && !inTheRoom(room, b.player.at) && (b.rooms!.doors ?? room.ways.map((h) => (fromDoor(h, b.player.at) <= ROOM_ART.door.opens ? 1 : 0))).every((up) => up < 0.02) ? { behindDoor: { min: { x: room.room.at.x - room.room.half.x - backOf(room), z: room.room.at.z - room.room.half.z - backOf(room) }, max: { x: room.room.at.x + room.room.half.x + backOf(room), z: room.room.at.z + room.room.half.z + backOf(room) } } } : {}),
    deeper: depthUnder(level, room),
    ...(asksPush(b) ? { pushes: true as const } : {}),
    ...(currentIn(room, night, b.tick) === 1 ? {} : { current: currentIn(room, night, b.tick) }),
    ...((dazed) => (dazed > 0 && below ? { dazed } : {}))(dazedBy(night, b.tick)),
    ...(nothingAtAll(level, b) ? { still: true as const } : {}),
    lever: { share: Math.min(1, night.lever / TERMINAL.seconds), thrown: night.thrownAt !== undefined },
  }
}

/**
 * Where your free hand goes to a thing of the rooms (usable.ts), and how far it has it: flat on a gate's push bar or a
 * hall's door, on the winch of an arch, in behind a terminal (hubView.ts).
 */
export function roomReachOf(level: BreachLevel, b: BreachState, u: RoomUsable): WorldReach {
  if (u.kind === 'gate' || u.kind === 'openDoor') return { grip: 'press', at: u.at, done: b.useHeld ? 1 : null, strain: 0 }
  if (u.kind === 'way') return { grip: 'press', at: b.player.underground === null ? u.at : v3(u.at.x, FLOOR_Y - depthUnder(level, zoneBelow(level, b.player)!) + 1.2, u.at.z), done: b.useHeld ? 1 : null, strain: 0 }
  // Up the earth under a hole, or down over its edge: flat on what he climbs.
  if (u.kind === 'hole') return { grip: 'press', at: u.at, done: b.useHeld ? 1 : null, strain: 0 }
  if (u.kind === 'arch') {
    // On the rail across the bars, that lies a hand's breadth under the point the rules have him take (assets/gate.bars.ts).
    const { out } = level.land!.below!.mouths[u.n]!
    return { grip: 'crank', at: v3(u.at.x, u.at.y - 0.1, u.at.z), across: v3(out.z, 0, -out.x), half: 0.028, done: b.useHeld ? (b.rooms!.arches?.[u.n] ?? 0) : null, strain: b.useHeld ? 0.6 : 0 }
  }
  // R433: to the bottle he looks at.
  if (u.kind === 'bottle') return { grip: 'take', at: v3(u.at.x, FLOOR_Y - depthUnder(level, zoneBelow(level, b.player)!) + u.at.y, u.at.z), done: null, strain: 0 }
  // R354: the cord, the lever, the lamp of an area's own hall: it goes with the hand, and gives with a will.
  if (u.kind === 'own') {
    const own = b.rooms!.zones[u.zone]!.own?.share ?? 0, work = hallWorkOf(level, u.zone)!, at = workHand(level.rooms![u.zone]!, work, b.player.at)
    return { grip: 'lever', at: v3(at.x, FLOOR_Y - depthUnder(level, level.rooms![u.zone]!) + at.y - HALL_PULL[work.what] * own, at.z), done: b.useHeld ? own : null, strain: b.useHeld && work.what !== 'lamp' ? 0.35 : 0, half: work.what === 'lamp' ? 0.0375 : 0.079 }
  }
  // R384: to the trolley's bar.
  if (u.kind === 'chest') return { grip: 'lever', at: v3(u.at.x, FLOOR_Y - depthUnder(level, level.rooms![u.use.zone]!) + u.at.y, u.at.z), done: null, strain: 0 }
  if (u.kind === 'card') return { grip: 'take', at: v3(u.at.x, FLOOR_Y - depthUnder(level, level.rooms![u.use.zone]!) + u.at.y, u.at.z), done: null, strain: 0 }
  if (u.kind === 'trolley') return { grip: 'lever', at: v3(u.at.x, FLOOR_Y - depthUnder(level, zoneBelow(level, b.player)!) + u.at.y, u.at.z), done: null, strain: 0, half: 0.046 }
  // R435: to the bar of the other one, or its edge; and the lever of its lift, which goes down with the hand.
  if (u.kind === 'dinner') {
    const pull = u.part === 'lever' ? Math.min(1, (b.rooms!.dinner?.pull ?? 0) / DINNER.lift.pull) : 0
    const floor = b.player.underground === null ? (b.player.feet ?? 0) : FLOOR_Y - depthUnder(level, zoneBelow(level, b.player)!)
    return { grip: 'lever', at: v3(u.at.x, floor + u.at.y - 0.42 * pull, u.at.z), done: b.useHeld && pull > 0 ? pull : null, strain: b.useHeld && pull > 0 ? 0.5 : 0, half: 0.028 }
  }
  const share = b.useHeld ? roomHoldShare(level, b) : null
  return terminalReach(level, b, u.zone, FLOOR_Y - depthUnder(level, level.rooms![u.zone]!))
}

/** 545, R447: the free hand flat on the plate of the door he goes for below, in with it, and up with the leaf till that is out of it (ROOM_ART.door.plate). Null: at none. */
export function doorHand(level: BreachLevel, b: BreachState): WorldReach | null {
  const room = zoneBelow(level, b.player), P = ROOM_ART.door.plate, { doors, plates } = b.rooms ?? {}
  if (room === undefined || doors === undefined || plates === undefined || b.rooms!.move !== undefined) return null
  const left = b.rooms!.zones[level.rooms!.indexOf(room)]!.left
  const way = room.ways.findIndex((h, i) => h.own === undefined && plates[i]! > 0 && doors[i]! < P.lets && atPlate(h, b.player.at))
  if (way < 0 || (doors[way] === 0 && left?.includes(way) === true)) return null
  const h = room.ways[way]!, [mouth, on] = tunnelLegs(h)[0]!, into = scale(sub(on, mouth), 1 / Math.max(1e-6, distance(on, mouth)))
  const [high, deep] = P.hub, { x, z } = b.player.at, side = (x - mouth.x) * into.x + (z - mouth.z) * into.z < deep ? -1 : 1, up = doors[way]!
  const at = add(mouth, scale(into, deep + side * (P.off - P.sinks * Math.min(1, 6 * plates[way]!))))
  return { grip: 'push', at: v3(at.x, FLOOR_Y - depthUnder(level, room) + high + P.rises * up * up * (3 - 2 * up), at.z), done: plates[way]!, strain: 0.3 }
}

/** 585: his hand with his card, on its way through the clock and into the rack (breach/timeClock.ts). Null: it is not in it. */
export function cardHand(level: BreachLevel, b: BreachState): WorldReach | null {
  const room = zoneBelow(level, b.player), zone = room === undefined ? -1 : level.rooms!.indexOf(room), card = room === undefined ? null : cardNow(b, zone), clock = room === undefined ? undefined : clockIn(room as ZoneRoom)
  if (card === null || !card.held || clock === undefined) return null
  const p = byClock(clock, card.at)
  return { grip: 'take', at: v3(p.x, FLOOR_Y - depthUnder(level, room!) + card.at[1], p.z), done: 1, strain: 0 }
}

/** How far down the hand has each hall's thing when it is done, metres. */
const HALL_PULL = { lamp: 0.22, feed: 0.62, damper: 0.62, hoist: 0.55, beam: 0, smoke: 0.5, bell: 0.34, drum: 0.2 } as const

/** A point of a frame at `o` turned by `facing` (local +Z the front). */
const turned = (o: Vec2, facing: number, x: number, z: number): Vec2 => ({ x: o.x + x * exact.cos(facing) + z * exact.sin(facing), z: o.z - x * exact.sin(facing) + z * exact.cos(facing) })

/** How far the bars of an arch are while they are wound, or the wires behind a terminal while he is at them. */
export function roomHoldShare(level: BreachLevel, b: BreachState): number | null {
  if (b.rooms === undefined) return null
  const z = terminalAt(level, b)
  if (z !== null) return b.rooms.arm?.zone === z ? Math.min(1, b.rooms.zones[z]!.lever / TERMINAL.seconds) : null
  const n = b.useHeld ? archAt(level, b.player) : null, up = n === null ? 1 : (b.rooms.arches?.[n] ?? 0)
  return up > 0 && up < 1 ? up : null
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
      out.push(...wayMoments(level, b, seconds, false), ...terminalMoments(level, b, seconds, null, 0))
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
  // R447: the terminal's hum and its bell, as long as it has its wires.
  if (!still) out.push(...terminalMoments(level, b, seconds, room, FLOOR_Y))
  // R354: an area's own hall, and what happens in its tunnels.
  out.push(...(still ? [] : hallMoments(level, b, room, seconds, FLOOR_Y)), ...tunnelMoments(level, b, room, FLOOR_Y, still), ...trolleyMoments(level, b, room, seconds), ...silenceMoments(level, b, room, FLOOR_Y))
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

/** 548: who sleeps in this room's bay, once its terminal is dumb (keeper.bay's clip `stir`); null: nobody does, or it sleeps. */
function stirNow(level: BreachLevel, b: BreachState, room: ZoneRoom, zone: number): { readonly clip: 'stir'; readonly clipTime: number } | null {
  const t = heldFor(b.rooms!.zones[zone]!, b.tick)
  return t === null || t >= STIRS.over || !breathes(dressOf(level, room)) || nothingAtAll(level, b) ? null : { clip: 'stir', clipTime: t }
}
