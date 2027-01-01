/**
 * lane/no-screen, 2026-12-22 (R237): the frame of the night with no screen. The owner: "You don't ever get a GUI when you're in
 * 1st person mode as the park founder." `withoutScreen` takes the breach's frame and leaves only what is in the world: your own
 * hands and what they do (`OwnHandsView`, posed by src/assets/looks/brochure/ownHands.ts through src/game/fp/ownHands.ts), the loose
 * rounds on the ground, and the lines spoken (speech.ts). Everything that was drawn over it for reading goes: the key pictures, the folded
 * map's prompt, the first-aid mark over a station, a tracer. Its marks are gone; the facts stay in the frame's HUD for the tools
 * that play the night without looking at it (tools/play), which no screen draws.
 */
import { handFree } from '../breach/struck.ts'
import { robbedAt } from '../breach/crates.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LockedThing, OwnHands, OwnHandsView, WorldReach } from '../../contract/ownHands.ts'
import type { EntityView, FirstPersonView, Keycap, Vec3 } from '../../contract/view.ts'
import * as exact from '../geom/exactMath.ts'
import { CHAIR } from '../data/chair.ts'
import { DOGS, DOOR_TRIES } from '../data/opening.ts'
import { doorAcross, doorTry, doorWheel, wheelTurned, winds } from './opening.ts'
import { JEEP } from '../data/journey.ts'
import { AIM, BINDING, LAMP, LOOK_IN, REVOLVER, SLIPS, SWAP, tookFor } from '../data/ownHands.ts'
import { PISTOL } from '../data/mapNight.ts'
import { AMMO, JOB, PLAYER } from '../data/breach.ts'
import { STATION_ROOM } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { inPalm, roundTakes } from '../breach/cylinder.ts'
import { GUN_ROOM, roomAhead } from '../breach/gunRoom.ts'
import { aimOf, pulledBy } from '../breach/ownHands.ts'
import { triedAs } from '../breach/locked.ts'
import { asksToBind, heartUp } from '../breach/aid.ts'
import { leansOn } from '../breach/leansOn.ts'
import { holdsFrame } from '../breach/porch.ts'
import { PORCH } from '../data/openingNight.ts'
import { armWants, usableOf, zoneOfWay } from '../breach/usable.ts'
import { wrapAngle } from '../breach/player.ts'
import { depthUnder, zoneBelow } from '../breach/roomPlace.ts'
import { tornWires } from './hubView.ts'
import { FLOOR_Y } from './roomPieces.ts'
import { GRAZE } from '../data/prowl.ts'
import { distance, forward } from '../geom/vec2.ts'
import { feetOf } from '../ground/world.ts'
import { bottleHand } from './bottleView.ts'
import { jeepHands } from './jeepView.ts'
import { linesOf, onTheBar } from '../breach/ride.ts'
import { seatHands } from './seatView.ts'
import { barHands } from './trolleyView.ts'
import { liftGrip } from './liftView.ts'
import { dinnerHands } from './dinnerView.ts'
import { belowRoom, cardHand, doorHand, eyeDrop, railHand, roomReachOf } from './roomView.ts'
import { TREATS } from '../data/unasked.ts'
import { pipeHand, unaskedReach } from './unaskedView.ts'
import { spoken } from './speech.ts'
import { liesAt, looseNow } from '../breach/looseRounds.ts'
import { lampBurns } from '../breach/handLamp.ts'
import type { LooseRounds } from '../../contract/ownHands.ts'
import { clear, yourEye } from '../ground/sight.ts'

/** How the hand takes what is shut. */
const GRIPS = {
  door: 'wheel', bar: 'lever', bay: 'take', radio: 'press', aid: 'take', gate: 'lever', back: 'press', front: 'lever', roomDoor: 'take', cupboard: 'take', gunRack: 'take', car: 'take', crate: 'take', kiosk: 'lever', cage: 'take', machine: 'press', bars: 'take',
} as const satisfies Record<LockedThing['what'], string>

