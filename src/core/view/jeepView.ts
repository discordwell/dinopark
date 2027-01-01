/**
 * The road's jeeps in the night's frame (R340): the one that runs where it stands or goes, its lamps on the road before it, what it wants lying near
 * by, how his eye goes with it, and what is heard of it. The smashed ones are the land's (core/journey/roadJeeps.ts).
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { JeepEvent } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, FirstPersonView, LampView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { CARS, JEEP } from '../data/journey.ts'
import { SHUT_CAR } from '../data/shutCar.ts'
import { WARNING } from '../data/look.ts'
import { REVOLVER } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, scale, type Vec2 } from '../geom/vec2.ts'
import { yourEye } from '../ground/sight.ts'
import { groundAt, topAt } from '../ground/world.ts'
import { aloneAt, hasWiper, wiperAt } from '../journey/carScenes.ts'
import { lampsOf, onJeep, seatedShare, shellsOn, signals, wantOf } from '../journey/jeep.ts'
import { entity, v3 } from './parkPlan.ts'
import { inTheCar, isApart, leans, SHUT_CAR_HEARD, shutCarEntities, tipsOf } from './shutCarView.ts'
import { pointAlong } from '../journey/roadLine.ts'

const facingOf = (yaw: number): number => exact.atan2(-exact.sin(yaw), -exact.cos(yaw))
/** Farther than this none of it is in the frame but its lamps. */
const DRAWN = 90

export function jeepEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const { road } = level
  if (road === undefined || b.jeeps === undefined) return []
  return [...takesUp(level, b), ...b.jeeps.flatMap((n, id): EntityView[] => {
    if (distance(n.at, b.player.at) > DRAWN) return []
    const wants = road.jeeps[id]!.wants, taken = wantOf(road, n, id) === null || b.part !== undefined
    const y = topAt(level, n.at), sits = b.player.jeep?.id === id ? seatedShare(b, b.player.jeep) : 0, within = sits > 0.5
    const waits = !n.runs && n.dead === undefined && b.player.jeep === undefined, left = n.dead !== undefined && b.player.jeep === undefined
    const struck = n.struck >= JEEP.smash.blows - 2 ? 2 : n.struck >= 2 ? 1 : 0
    // The road's turn, and what his hands add to it, on the wheel.
    const turn = wheelTurn(level, n), tips = tipsOf(b, n), apart = isApart(road, n, id, within)
    return [
      leans(entity(`jeep:${id}`, 'jeep.road', v3(n.at.x, y, n.at.z), { facing: facingOf(n.yaw), variant: (apart ? 64 : 0) + (waits || left || (sits > 0 && !within) ? 1 : 0) + (within ? 2 : 0) + 4 * lampsOf(n) + 16 * struck }), tips),
      leans(entity(`jeep:wheel:${id}`, 'jeep.wheel', inTheCar(level, n, tips, { ahead: WHEEL_AT.z, right: -WHEEL_AT.x, high: WHEEL_AT.y }), { facing: facingOf(n.yaw), tilt: -WHEEL_AT.lean, clip: 'turn', clipTime: Math.PI + turn }), tips),
      ...shutCarEntities(level, b, n, id, within),
      ...(within && blinks(b, signals(road, n)) !== 0 ? [((hand: 1 | -1) => { const p = onJeep(n, { ahead: SIGNAL_AT.z, right: -SIGNAL_AT.x + hand * SIGNAL_AT.aside }); return entity(`jeep:signal:${id}`, 'jeep.part', v3(p.x, y + SIGNAL_AT.y, p.z), { facing: facingOf(n.yaw), variant: hand < 0 ? 2 : 3 }) })(blinks(b, signals(road, n)) as 1 | -1)] : []),
      // R418: the wiper of the fourth; and who runs alone beside the second.
      ...(n.caught === undefined || !hasWiper(road) || n.struck > 0 ? [] : [((p) => entity(`jeep:wiper:${id}`, 'jeep.part', v3(p.x, y + WIPER_AT.y, p.z), { facing: facingOf(n.yaw), variant: 4, tilt: WIPER_AT.lean, roll: WIPER_AT.parks - CARS.wiper.swings * wiperAt((b.tick - n.caught!) / TICK_HZ) }))(onJeep(n, { ahead: WIPER_AT.z, right: -WIPER_AT.x }))]),
      ...((at) => (at === null ? [] : [((p) => entity(`jeep:alone:${id}`, runsAlone(road) === 'dilophosaurus' ? 'animal.dilophosaurus' : 'animal.velociraptor', v3(p.x, topAt(level, p), p.z), { facing: facingOf(n.yaw) + Math.sign(at.aside) * CARS.alone.turns * at.looks, clip: 'run', clipTime: b.tick / TICK_HZ }))(onJeep(n, { ahead: at.ahead, right: at.aside }))]))(aloneAt(n, b.tick)),
      // R375: the dressing on the seat beside his, until his hand has it.
      ...(n.took === true ? [] : [((p) => entity(`jeep:roll:${id}`, 'prop.rounds', v3(p.x, y + JEEP.roll.high, p.z), { facing: facingOf(n.yaw) + 0.5, variant: REVOLVER.chambers + 2 }))(onJeep(n, JEEP.roll))]),
      ...(!shellsOn(b, n) ? [] : [((p) => entity(`jeep:shells:${id}`, 'prop.rounds', v3(p.x, y + JEEP.shells.high, p.z), { facing: facingOf(n.yaw) + 1.1, variant: JEEP.shells.rounds }))(onJeep(n, JEEP.shells))]),
      // Whoever had the key goes on lying there without it.
      ...(wants !== undefined && (!taken || wants.what === 'key') ? [entity(`jeep:part:${id}`, wants.what === 'key' ? 'person.keeper' : 'jeep.part', v3(wants.at.x, wants.under === undefined ? topAt(level, wants.at) : groundAt(level, wants.at) + wants.under.high, wants.at.z), wants.what === 'key' ? { clip: 'death', clipTime: 60, facing: id + 1.3 } : { variant: wants.what === 'wheel' ? 1 : 0, facing: wants.under?.facing ?? along(wants.at) })] : []),
    ]
  })]
}

