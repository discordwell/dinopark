/**
 * Unit `scripted`, home/rooms, 2026-12-22 (docs/design/round-11/rooms.md): how a scripted player does a zone of the night of rooms: which
 * pen it goes in by, when, its hands at the gate, the wheel and the terminal, and which hatch it comes out of. The walk to a
 * zone, the fights and the racks are the breach bot's own (breachBot.ts), which asks this first. It reads the whole state, as every scripted
 * player does: it is for how long a zone takes, what it costs and whether each way in works, not for what a person would see.
 */
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { HallWay, PenHold, PenNight } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, dot, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import { liftStep } from './liftBot.ts'
import { hallWorkAt, hallWorkOf, workPlace } from '../breach/hallAt.ts'
import { bodyOf } from '../breach/player.ts'
import { usableOf } from '../breach/usable.ts'
import { archAt, casingAt, gateAt, isUp, keptPenOf, nearestOnSegment, onFoot, onRound, openDoorAt, opensToHim, penGround, stairAt, standsOpen, terminalAt, wayOf, within } from '../breach/roomPlace.ts'
import { floorBelow } from '../land/place/below.ts'
import { holesIn, rimOf } from '../breach/holes.ts'
import { below as inTunnelNow, spotOf } from '../ground/world.ts'
import { youSee } from '../ground/sight.ts'
import { inATunnel } from '../breach/aloft.ts'
import { onwardInTunnel, tunnelMetres } from '../ground/tunnelNet.ts'
import { waitsAt } from '../breach/rooms.ts'
import { roundLater } from '../breach/animals/prowl.ts'
import { costTo, onward } from './feet.ts'
import { onwardBelow } from './roomFeet.ts'
import * as exact from '../geom/exactMath.ts'

/** The way in a player goes for where a zone has it: the pen's own night, or `shot`, a held pen's keepers put down from outside its fence. `any`: whichever costs it least. */
/** `own`: by the area's own way down where it has one (R402); `pens`: never by that. */
export type WayIn = 'any' | PenHold | 'shot' | 'own' | 'pens'

/** What it keeps of a zone between ticks (BotMind.rooms). */
export interface RoomsMind {
  readonly zone: number
  /** By which of the zone's ways in it goes (`waysInto`), then by which it comes out. */
  readonly by: number
  /** Out, not in. */
  readonly leaving?: true
  /** Ways in it was turned from, and until when it lets them be. */
  readonly shunned: readonly { readonly by: number; readonly until: number }[]
  /** Stopped by something its way would have it walk through, it walks this heading until then, as a person steps back and round. */
  readonly round?: { readonly yaw: number; readonly until: number }
  /** Where something solid stopped it, and since when. */
  readonly pressed?: { readonly at: Vec2; readonly since: number }
  /** Till this tick he stays in the hall he fled into. Absent: he fled into none. */
  readonly hides?: number
}

/** Stopped this far by something solid, in one place for so long, it goes round for `seconds` (compact seed 3: 33 minutes between a table and a lamp post). */
const ROUND = { stoppedMetres: 4, placeMetres: 4, afterSeconds: 30, seconds: 1.5 } as const

const FRESH: RoomsMind = { zone: -1, by: -1, shunned: [] }
const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))
const turn = (from: number, to: number): number => {
  const d = (((to - from) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  return d > Math.PI ? d - 2 * Math.PI : d
}
const toward = (b: BreachState, to: Vec2, more: Partial<FirstPersonInput> = {}): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, to)), ...more })
/** Above ground, round what stands in a pen and by the ways out of it. */
const walkIn = (level: BreachLevel, b: BreachState, to: Vec2, more: Partial<FirstPersonInput> = {}): FirstPersonInput => {
  const next = onward(level, b, to, 1)
  return toward(b, next.at, { ...more, ...(next.low ? { crouch: true } : {}) })
}
/** Turned to the thing at `at`, for the free hand goes only to what it looks at (usable.ts). */
const facing = (b: BreachState, at: Vec2): Pick<FirstPersonInput, 'yawDelta'> => ({ yawDelta: distance(b.player.at, at) < 0.3 ? 0 : turn(b.player.yaw, yawTo(b.player.at, at)) })
/** E pressed at the thing at `at`: one tick down, one up. */
const press = (b: BreachState, at: Vec2 | null): FirstPersonInput => ({ ...IDLE_INPUT, use: !b.useHeld, ...(at === null ? {} : facing(b, at)) })