/** 592: how his hand slides off what he only tapped at (SLIPS); null: it does not. */
function slipping({ hands, tick, useHeld }: Pick<BreachState, 'hands' | 'tick' | 'useHeld'>): { readonly grip: number; readonly slip: number; readonly pull: number } | null {
  const t = hands?.slips === undefined ? Infinity : (tick - hands.slips) / TICK_HZ, ease = (k: number): number => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }
  if (useHeld || t >= SLIPS.again) return null
  return { grip: 1 - ease(t / SLIPS.off), slip: ease(t / SLIPS.off) * (1 - ease((t - SLIPS.stays) / (SLIPS.again - SLIPS.stays))), pull: 0 }
}

/** What the free hand goes to, and how it slides off what he only tapped at (592). */
function reachOf(act: BreachAct, caps: readonly Keycap[], hold: number | null, shut: number | null): WorldReach | null {
  const r = reachesFor(act, caps, hold, shut), tries = slipping(act.breach)
  return r === null || tries === null || r.done !== null || r.grip === 'lean' ? r : { ...r, strain: 0.6 * tries.grip, tries }
}

/** 629: where he sees his hand gone out to what stands beside or behind him: at the edge of what he sees, on that side, at its height, so that he knows which way to turn. */
function inFrame({ player: { at, yaw } }: Pick<BreachState, 'player'>, to: Vec3): Vec3 {
  const x = to.x - at.x, z = to.z - at.z, look = forward(yaw), ahead = x * look.x + z * look.z, right = -x * look.z + z * look.x, off = exact.atan2(right, ahead)
  if (Math.abs(off) <= SIDE.most) return to
  const turned = yaw - Math.sign(off) * SIDE.most, way = forward(turned)
  return { x: at.x + way.x * SIDE.metres, y: to.y, z: at.z + way.z * SIDE.metres }
}
const SIDE = { most: 0.56, metres: 0.62 } as const

/** What he pulls down, by the point of it the rules have him take (usable.ts LEVER_BAR): how far under that and in from it the middle of the bar is as it is drawn, and half as thick as it is, metres. */
const BARS = { box: { under: 0.11, in: 0.115, half: 0.125 }, brake: { under: 0.038, in: 0, half: 0.0375 } } as const
const onBar = (at: Vec3, facing: number, bar: (typeof BARS)[keyof typeof BARS]): Pick<WorldReach, 'at' | 'across' | 'half'> => ({
  at: { x: at.x - exact.sin(facing) * bar.in, y: at.y - bar.under, z: at.z - exact.cos(facing) * bar.in }, across: { x: exact.cos(facing), y: 0, z: -exact.sin(facing) }, half: bar.half,
})
/** The rim of the tunnel door's wheel, by its hub on the leaf. */
const onDoorRim = (hub: Vec3, across: Vec3): Pick<WorldReach, 'at' | 'across' | 'half' | 'rim'> => ({ at: { x: hub.x - across.z * DOGS.out, y: hub.y, z: hub.z + across.x * DOGS.out }, across, rim: DOGS.rim, half: DOGS.half })