/** 454: a battery or a wheel comes up off the ground before his eyes as he takes it, is turned to be looked at, and goes under his arm. Seconds, and metres before the eye and under it. */
const TAKES_UP = { comes: 0.4, goes: 1.15, gone: 1.6, ahead: 0.78, under: 0.34 } as const
function takesUp(level: BreachLevel, b: BreachState): EntityView[] {
  const t = b.partAt === undefined ? Infinity : (b.tick - b.partAt) / TICK_HZ
  if (t >= TAKES_UP.gone || b.part === undefined || b.part === 'key') return []
  const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }, T = TAKES_UP
  const { yaw } = b.player, eye = yourEye(level, b.player), k = smooth(t / T.comes), away = smooth((t - T.goes) / (T.gone - T.goes)), ahead = T.ahead + 0.5 * (1 - k)
  const y = eye.y - T.under - 0.9 * (1 - k) - 0.75 * away
  return [entity('jeep:took', 'jeep.part', v3(eye.x - exact.sin(yaw) * ahead, y, eye.z - exact.cos(yaw) * ahead), { facing: facingOf(yaw) + 0.5 + 0.7 * k, tilt: 0.35 * k, variant: b.part === 'wheel' ? 1 : 0, scale: b.part === 'wheel' ? 0.6 : 1 })]
}

/** A turn of its own for a thing that lies somewhere. */
const along = (p: Vec2): number => (p.x * 1.7 + p.z * 2.3) % (2 * Math.PI)