/** The animals of a pen that live. */
const keepersOf = (level: BreachLevel, b: BreachState, h: PenNight): Actor[] => b.actors.filter((a) => a.mode !== 'dead' && keptPenOf(level, a)?.at === h)

/**
 * Where to walk to on the way to `to` in a pen whose large one lies across the line there: by its head or its tail, whichever turns him less and has room. The walking net knows no bodies: he pushed at the
 * flank of the stables' sleeper for two minutes, whose way to the chute lies right behind it.
 */
function pastItsBody(level: BreachLevel, b: BreachState, h: PenNight, to: Vec2): Vec2 {
  const at = b.player.at, straight = yawTo(at, to)
  for (const a of keepersOf(level, b, h)) {
    const body = a.pack === null ? bodyOf(a.kind) : null
    if (body === null) continue
    const wide = body.wide + PLAYER.radius, spine = [-1, 0, 1].map((k) => add(a.at, scale(forward(a.facing), k * body.half)))
    if (spine.every((p) => distance(p, nearestOnSegment(p, at, to)) > wide)) continue
    // Along the line that just touches a circle round each point of its back, the outermost of them to either hand.
    const clear = wide + 0.3
    const by = [1, -1].map((hand) => spine.map((p) => {
      const far = Math.sqrt(Math.max(0, exact.square(distance(at, p)) - exact.square(clear))), off = turn(straight, yawTo(at, p)) + hand * exact.atan2(clear, far)
      return { off, past: add(at, scale(forward(straight + off), Math.max(1.5, far))) }
    }).reduce((x, y) => (hand * y.off > hand * x.off ? y : x))).filter(({ past }) => within(past, squareOf(level, h)))
    if (by.length > 0) return by.reduce((x, y) => (Math.abs(y.off) < Math.abs(x.off) ? y : x)).past
  }
  return to
}

/** Whether a pen's walkers keep `metres` off its door for the next `seconds` of their round. */
function clearFor(level: BreachLevel, b: BreachState, h: PenNight, metres: number, seconds: number): boolean {
  const keepers = keepersOf(level, b, h).filter((a) => a.mode !== 'stunned' && a.mode !== 'rest')
  if (keepers.length === 0) return true
  if (keepers.some((a) => distance(a.at, h.gate.inside) < metres || a.mode === 'search')) return false
  const mind = b.prowl?.find((m) => m.pack === h.keeps?.pack)
  for (let s = 0; s <= seconds; s += 0.5) {
    const at = mind === undefined ? onRound(h, 0, (b.tick as number) + s * TICK_HZ).at : roundLater(level, mind, s)
    // A pair that is not on its round is about something.
    if (at === null || distance(at, h.gate.inside) < metres) return false
  }
  return true
}

/** Seconds from before a pen's gate across it to its round door, and a little over. */
const IN_SECONDS = 12
const WALKER_METRES = 21
/** How long it lets a stall be whose pair it found up. */
const STALL_UP_SECONDS = 240

/** A way into a zone's hall from above: over a pen to its round door, or by a door of the hall that stands above ground; `at`: where one stands before going in. */
interface Into { readonly pen?: PenNight; readonly n?: number; readonly way?: HallWay; /** Down the ramp of a yard's arch, once its bars are up. */ readonly arch?: number; readonly at: Vec2 }
/** Those of a zone, its pens first. */
function waysInto(level: BreachLevel, zone: number): readonly Into[] {
  const room = level.rooms![zone]!, inTunnel = (w: HallWay): boolean => floorBelow(level.land?.below, w.door.before.x, w.door.before.z) !== undefined
  // The hall's door in his tunnel is come to by the pens' round doors.
  const arches = room.ways.some(inTunnel) ? level.land!.below!.mouths.map((m, arch): Into => ({ arch, at: add(m.at, scale(m.out, m.long + 0.8)) })) : []
  return [...(room.ways.some(inTunnel) ? room.pens.flatMap((pen, n): Into[] => (pen.comesUp === true ? [{ pen, n, at: pen.front?.outside ?? pen.gate.inside }] : [])) : []), ...room.ways.filter((w) => !inTunnel(w)).map((way): Into => ({ way, at: way.own === undefined ? way.door.before : (room.pens.find((h) => h.stall !== undefined)?.gate.outside ?? way.door.before) })), ...arches]
}