/** What the free hand goes to: the one thing use works (usable.ts), the lid you look out from under, the tunnel door's wheel in the opening. */
function reachesFor(act: BreachAct, caps: readonly Keycap[], hold: number | null, shut: number | null): WorldReach | null {
  const { breach: b, level } = act
  // 531: the opening's door shut, he winds its wheel, before all else: that door is a locked one as well by now, and his hand lay on it.
  if (winds(b.opening)) return { grip: 'wheel', ...onDoorRim(doorWheel(level, 1), doorAcross(level, b.opening, b.player.yaw)), done: wheelTurned(b.opening), strain: 0.6 }
  // 2027-01-01: on the frame before the bunker's door, which he does not let go of while the man is eaten.
  const frame = holdsFrame(level, b)
  if (frame !== null) return { grip: 'crank', at: frame, done: 0, strain: 0.35, across: { x: 0, y: 1, z: 0 }, half: PORCH.thick / 2 }
  if (b.rooms?.move !== undefined) return railHand(level, b)
  const wheel = cardHand(level, b) ?? (b.useHeld ? null : doorHand(level, b))
  if (wheel !== null) return wheel
  const usable = usableOf(level, b)
  // What it has tried and found shut it does not go out to again.
  // Nor to a wreck, by a hut or on the road: a jeep that goes has its bell and its lamps, and the hand is for that one (R369, R370; far-5, 149: "wasted"). E at a wreck is answered all the same.
  const passed = usable?.kind === 'locked' && !b.useHeld && (usable.thing.what === 'car' || b.hands?.tried?.includes(triedAs(usable.thing)) === true)
  const u = passed ? null : usable
  if (u !== null) {
    switch (u.kind) {
      case 'lever': {
        const pulling = b.holding !== null && 'relay' in b.holding.target && b.holding.target.relay === u.relay.id
        const seconds = b.relayProgress[u.relay.id] ?? 0
        const stuck = pulling && pulledBy(seconds, 1 / TICK_HZ).stuck
        return { grip: 'lever', ...onBar(u.at, u.relay.facing ?? 0, BARS.box), done: pulling ? Math.min(1, seconds / JOB.pullSeconds) : null, strain: pulling ? (stuck ? 1 : 0.3) : 0 }
      }
      case 'rack':
        return { grip: 'take', at: u.at, done: null, strain: 0 }
      case 'radio':
        return { grip: 'press', at: u.at, done: b.useHeld ? 1 : null, strain: 0 }
      case 'aid':
      case 'rounds':
        return { grip: 'take', at: u.at, done: null, strain: 0 }
      // R372: on his own arm, with the dressing he has for it.
      case 'arm':
        return { grip: 'arm', at: u.at, done: b.hands?.arm === undefined ? null : 1, strain: b.hands?.arm === undefined ? 0 : 0.7 }
      case 'locked':
        return { grip: GRIPS[u.thing.what], at: u.at, done: b.useHeld ? 0.04 : null, strain: b.useHeld && u.thing.what !== 'radio' && u.thing.what !== 'aid' ? 1 : 0 }
      // R294: his gondola's lever, a ladder's rungs, the cable over a cabin that hangs dead.
      case 'cable': {
        const seconds = b.cables![u.line]!.pull?.seconds ?? 0, pulling = b.useHeld && seconds > 0
        return { grip: 'lever', ...onBar(u.at, linesOf(level)[u.line]!.stations[u.station]!.lever.facing, BARS.box), done: pulling ? Math.min(1, seconds / JOB.pullSeconds) : null, strain: pulling ? (pulledBy(seconds, 1 / TICK_HZ).stuck ? 1 : 0.3) : 0 }
      }
      // R326: his coaster's brake.
      case 'brake': {
        const seconds = b.coasters![u.coaster]!.pull ?? 0, pulling = b.useHeld && seconds > 0
        return { grip: 'lever', ...onBar(u.at, level.own!.coasters![u.coaster]!.station.brake.facing, BARS.brake), done: pulling ? Math.min(1, seconds / JOB.pullSeconds) : null, strain: pulling ? (pulledBy(seconds, 1 / TICK_HZ).stuck ? 1 : 0.3) : 0 }
      }
      // R438: the side of the front car; the bar, to put it up.
      case 'seat':
        return { grip: 'take', at: u.at, done: null, strain: 0 }
      // R402: the brake, the lamp and the crank of the cabin that goes to the high land's hall.
      case 'chair': {
        const x = b.cables![u.line]!.chair!
        if (u.part === 'lamp') return { grip: 'press', at: u.at, done: b.useHeld ? 1 : null, strain: 0 }
        const grip = u.part === 'gate' ? null : liftGrip(level, b, u.part), at = grip?.at ?? u.at
        if (u.part === 'crank') return { grip: 'crank', at, done: b.useHeld ? (x.wound ?? 0) : null, strain: b.useHeld ? 0.7 : 0, ...(grip === null ? {} : { across: grip.line, half: 0.039 }) }
        // Till he pulls it his hand is shown him before it, in the frame; pulling, it has hold of it.
        return { grip: 'lever', at: x.does === 'stands' && !(b.useHeld && (x.pull ?? 0) > 0) ? inFrame(b, at) : at, done: b.useHeld && (x.pull ?? 0) > 0 ? Math.min(1, x.pull! / CHAIR.pull) : null, strain: x.does === 'stands' && b.useHeld ? 0.5 : 0, ...(grip === null ? {} : { across: grip.line, half: 0.028 }) }
      }
      // R389: what nobody asks of him.
      case 'unasked':
        return unaskedReach(level, b)
      // 570, 602, 560: to the cradle, round the tap's handle, round with the crank.
      case 'left':
        return { grip: u.what === 'telephone' ? 'take' : 'crank', at: u.at, done: b.useHeld ? u.share : null, strain: b.useHeld ? 0.3 : 0, half: u.what === 'tap' ? 0.0375 : 0.028 }
      case 'pipe':
      case 'scope':
      case 'phone':
        return { grip: 'press', at: b.player.underground === null ? u.at : pipeHand(level, b, u.at), done: b.useHeld ? 1 : null, strain: 0 }
      case 'palm':
        return { grip: 'offer', at: u.at, done: b.useHeld ? Math.min(1, (b.hands?.offers ?? 0) / (TREATS.takes * TICK_HZ)) : null, strain: 0 }
      case 'rungs':
      case 'rope':
        return { grip: 'take', at: u.at, done: null, strain: 0 }
      // R340: a jeep's door, its key held over, what it wants.
      case 'jeep': {
        const { does, id } = u.use, n = b.jeeps![id], turned = n?.turned ?? 0, over = n?.over === true || n?.asks === true
        // R430: the open door of one that does not go: his hand closes on it and it comes with that; with somebody at the glass it holds it.
        if (does === 'shut') return { grip: 'take', at: u.at, done: (n?.door?.shut ?? 0) > 0 ? n!.door!.shut : null, strain: (n?.door?.shut ?? 0) > 0 ? 0.3 : 0 }
        if (does === 'out' && n?.holdsOut !== undefined) return { grip: 'take', at: u.at, done: 0.5, strain: 0.5 }
        return { grip: does === 'key' ? 'press' : 'take', at: u.at, done: does === 'key' && over ? Math.min(1, turned / JEEP.key.seconds) : null, strain: does === 'key' && over ? 0.6 : 0 }
      }
      default:
        return roomReachOf(level, b, u)
    }
  }
  const held = leansOn(level, b.player)
  if (held !== null) return { grip: 'lean', at: held, done: null, strain: 0 }
  // The opening's door: what the other nights drew an E on.
  const cap = caps.find((c) => c.keys.includes('E') && c.at !== null)
  if (cap === undefined || cap.at === null || b.opening === null) return null
  const done = b.useHeld || (shut !== null && shut > 0) ? (shut === null ? (hold ?? 0) : wheelTurned(b.opening)) : null
  const tries = done === null ? doorTry(b.opening) : null
  return { grip: 'wheel', ...onDoorRim(cap.at, doorAcross(level, b.opening, b.player.yaw)), done, strain: tries?.strain ?? (done === null ? 0 : 0.4), ...(tries === null ? {} : { tries: { grip: tries.grip, slip: tries.slip, pull: tries.leaf / DOOR_TRIES.leaf } }) }
}