/** Where the wiper before his wheel turns, how the glass leans back there, and how far over the blade lies parked (src/assets/looks/brochure/journey/jeep.ts `canopy`). */
const WIPER_AT = { x: 0.34, y: 1.34, z: 0.672, lean: 0.315, parks: 1.42 } as const
/** Where the wheel's hub sits and how it leans (src/assets/looks/brochure/journey/seam.ts WHEEL). */
const WHEEL_AT = { x: 0.44, y: 1.2, z: 0.36, lean: 0.52, rim: 0.2 } as const
/** The two arrows on its dashboard, above the dials to either side of the wheel. */
const SIGNAL_AT = { x: 0.44, y: 1.325, z: 0.45, aside: 0.17, everyTicks: 24, onTicks: 14 } as const
/** The arrow that is lit this tick, of the one that blinks: 0 none. */
const blinks = (b: Pick<BreachState, 'tick'>, hand: -1 | 0 | 1 | null): -1 | 0 | 1 => (hand === null || (b.tick as number) % SIGNAL_AT.everyTicks >= SIGNAL_AT.onTicks ? 0 : hand)
/** Its key, to the right of the wheel under the dials. */
const KEY_AT = { ahead: 0.42, right: -0.12, high: 1.1 } as const
/** How far the wheel is turned, to the right: where he leans on it, and with the bend of the road just ahead. */
function wheelTurn(level: BreachLevel, n: NonNullable<BreachState['jeeps']>[number]): number {
  const leans = (n.lean ?? 0) * 1.35
  if (n.road === undefined) return leans
  // Coming round it is over as far as it goes, till its nose is there.
  if (n.road.goes !== undefined) return n.road.goes.hand * 1.35
  const line = level.road!.lines[n.road!.arm]!, back = n.road.back === true ? -1 : 1, on = scale(pointAlong(line, Math.max(0, n.road!.along + 6 * back)).along, back), now = scale(pointAlong(line, n.road!.along).along, back)
  const bend = exact.atan2(now.x * on.z - now.z * on.x, now.x * on.x + now.z * on.z)
  return Math.max(-1.1, Math.min(1.1, bend * 2.6)) + leans
}

/** Where his hands are on its wheel, at ten and at two, going round a little with it; the right one at the key until it runs. Null: he sits in none, or it stands dead. */
export function jeepHands({ level, breach: b }: BreachAct): { readonly left: Vec3; readonly right: Vec3; readonly share: number; readonly key: boolean; readonly half: number; readonly ways: { readonly left: Vec3; readonly right: Vec3 } } | null {
  const sits = b.player.jeep
  if (sits === undefined || level.road === undefined) return null
  const n = b.jeeps![sits.id]!
  // His hands lie on its wheel while nothing is asked of them, but not once he knows that it does not go.
  if (n.dead !== undefined || n.flat !== undefined) return null
  const y = topAt(level, n.at), turn = wheelTurn(level, n), lean = WHEEL_AT.lean
  // Round the rim from its top, to the right as he sits; its top leans away from him.
  const on = (a: number): Vec3 => {
    const [r, u] = [WHEEL_AT.rim * exact.sin(a), WHEEL_AT.rim * exact.cos(a)], p = onJeep(n, { ahead: WHEEL_AT.z + u * exact.sin(lean), right: -WHEEL_AT.x + r })
    return v3(p.x, y + WHEEL_AT.y + u * exact.cos(lean), p.z)
  }
  /** The way it runs there. */
  const way = (a: number): Vec3 => { const p = on(a - 0.01), q = on(a + 0.01); return v3((q.x - p.x) * 50, (q.y - p.y) * 50, (q.z - p.z) * 50) }
  const key = !n.runs && (n.over === true || n.asks === true), at = onJeep(n, KEY_AT)
  // 568: to the gun at his side, and back.
  const wheel = on(1 + turn * 0.6), felt = sits.feels === undefined ? 0 : exact.sin(Math.PI * Math.min(1, (b.tick - sits.feels) / TICK_HZ / JEEP.feels)), gun = onJeep(n, { ahead: WHEEL_AT.z - 0.42, right: -WHEEL_AT.x + 0.3 })
  const right = { x: wheel.x + (gun.x - wheel.x) * felt, y: wheel.y - 0.34 * felt, z: wheel.z + (gun.z - wheel.z) * felt }
  return { left: on(-1 + turn * 0.6), right: key ? v3(at.x, y + KEY_AT.high, at.z) : right, share: seatedShare(b, sits), key, half: 0.017, ways: { left: way(-1 + turn * 0.6), right: way(1 + turn * 0.6) } }
}

/** The jeep he is driven in, once he sits and it rolls. */
export function ridesIn(b: BreachState): FirstPersonView['rides'] {
  const s = b.player.jeep, pace = s === undefined ? 0 : (b.jeeps![s.id]!.road?.pace ?? 0)
  return s === undefined || s.leaves !== undefined || pace === 0 ? undefined : { entities: [`jeep:${s.id}`, `jeep:wheel:${s.id}`, `jeep:signal:${s.id}`, `jeep:roll:${s.id}`, `jeep:shells:${s.id}`, `jeep:wiper:${s.id}`, `jeep:alone:${s.id}`], lamps: `lamp:jeep:${s.id}:` }
}