/** The way in of a zone a player that goes in by `way` chooses from where it stands: one that is so, else the one that costs it least. */
function choose(level: BreachLevel, b: BreachState, zone: number, way: WayIn, shunned: RoomsMind['shunned']): number {
  const costs: Readonly<Record<PenHold, number>> = { out: 0, kept: 6, asleep: 18, feeding: 24, held: 30 }, tick = b.tick as number, all = waysInto(level, zone), own = all.some((x) => x.way?.own !== undefined)
  const of = all.map((x, i) => {
    const walk = costTo(level, b, b.player.at, x.at, 1), its = x.way?.own !== undefined
    const asked = way === 'any' || (way === 'own' ? its || !own : way === 'pens' ? !its : x.pen !== undefined && x.pen.hold === (way === 'shot' ? 'held' : way))
    // One it was turned from is not the one it asked for any more: at the stables' own way, whose sleeper had woken, it chose the same stall again each tick and stood there till the night was given up (islands 1002 and 1015, 2026-12-27).
    const shuns = shunned.some((s) => s.by === i && s.until > tick)
    return { i, cost: (Number.isFinite(walk) ? walk : 1e6) + (x.pen === undefined ? 0 : costs[x.pen.hold]) + (way !== 'any' && (!asked || shuns) ? 1000 : 0) + (shuns ? 500 : 0) + (way === 'pens' && !asked ? 1e5 : 0) + (x.arch !== undefined && (b.rooms!.arches?.[x.arch] ?? 0) < 1 ? 1e7 : 0) }
  })
  return of.length === 0 ? -1 : of.reduce((a, c) => (c.cost < a.cost ? c : a)).i
}

/** The place in his tunnels it makes for once it is out of the hall: a hole something heavy has made, an arch, whose bars it winds up, or a round door whose bolt has not gone home and where nothing waits; the nearest, a pen with somebody in it counted for farther. `on`: that one stands open, and is walked through to there. `by`: the open
 * ways something follows him in by, which are none out; and at a winch he would stand with it behind him. */
function outBy(level: BreachLevel, b: BreachState, zone: number, by: ReadonlySet<string>): { readonly at: Vec2; readonly use: Vec2; readonly on?: Vec2; readonly metres: number } | null {
  const room = level.rooms![zone]!, dug = level.land!.below!, night = b.rooms!.zones[zone]!
  const all = [
    // Those that lead past the shut gate do not give (roomPlace.ts opensToHim).
    ...dug.mouths.flatMap((m, n) => ((b.rooms!.arches?.[n] ?? 0) < 1 && !opensToHim(level, b, m) ? [] : [{ at: add(m.at, scale(m.out, -1)), use: m.at, ...((b.rooms!.arches?.[n] ?? 0) >= 1 ? { on: add(m.at, scale(m.out, 2)), more: by.has(`below:bars:${m.cell}`) ? 400 : 0 } : { more: by.size > 0 ? 40 : 12 }) }])),
    ...room.pens.flatMap((h, n) => (h.comesUp !== true || night.shut === n ? [] : [{ at: h.gate.outside, use: h.gate.at, ...(standsOpen(h, b.rooms) ? { on: h.gate.inside } : {}), more: (h.hold === 'out' || h.hold === 'kept' ? 20 : 90) + (b.actors.some((a) => a.mode !== 'dead' && waitsAt(b, a, { zone, n })) || by.has(`below:door:${h.pen}`) ? 400 : 0) }])),
    // Up by a hole, over its earth: in a pen that somebody is up in as dear as that one's door.
    ...holesIn(level, b.rooms).flatMap((h) => { const up = rimOf(level, h.g)[0], pen = up === undefined ? undefined : room.pens.find((x) => within(up, squareOf(level, x))); return up === undefined ? [] : [{ at: h.earth.foot, use: h.earth.at, more: (pen === undefined || pen.hold === 'out' ? 8 : 95) + (by.has(h.key) ? 400 : 0) }] }),
  ].map((x) => ({ ...x, metres: tunnelMetres(level, b.player.at, x.at) + x.more })).filter((x) => x.metres < Infinity)
  return all.length === 0 ? null : all.reduce((x, y) => (y.metres < x.metres ? y : x))
}