const secondsSince = (b: BreachState, tick: number | undefined): number | null => (tick === undefined ? null : (b.tick - tick) / TICK_HZ)

/** Your hands this frame, as the rules have them. */
export function ownHandsOf(act: BreachAct, view: FirstPersonView): OwnHandsView | null {
  const { breach: b } = act
  const h = b.hands
  if (h === undefined) return null
  const gun: OwnHands['gun'] = !b.armed || b.mapNight === undefined ? null : b.mapNight.gun === 'pistol' ? 'revolver' : 'rifle'
  const pull = h.pull === undefined ? 0 : Math.min(1, h.pull / Math.max(1, Math.round(REVOLVER.pullSeconds * TICK_HZ)))
  // Cocked or pulled, the cylinder has already turned to the chamber that is next.
  const lifted = Math.max(pull, h.hammer)
  const swapped = h.swap === undefined ? 1 : Math.abs((2 * h.swap.ticks) / Math.round(SWAP.seconds * TICK_HZ) - 1)
  // The paper up, or both hands on it going down: no gun in the frame.
  const paper = view.entities.some((e) => e.key.startsWith('held:map'))
  // R372: the dressing he winds on himself, and the one out of a box, are one to the eye.
  const binding = h.binding !== undefined ? h.binding / (BINDING.seconds * TICK_HZ) : h.arm !== undefined && h.roll === true ? h.arm / (BINDING.own.seconds * TICK_HZ) : null
  const loading = h.loading === undefined ? null : { of: h.loading.of, share: Math.min(1, h.loading.seconds / (h.loading.of === 'cases' ? LOOK_IN.casesSeconds : roundTakes(h))) }
  const took = secondsSince(b, h.took?.tick)
  const caps = view.keycaps ?? []
  // R340: at a jeep's wheel both hands are on it, and what is in reach is the key; stopped for good, the door.
  // R375: his hands leave the wheel for the gun, and it is seen to come up (jeep.ts jeepHolds).
  const sits = b.player.jeep !== undefined, gunOut = sits ? Math.min(1, 3 * Math.max(h.raised, h.open, h.swap === undefined ? 0 : 1)) : 0, wound = sits && (binding !== null || armWants(b)), wheel = gunOut > 0 || wound ? null : (jeepHands(act) ?? barHands(act.level, b) ?? seatHands(act.level, b) ?? dinnerHands(act.level, b))
  const waking = b.wokeAt !== undefined && b.tick - b.wokeAt < 60
  return {
    gun,
    // R438: getting over the gate and in the seat it lies in his lap, till the bar has let him go.
    drawn: paper || waking || b.leaving !== undefined || onTheBar(b.player.up) || (wheel?.share ?? 0) > 0.15 || binding !== null || b.bottles?.held !== undefined ? 0 : sits && b.jeeps![b.player.jeep!.id]!.dead === undefined ? swapped * gunOut : swapped * gunBy(act.level, b),
    raised: h.raised,
    aim: aimOf(b),
    hammer: h.hammer,
    trigger: pull,
    turned: h.turned,
    turn: (h.turn ?? 0) + lifted,
    chambers: h.chambers,
    shot: ((s) => (s === null || s > 3 ? null : s))(secondsSince(b, h.shotAt)),
    open: h.open,
    ...(h.open > 0 && h.looked < 0 ? { shuts: true as const } : {}), ...(h.open > 0 && heartUp(act.level, b) ? { shakes: true as const } : {}),
    loading: gun === 'revolver' ? loading : null,
    palm: gun === 'revolver' ? inPalm(h) : 0,
    ...casesBy(act),
    magazine: gun === 'rifle' ? { out: h.open, rounds: b.rounds, holds: AMMO.doorRifle.holds } : null,
    ...(wheel === null || paper ? {} : { wheel }),
    // R433: the hand with a bottle in it goes out to nothing else.
    ...((bottle) => (bottle === undefined || paper ? {} : { bottle }))(bottleHand(act.level, b)),
    reach: paper || binding !== null || b.bottles?.held !== undefined || b.rooms?.ride !== undefined || b.rooms?.dinner?.held !== undefined || h.open > 0 || h.raised > 0.5 || (sits && !wound && b.jeeps![b.player.jeep!.id]!.dead === undefined && b.jeeps![b.player.jeep!.id]!.flat === undefined) ? null : reachOf(act, caps, view.hud.hold, view.opening?.doorShut ?? null),
    ...tornNow(act.level, b),
    took: took === null || h.took === undefined || took > 1.2 * tookFor(h.took.what, h.took.own) || (h.took.what === 'pen' && !(handFree(b) && !paper)) ? null : { seconds: took, what: h.took.what, rounds: h.took.rounds, ...(h.took.own === undefined ? {} : { own: true as const }) },
    binding,
    bound: h.bound === true,
    ...(h.nearly === undefined ? {} : { nearly: true as const }),
    walk: { metres: b.player.walkedMetres, pace: h.stir < 0.15 ? 'still' : b.player.stance === 'sprint' ? 'run' : b.player.stance === 'crouch' ? 'crouch' : 'walk' },
    ...((room) => (room < GUN_ROOM ? { ahead: room } : {}))(gun === null ? GUN_ROOM : roomAhead(act.level, b)),
    low: b.player.stoop ?? 0,
    seconds: b.tick / TICK_HZ,
    hurt: b.hurt !== undefined,
    ...(asksToBind(b, b.hurt !== undefined && armWants(b)) ? { asks: true as const } : {}),
    ...(h.lamp === undefined ? {} : { lamp: { on: h.lamp.on, seconds: secondsSince(b, h.lamp.at)!, asks: h.lamp.told !== true && ((s) => s >= LAMP.asks.after && s < LAMP.asks.after + LAMP.asks.seconds)(secondsSince(b, h.lamp.at)!) } }),
    ...thrownAside(b),
  }
}