/** Its lamps: two pools on the road before it, near and far; the one that was left on, and the light inside its open door. */
export function jeepLamps(level: BreachLevel, b: BreachState): LampView[] {
  return (b.jeeps ?? []).flatMap((n, id): LampView[] => {
    // Its battery giving out, the light goes with it.
    // R418: that of one that stands for good goes slowly, both its lamps together.
    const stood = n.dead !== undefined, dies = n.flat === undefined ? 1 : Math.max(0, 1 - ((b.tick as number) - (n.flat as number)) / TICK_HZ / (stood ? CARS.dims.over : JEEP.key.dark)), left = n.flat !== undefined && dies > 0 ? (stood ? 2 : 1) : lampsOf(n)
    if (left === 0) return []
    const at = (ahead: number, right: number): Vec3 => { const p = onJeep(n, { ahead, right }); return v3(p.x, topAt(level, p), p.z) }
    const beam = (key: string, ahead: number, right: number, power: number, high: number): LampView => { const p = at(ahead, right); return { key: `lamp:jeep:${id}:${key}`, at: p, lightY: p.y + high, colour: 0xffe2b0, on: true, light: { power, pool: 'hall' }, ...(key === 'head' ? { far: true as const } : {}) } }
    // Left on for hours, it is low and comes and goes.
    const tired = level.road !== undefined && wantOf(level.road, n, id) === 'battery' ? 0.5 : 1
    const low = !n.runs && n.dead === undefined ? dies * tired * (0.45 + 0.12 * exact.sin((b.tick as number) * 0.21) * exact.sin((b.tick as number) * 0.037)) : dies
    return [
      // Far enough before it that its own open door is not white with it.
      beam('head', 3.5, left === 2 ? 0 : -0.7, 2.6 * low, 0.8),
      beam('near', 7, left === 2 ? 0 : -0.8, 8 * low * (left / 2), 1.5),
      beam('far', 15, left === 2 ? 0 : -1.4, 7 * low * (left / 2), 2.4),
      ...(b.player.jeep === undefined && n.dead === undefined ? [beam('door', -0.3, -0.2, 1, 1.9)] : []),
    ]
  })
}

/** Where his eye is in it: up into the seat, low behind the wheel when he crouches, and with the road's bumps. */
export function jeepEye(level: BreachLevel, b: BreachState, eye: Vec3): Vec3 {
  const s = b.player.jeep
  if (s === undefined || b.jeeps === undefined) return eye
  const n = b.jeeps[s.id]!, k = seatedShare(b, s), low = b.player.stoop ?? 0
  const seat = topAt(level, n.at) + JEEP.seat.eye + (JEEP.seat.low - JEEP.seat.eye) * low
  const pace = Math.abs(n.road?.pace ?? 0), m = n.road?.along ?? 0
  const bump = Math.min(1, pace / 6) * (0.03 * exact.sin(m * 1.9) + 0.02 * exact.sin(m * 4.3 + 1)) + (n.runs ? 0.004 * exact.sin((b.tick as number) * 1.9) : 0)
  // Its springs, and he with them.
  const tips = tipsOf(b, n), leant = tips.tilt === 0 && tips.roll === 0 ? { x: 0, z: 0, y: 0 } : ((p) => { const at = inTheCar(level, n, tips, p), was = onJeep(n, p); return { x: at.x - was.x, z: at.z - was.z, y: at.y - topAt(level, n.at) - p.high } })({ ahead: JEEP.seat.ahead, right: JEEP.seat.right, high: JEEP.seat.eye })
  return { x: eye.x + leant.x * k, z: eye.z + leant.z * k, y: eye.y + (seat - eye.y) * k + bump * k + leant.y * k }
}

const at3 = (level: BreachLevel, p: Vec2, high: number): Vec3 => v3(p.x, topAt(level, p) + high, p.z)

/** Who runs by itself beside the night's second jeep: by its looks and by its feet. */
const runsAlone = (road: NonNullable<BreachLevel['road']>): 'dilophosaurus' | 'velociraptor' => (road.spec.hunters[0] === 'dilophosaurus' ? 'dilophosaurus' : 'velociraptor')