/** The next point below ground on the way from `at` to a place in the hall or the foot of one of its stairs. */
const belowTo = (level: BreachLevel, zone: number, at: Vec2, goal: Vec2 | null): Vec2 => onwardBelow(level.rooms![zone]!, at, goal ?? level.rooms![zone]!.lever.at)

/** The thing of this hall that has to be done before his hand can go behind its terminal (R354: the damper in the high land's), where he works it; null: nothing. */
function firstBelow(level: BreachLevel, b: BreachState, zone: number): FirstPersonInput | null {
  const work = hallWorkOf(level, zone)
  if (work?.what !== 'damper' || b.rooms!.zones[zone]!.own?.done !== undefined) return null
  const room = level.rooms![zone]!, reach = hallWorkAt(level, b)
  if (reach !== null && distance(b.player.at, reach.hand) < 1.2) return { ...IDLE_INPUT, use: true, ...facing(b, reach.hand) }
  const { at, facing: front } = workPlace(room, work)
  return toward(b, onwardBelow(room, b.player.at, { x: at.x + exact.sin(front) * 1.1, z: at.z + exact.cos(front) * 1.1 }))
}

export interface RoomsStep {
  readonly mind: RoomsMind
  /** What it does now, or null: the breach bot walks, fights and reads the map. */
  readonly input: FirstPersonInput | null
  /** Where it walks to, in place of the map's ring. */
  readonly goal?: { readonly at: Vec2; readonly cell: SiteCell }
  /** It wants this animal shot before it goes in. */
  readonly shoots?: Actor
}

/** What is in a tunnel with him he minds from so near, along it, and shoots at from so near, metres; and so many seconds he stays in the hall he fled into. */
const FOLLOWED = { metres: 26, shoots: 10, hides: 15 } as const
/** Where earth trickles from a grate over his tunnel: under it, so near its middle, he goes on, at a run; and with it before him he stands off so far till it has come down, metres. */
const TRICKLES = { under: 2.6, off: 4.5 } as const
/**
 * One tick of a player in the night of rooms. `aim`: the job (zone) it makes for, or null when none is left; `threatened`: something
 * comes for it, which the breach bot answers unless it is a step from safety.
 */