/** R447: with his arm in behind a terminal the gun hangs low, out of the way of the glass; and comes up with him as he looks round. */
function gunBy(level: BreachLevel, b: BreachState): number {
  const arm = b.rooms?.arm
  if (arm === undefined || b.rooms!.zones[arm.zone]!.thrownAt !== undefined) return 1
  const off = Math.abs(wrapAngle(b.player.yaw - level.rooms![arm.zone]!.lever.facing))
  return 0.3 + 0.7 * Math.max(0, Math.min(1, (off - 0.7) / 0.9))
}
/** R447: the wires in his fist, torn out a moment ago. */
function tornNow(level: BreachLevel, b: BreachState): Pick<OwnHandsView, 'torn'> {
  const room = b.rooms === undefined ? undefined : zoneBelow(level, b.player), torn = room === undefined ? undefined : tornWires(level, b, level.rooms!.indexOf(room), FLOOR_Y - depthUnder(level, room))
  return torn === undefined ? {} : { torn }
}
/** The fired cases he has dropped that lie near enough to be seen: on the floor he stood on (the eye's own height there, less his), and under the ground only from under it. */
function casesBy({ level, breach: b }: BreachAct): Pick<OwnHandsView, 'cases'> {
  const you = b.player, cases = (b.hands?.dropped ?? []).flatMap(({ tick, at, yaw, feet, underground, from }, i) => {
    if ((underground === null) !== (you.underground === null) || tick > b.tick || distance(at, you.at) > CASES_SEEN) return []
    const { feet: _f, ...body } = you, then = { ...b, player: { ...body, at, underground, stoop: 0, stance: 'walk' as const, ...(feet === undefined ? {} : { feet }) } }
    const y = (underground === null ? feetOf(level, then.player) : 0) + eyeDrop(level, then)
    return [{ id: tick * LOOK_IN.lots + i, at: { x: at.x, y, z: at.z }, yaw, seconds: (b.tick - tick) / TICK_HZ, from }]
  })
  return cases.length === 0 ? {} : { cases }
}
/** Metres. A case is a finger's breadth. */
const CASES_SEEN = 9