/** What goes on sounding of them: the open door's bell and the lamp's hum of the one that waits, and the motor of the one that runs. */
export function jeepMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  if (b.player.underground !== null) return []
  const out: OpeningMoment[] = []
  const beat = (every: number, key: string, sound: SoundCue['sound'], at: Vec3, volume: number, by?: SoundCue['by']): void => {
    const k = Math.floor(seconds / every), t = seconds - k * every
    if (t < Math.min(WARNING.momentWindow, every)) out.push({ key: `jeep:${key}:${k}`, cue: { sound, at, volume, ...(by === undefined ? {} : { by }) } })
  }
  ;(b.jeeps ?? []).forEach((n, id) => {
    const d = distance(n.at, b.player.at), mine = b.player.jeep?.id === id
    // R430: the open door of one that does not go, on its hinge, while something comes.
    if (mine && n.comes === true && (n.door?.shut ?? 0) === 0) beat(SHUT_CAR.sways.every, `sways:${id}`, 'jeep.sways', at3(level, onJeep(n, SHUT_CAR.door.hand), 1), 0.8)
    if (n.runs && d < 90) {
      const pace = Math.abs(n.road?.pace ?? 0)
      beat(pace > 6 ? 0.9 : pace > 1 ? 1.1 : 1.4, `motor:${id}`, pace > 6 ? 'jeep.drives' : pace > 1 ? 'jeep.rolls' : 'jeep.idles', at3(level, n.at, 1), mine ? 0.8 : 1)
      if (mine && level.road !== undefined && (signals(level.road, n) ?? 0) !== 0) beat(SIGNAL_AT.everyTicks / TICK_HZ / 2, `signal:${id}`, 'jeep.ticks', at3(level, n.at, 1.2), 1)
      // R418: one alone runs beside it, or its wiper goes: each stroke of that once.
      const at = aloneAt(n, b.tick)
      if (at !== null) { const p = onJeep(n, { ahead: at.ahead, right: at.aside }); beat(CARS.alone.feet, `alone:${id}`, 'animal.step', at3(level, p, 0.1), 0.55, runsAlone(level.road!)) }
      const t = n.caught === undefined || level.road === undefined || !hasWiper(level.road) ? Infinity : (b.tick - n.caught) / TICK_HZ - CARS.wiper.after, k = Math.floor(t / CARS.wiper.stroke)
      if (t >= 0 && k < 3 && t - k * CARS.wiper.stroke < 0.4) out.push({ key: `jeep:wiper:${id}:${k}`, cue: { sound: 'jeep.wipes', at: at3(level, onJeep(n, { ahead: 0.6, right: -0.3 }), 1.4), volume: k === 2 ? 0.7 : 1 } })
    } else if (n.feeds !== undefined && n.dead !== undefined && d < 90) beat(1.4, `motor:${id}`, 'jeep.idles', at3(level, n.at, 1), mine ? 0.8 : 1)
    else if (n.dead !== undefined && d < 40 && ((b.tick as number) - (n.dead as number)) / TICK_HZ < 30) beat(1.7, `ticks:${id}`, 'jeep.cools', at3(level, n.at, 0.8), 0.7)
    else if (!n.runs && n.dead === undefined && n.flat === undefined && b.player.jeep === undefined && d < 55) {
      const tired = level.road !== undefined && wantOf(level.road, n, id) === 'battery'
      beat(tired ? 4.6 : 2.6, `bell:${id}`, 'jeep.bell', at3(level, n.at, 1.2), tired ? 0.6 : 0.9)
    }
  })
  return out
}

const HEARD: Readonly<Record<JeepEvent['what'], readonly [SoundCue['sound'], number] | null>> = {
  ...SHUT_CAR_HEARD,
  in: ['jeep.door', 1], out: ['jeep.door', 1], part: ['rack.take', 0.8], fits: ['jeep.fits', 1], turns: ['jeep.starter', 1], dead: ['jeep.dead', 0.8], coughs: ['jeep.coughs', 1], catches: ['jeep.catches', 1],
  brakes: ['jeep.brakes', 1], held: null, stops: ['jeep.stops', 1], struck: ['jeep.struck', 1], dark: ['jeep.glass', 1], bites: ['jeep.bites', 1], verge: ['jeep.verge', 1], horn: ['jeep.horn', 1],
}
/** What one of its doings sounds like, from where it is. */
export function jeepCues(e: JeepEvent): SoundCue[] {
  const h = HEARD[e.what]
  return h === null ? [] : [{ sound: h[0], at: { x: e.at.x, y: 1, z: e.at.z }, volume: h[1] }]
}