export function roomsStep(level: BreachLevel, b: BreachState, given: RoomsMind | undefined, aim: number | null, way: WayIn, threatened: boolean): RoomsStep {
  let mind = given ?? FRESH
  const rooms = b.rooms!
  const tick = b.tick as number
  if (rooms.move !== undefined) return { mind, input: IDLE_INPUT }
  // ---- to the high land's hall by its cable, and in it, whatever pen it hangs over (R402)
  if (b.player.up?.on === 'cabin' || (way === 'own' && aim !== null && rooms.zones[aim]!.thrownAt === undefined)) {
    const by = liftStep(level, b, threatened)
    if (by !== null) return { mind, ...by }
  }
  const under = wayOf(level, b.player.underground)
  // ---- below ground
  if (under !== null) {
    const zone = under.zone, room = level.rooms![zone]!
    if (rooms.zones[zone]!.thrownAt === undefined) {
      const first = firstBelow(level, b, zone)
      if (first !== null) return { mind, input: first }
      // One press, and it goes on by itself.
      if (rooms.arm !== undefined) return { mind, input: IDLE_INPUT }
      if (terminalAt(level, b) !== null) return { mind, input: { ...IDLE_INPUT, use: !b.useHeld, yawDelta: turn(b.player.yaw, yawTo(b.player.at, casingAt(room))) } }
      return { mind, input: toward(b, belowTo(level, zone, b.player.at, null)) }
    }
    // Fled in here from what followed him, he waits till that has gone: up again at once he was heard at once, and in and out at one door for two minutes.
    if (mind.hides !== undefined && tick < mind.hides) return { mind, input: IDLE_INPUT }
    // Up by the stair it came down, or the nearest.
    const w = [...room.ways].sort((x, y) => distance(x.at, b.player.at) - distance(y.at, b.player.at))[0]!
    mind = { zone, by: -1, shunned: mind.shunned, leaving: true }
    return { mind, input: distance(b.player.at, w.at) < 1.1 ? press(b, stairAt(w)) : toward(b, belowTo(level, zone, b.player.at, w.at)) }
  }

  // ---- in his tunnels: to the hall's door, or out by an arch or a round door
  if (inTunnelNow(level, spotOf(level, b.player)) !== null) {
    // A hunter is in here with him: what he sees of it near he shoots at, and else he runs for where he was going, a door or the other end. The compies that run about down here he lets be, as he does anywhere.
    const after = b.actors.filter((a) => a.mode !== 'dead' && b.prowl?.some((m) => m.pack === a.pack) === true && inATunnel(level, a) && tunnelMetres(level, a.at, b.player.at) < FOLLOWED.metres).sort((x, y) => distance(x.at, b.player.at) - distance(y.at, b.player.at))[0]
    if (after !== undefined && b.rounds > 0 && distance(after.at, b.player.at) <= FOLLOWED.shoots && youSee(level, b.player, after)) return { mind, input: null, shoots: after }
    // Heard at the way he came in by, it is run from already.
    // In by the open door of an empty pen, and what hunts him not in after him yet: he shuts it.
    const open = openDoorAt(level, b.player, rooms)
    if (open !== null && b.prowl?.some((m) => (m.knows === 'coming' && m.inside === undefined) || (m.inside !== undefined && m.inside.went === undefined && m.inside.by === `below:door:${open.h.pen}`)) === true) return { mind, input: press(b, open.h.gate.at) }
    const giving = rooms.grates?.find((s) => s.is === 'gives'), over = giving === undefined ? undefined : level.land!.below!.grates.find((g) => g.cell === giving.cell), off = over === undefined ? Infinity : tunnelMetres(level, b.player.at, over.at)
    const runs = after !== undefined || b.prowl?.some((m) => m.inside?.nosed !== undefined) === true || off <= TRICKLES.under
    const at = (p: Vec2): FirstPersonInput => {
      const next = onwardInTunnel(level, b.player.at, p, 2, rooms)
      if (off > TRICKLES.under && off <= TRICKLES.off && tunnelMetres(level, next, over!.at) < off) return IDLE_INPUT
      return { ...toward(b, next), ...(runs ? { sprint: true, crouch: false } : {}) }
    }, zone = aim ?? (mind.zone >= 0 ? mind.zone : 0), far = (x: HallWay): number => tunnelMetres(level, b.player.at, x.door.before), w = level.rooms![zone]!.ways.filter((x) => far(x) < Infinity).sort((x, y) => far(x) - far(y))[0]
    if (aim !== null && w !== undefined) return { mind, input: distance(b.player.at, w.door.before) < 0.45 ? press(b, w.door.at) : at(w.door.before) }
    // Followed in here, the nearest door that is shut behind him, the hall's among them, or another end.
    const by = new Set((b.prowl ?? []).flatMap((m) => (m.inside === undefined ? [] : [m.inside.by]))), to = outBy(level, b, zone, by), n = archAt(level, b.player)
    if (by.size > 0 && w !== undefined && (to === null || far(w) < to.metres)) return { mind: { ...mind, hides: tick + FOLLOWED.hides * TICK_HZ }, input: distance(b.player.at, w.door.before) < 0.45 ? press(b, w.door.at) : at(w.door.before) }
    if (to === null) return { mind, input: null }
    if (distance(b.player.at, to.at) > 0.45 && (to.on === undefined || distance(b.player.at, to.use) > 1.6)) return { mind, input: at(to.at) }
    if (to.on !== undefined) return { mind, input: toward(b, to.on) }
    // The bars are wound by one hold, begun once they are what his hand is at: the hall's door is in the same square, and pressed while he still turned from that it took him down again, over and over.
    return { mind, input: n !== null ? { ...IDLE_INPUT, use: usableOf(level, b)?.kind === 'arch', ...facing(b, to.use) } : press(b, to.use) }
  }

  // ---- stopped by something solid for long, outside a pen or in one (the landing, seeds 7 and 14: the end of a drain's wall, a sleeper across its line)
  if ((b.player.stoppedMetres ?? 0) >= ROUND.stoppedMetres && mind.round === undefined) {
    // Reading the map again (mapReader.ts) puts most of it right. Stopped at one place still: back and to a side, another side each time.
    if (mind.pressed === undefined || distance(mind.pressed.at, b.player.at) > ROUND.placeMetres) mind = { ...mind, pressed: { at: b.player.at, since: tick } }
    else if (tick - mind.pressed.since > ROUND.afterSeconds * TICK_HZ) {
      const { pressed: _there, ...rest } = mind
      mind = { ...rest, round: { yaw: b.player.yaw + Math.PI + [0.6, -0.6, 1.3, -1.3][Math.floor(tick / 7) % 4]!, until: tick + ROUND.seconds * TICK_HZ } }
    }
  }
  if (mind.round !== undefined) {
    if (tick < mind.round.until) return { mind, input: { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, mind.round.yaw) } }
    const { round: _done, ...rest } = mind
    mind = rest
  }

  // ---- in a pen: down by its round door if it came for that, else out of it by its gate
  const pen = level.rooms!.flatMap((r, z) => r.pens.map((h, i) => ({ h, z, i }))).find(({ h }) => within(b.player.at, squareOf(level, h)))
  const forIt = pen !== undefined && aim === pen.z && rooms.zones[pen.z]!.thrownAt === undefined, ownDoor = pen?.h.stall === undefined ? undefined : level.rooms![pen.z]!.ways.find((w) => w.own !== undefined)
  if (pen !== undefined && forIt && (pen.h.comesUp === true || ownDoor !== undefined)) {
    const { h } = pen, quiet = (h.hold === 'asleep' || h.hold === 'feeding') && !isUp(rooms, { zone: pen.z, n: pen.i }), door = ownDoor === undefined ? h.gate.inside : ownDoor.door.before, use = ownDoor === undefined ? h.gate.at : ownDoor.door.at
    // At its door: in, whatever comes.
    if (distance(b.player.at, door) < 1.2) return { mind, input: ownDoor === undefined && standsOpen(h, rooms) ? toward(b, h.gate.outside) : press(b, use) }
    if (threatened && distance(b.player.at, door) > 9) return { mind, input: null }
    return { mind, input: walkIn(level, b, pastItsBody(level, b, h, door), { crouch: quiet && !threatened }) }
  }
  // Out of a pen whose gate hangs open it goes on as it goes anywhere, by the gate or by whatever else leads out.
  if (pen !== undefined && pen.h.fence === 'whole' && pen.h.hold !== 'out') {
    const g = onFoot(pen.h)
    if (threatened && distance(b.player.at, g.inside) > 6) return { mind, input: null }
    if (gateAt(level, b.player, rooms) !== null && distance(b.player.at, g.inside) < 1.6) return { mind, input: press(b, g.at) }
    return { mind, input: walkIn(level, b, g.inside, { sprint: b.player.sprintLeft > PLAYER.sprintSeconds / 2 }) }
  }

  // ---- outside: choose the way in, walk to it, wait at its gate, go in
  if (aim === null) return { mind, input: null }
  if (mind.zone !== aim || mind.leaving === true || mind.by < 0) mind = { zone: aim, by: choose(level, b, aim, way, mind.zone === aim ? mind.shunned : []), shunned: mind.zone === aim ? mind.shunned : [] }
  const into = waysInto(level, aim)[mind.by]
  if (into === undefined) return { mind, input: null }
  const goal = { at: into.at, cell: cellOfWorld(into.at, level.cellWorldMetres)! }, h = into.pen ?? (into.way?.own === undefined ? undefined : level.rooms![aim]!.pens.find((x) => x.stall !== undefined))
  // Down a ramp whose bars are up: from its head on straight in under them.
  if (into.arch !== undefined) {
    const m = level.land!.below!.mouths[into.arch]!, d = sub(b.player.at, m.at), along = dot(d, m.out)
    return along < m.long + 1.6 && Math.abs(d.x * m.out.z - d.z * m.out.x) < m.half ? { mind, input: toward(b, add(m.at, scale(m.out, -1.5))) } : { mind, input: null, goal }
  }
  // A door of the hall above ground: to it, and in.
  if (h === undefined) return distance(b.player.at, into.at) > 1.1 || threatened ? { mind, input: null, goal } : { mind, input: press(b, into.way!.door.at) }
  // An empty pen's small door stands open: to it, and through it; and so to the round door across the pen. Sent to that from outside he went up and down along the nearest fence.
  if (h.hold === 'out' && h.fence === 'whole' && h.front !== undefined && !within(b.player.at, penGround(level, h))) return distance(b.player.at, h.front.outside) > 1.2 || threatened ? { mind, input: null, goal } : { mind, input: toward(b, h.front.inside) }
  if (h.fence === 'broken' || (h.hold === 'out' && h.stall === undefined)) return { mind, input: null, goal: { at: h.gate.inside, cell: cellOfWorld(h.gate.inside, level.cellWorldMetres)! } }
  const g = onFoot(h), n = level.rooms![aim]!.pens.indexOf(h)
  if (distance(b.player.at, g.outside) > 2.2 || threatened) return { mind, input: null, goal }
  if (h.hold === 'held' && way === 'shot') {
    const standing = keepersOf(level, b, h).filter((a) => a.mode !== 'stunned' && a.mode !== 'rest').sort((p, q) => distance(p.at, b.player.at) - distance(q.at, b.player.at))[0]
    if (standing !== undefined && b.rounds > 0) return distance(standing.at, b.player.at) < (standing.pack === null ? 32 : 24) ? { mind, input: null, goal, shoots: standing } : { mind, input: { ...IDLE_INPUT, yawDelta: turn(b.player.yaw, yawTo(b.player.at, standing.at)) } }
  }
  const about = (h.hold === 'held' || isUp(rooms, { zone: aim, n })) && !clearFor(level, b, h, WALKER_METRES, IN_SECONDS)
  if (about && waysInto(level, aim).length > 1 && (h.stall !== undefined || (b.player.stoppedMetres ?? 0) === 0 && mind.shunned.length < 6 && tick % (45 * TICK_HZ) === 0)) {
    // No place in a stall is that far from its door, so its pair up and about never leaves it clear; and at a pen that does not clear one tries another: another of the zone's ways in (the cliffs, seed 6: half an hour crouched at a stall's gate).
    const shunned = [...mind.shunned.filter((s) => s.until > tick), { by: mind.by, until: tick + STALL_UP_SECONDS * TICK_HZ }], by = choose(level, b, aim, way, shunned), at = waysInto(level, aim)[by]!.at
    return { mind: { zone: aim, by, shunned }, input: null, goal: { at, cell: cellOfWorld(at, level.cellWorldMetres)! } }
  }
  if (about) return { mind, input: { ...IDLE_INPUT, crouch: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, h.gate.inside)) } }
  if (gateAt(level, b.player, rooms) !== null) return { mind, input: press(b, g.at) }
  return { mind, input: toward(b, g.at) }
}

const squareMemo = new WeakMap<PenNight, ReturnType<typeof penGround>>()
function squareOf(level: BreachLevel, h: PenNight): ReturnType<typeof penGround> {
  let sq = squareMemo.get(h)
  if (sq === undefined) squareMemo.set(h, (sq = penGround(level, h)))
  return sq
}