/** The barrel thrown to where a round from the hip went (AIM.thrown). */
function thrownAside({ hands: h, ...b }: BreachState): Pick<OwnHandsView, 'flew'> {
  const since = h?.shotAt === undefined ? Infinity : (b.tick - h.shotAt) / TICK_HZ
  if (h?.flew === undefined || since >= 2 * AIM.thrown.seconds) return {}
  const k = AIM.thrown.times * Math.min(1, 2 - since / AIM.thrown.seconds) * (1 - h.raised)
  return { flew: { yaw: h.flew.yaw * k, pitch: h.flew.pitch * k } }
}

/** What is held on the frame is your hands' own to draw: the old hands and guns, and what a shot drew from an old gun's muzzle. */
const OLD_HELD = new Set(['held:hands', 'held:pistol', 'held:rifle'])
const overTheWorld = (e: EntityView): boolean => OLD_HELD.has(e.key) || e.asset === 'fx.tracer' || e.asset === 'fx.muzzle'

/**
 * A hut's case as it is drawn here (station.ammo TRAY, ROBBED): a tray open to the sky with its rounds standing in it; bare, once he has emptied it; its plate wrenched up,
 * where there was nothing in it when he came. Shut, it wears three painted rounds on its door, which were read as three rounds in it (2026-12-22).
 */
const CASE = { tray: 100, robbed: 120, /** R371 (far-5, 128: "like candles, a tray of chips"): with the carbine lying across it, for one who has none yet. */ carbine: 140 } as const
/**
 * A station that holds rounds says so by its light alone (R226). Its window counted them in cartridges half a metre high, 1 to 16 of them on a shelf of
 * 24; to a fresh player of 2026-12-23 they were brass "as big as my arm" on the counter, and she pressed E at them three times.
 */
const STATION_HOLDS = 17
const shownAsItIs = (level: BreachLevel, { mapNight, racksSeen }: Pick<BreachState, 'mapNight' | 'racksSeen'>) => (e: EntityView): EntityView => {
  if (e.asset === 'station.ammo') {
    const rounds = e.clip === 'closed' ? 0 : (e.variant ?? 0)
    const had = level.stations.some((s) => s.rounds > 0 && e.key === `station:${s.cell}:ammo`)
    // Somebody was at it: the plate is up, and what is left lies in it; and so it stays once he has that.
    if (level.stations.some((s) => e.key === `station:${s.cell}:ammo` && robbedAt({ ...(racksSeen === undefined ? {} : { racksSeen }) }, s.cell))) return { ...e, clip: 'open', variant: CASE.robbed + rounds }
    return { ...e, clip: 'open', variant: rounds === 0 && !had ? CASE.robbed : (rounds > 0 && PISTOL.rackGivesRifle && mapNight?.gun === 'pistol' && mapNight.holstered?.gun !== 'rifle' ? CASE.carbine : CASE.tray) + rounds }
  }
  const shown = e.variant ?? 0
  const rounds = ((shown % STATION_ROOM.log) - 100) % 24
  return e.asset === 'station.security' && shown % STATION_ROOM.log >= 100 && rounds > 0 && rounds < STATION_HOLDS ? { ...e, variant: shown - rounds + STATION_HOLDS } : e
}

/**
 * Rounds on the ground in the light of his hand lamp (2027-01-01; four players went by sixty-seven of them within three metres and wrote of hardly any, three of them long without a live one; of thirty looks from there none said what it was): their brass is
 * bright, and a gleam runs over it every so many seconds and lasts so long, no smaller than it is from so far. Out of the lamp they are as they were. prop.rounds' variants for the two.
 */
const BRASS = { metres: 8, degrees: LAMP.beam.spread + 3, every: 1.3, lasts: 0.4, small: 2.2, lit: 20, gleam: 40 } as const
/** Whether the lamp in his hand shines on a thing on the ground. */
function inHisBeam({ level, breach: b }: BreachAct, r: LooseRounds): boolean {
  if (!lampBurns(b)) return false
  const eye = b.player.underground === null ? yourEye(level, b.player) : { ...b.player.at, y: eyeDrop(level, b) + PLAYER.eyeHeight }, to = { x: r.at.x - eye.x, y: liesAt(level, r) + 0.06 - eye.y, z: r.at.z - eye.z }, d = exact.hypot(to.x, to.y, to.z)
  if (d > BRASS.metres) return false
  const flat = exact.cos(b.player.pitch), look = { x: -exact.sin(b.player.yaw) * flat, y: exact.sin(b.player.pitch), z: -exact.cos(b.player.yaw) * flat }
  return (to.x * look.x + to.y * look.y + to.z * look.z) / d >= exact.cos((BRASS.degrees * Math.PI) / 180) && (b.player.underground !== null || clear(level, eye, { x: r.at.x, y: liesAt(level, r) + 0.08, z: r.at.z }))
}

/** The breach's frame with nothing on it but the world and your hands, and what is said in it. Any other night's frame is as it was. */
export function withoutScreen(act: BreachAct, view: FirstPersonView, events: readonly GameEvent[]): FirstPersonView {
  const hands = ownHandsOf(act, view)
  if (hands === null) return view
  const { keycaps: _keys, foldedMap: _fold, mends: _mends, jobLights: _lights, ...rest } = view
  const taken = act.breach.hands!.taken
  const { level, breach } = act, room = belowRoom(level, breach) ? zoneOfWay(level, breach.player.underground) : undefined
  const lying = looseNow(level, breach).filter((r) => !taken.includes(r.id) && r.zone === room), shines = (r: (typeof lying)[number]): boolean => (r.what === 'rounds' || r.what === 'box') && inHisBeam(act, r)
  const loose = lying.map((r): EntityView => ({
    key: `loose:${r.id}`, asset: 'prop.rounds', at: { x: r.at.x, y: liesAt(level, r), z: r.at.z }, facing: r.facing, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', variant: r.what === 'treats' ? REVOLVER.chambers + 4 : r.what === 'lamp' ? REVOLVER.chambers + (r.on === undefined ? 3 : 5) : r.what === 'roll' ? REVOLVER.chambers + 2 : (r.what === 'box' ? REVOLVER.chambers + 1 : r.rounds) + (shines(r) ? BRASS.lit : 0),
  }))
  // The gleam that runs over it now and then, each in its own time.
  const gleams = lying.filter(shines).map((r): EntityView => {
    const t = (breach.tick / TICK_HZ + r.id * 0.37) % BRASS.every, far = exact.hypot2(r.at.x - breach.player.at.x, r.at.z - breach.player.at.z)
    return { key: `glint:${r.id}`, asset: 'prop.rounds', at: { x: r.at.x, y: liesAt(level, r), z: r.at.z }, facing: exact.atan2(breach.player.at.x - r.at.x, breach.player.at.z - r.at.z), clip: null, clipTime: 0, scale: Math.max(0.001, (t < BRASS.lasts ? exact.sin((Math.PI * t) / BRASS.lasts) : 0) * Math.max(1, far / BRASS.small)), length: null, tint: 'none', variant: BRASS.gleam }
  })
  // R372: where he bled as he went.
  const you = breach.player.at, bled = room !== undefined || breach.player.underground !== null ? [] : breach.trail.filter((p) => p.blood === true && distance(p.at, you) <= BINDING.drops.seenMetres).map((p): EntityView => ({
    key: `bled:${p.seq}`, asset: 'prop.drops', at: { x: p.at.x, y: liesAt(level, { at: p.at }) + 0.012, z: p.at.z }, facing: p.seq * 1.7, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', variant: p.seq % 4,
  }))
  // R423: and where one went off with a round of his in it, a drop at a time.
  const lost = room !== undefined || breach.player.underground !== null ? [] : breach.actors.flatMap((a) => (a.grazed?.drops ?? []).flatMap((p, i) => (distance(p, you) <= BINDING.drops.seenMetres ? [{ ...p, scale: GRAZE.drops.large[i < GRAZE.drops.first ? 0 : 1]! }] : [])).map(({ scale, ...p }): EntityView => {
    const n = Math.abs(Math.round((p.x + p.z) * 10))
    return { key: `lost:${a.id}:${p.x.toFixed(1)}:${p.z.toFixed(1)}`, asset: 'prop.drops', at: { x: p.x, y: liesAt(level, { at: p }) + 0.012, z: p.z }, facing: n * 1.7, clip: null, clipTime: 0, scale, length: null, tint: 'none', variant: n % 4 }
  }))
  return { ...rest, entities: [...view.entities.filter((e) => !overTheWorld(e)).map(shownAsItIs(act.level, act.breach)), ...loose, ...gleams, ...bled, ...lost], sounds: spoken(act, events, view.sounds), hands }
}
