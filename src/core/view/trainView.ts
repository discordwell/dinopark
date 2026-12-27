/**
 * His coasters in the night's frame (R326): the cars where they stand or run now, the brake's lever, what light there is, what is heard of it all, and how far
 * one sees and hears from the head of the climb. What stands still of them is the scene's (src/game/scene/coasterNight.ts).
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CoasterEvent } from '../../contract/ownPark.ts'
import type { EntityView, LampView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { COASTER_LOOKS } from '../data/coaster.ts'
import { LINE_INKS } from '../data/gondola.ts'
import { COASTER_RUNS, COASTER_STANDS as K, ON_HIGH } from '../data/ownNight.ts'
import { OWN_SOUND } from '../data/ownSound.ts'
import { WARNING } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { hash } from '../land/ground.ts'
import { onRails } from '../breach/coasters.ts'
import { barDown, carPose, facingOfCar, inCar } from '../breach/seat.ts'
import { SEAT_NIGHT } from '../data/seat.ts'
import { brakeDown, coastersOf, hearsFar, onHigh, outOf, trainFronts, trainLit } from '../breach/train.ts'
import { clear, yourEye } from '../ground/sight.ts'
import { overTheMist } from './cableView.ts'
import { liftHigh } from './liftView.ts'
import { entity, v3 } from './parkPlan.ts'

/** Cars farther than this are not in the frame, and so much farther from the head of the climb. */
const DRAWN = { from: 75, high: 40 } as const

/** R438: the head sits low on the nose of the front car, so that who sits behind it looks over it at the rails: so much from where it is modelled, metres (src/game/scene/coasterHead.ts). */
const HEAD_ON = { up: -0.75, ahead: 0.95 } as const

/** What a car is drawn with: whether it is the front one, and his three colours (assets/looks/brochure/coaster/night.ts). */
export const carVariant = (front: boolean, look: number, ink: { readonly train: number; readonly rails: number; readonly posts: number }): number => (((front ? 1 : 0) * 2 + look) * 8 + ink.train) * 64 + ink.rails * 8 + ink.posts

/** How far over the mist his eye is (FirstPersonView.over): 1 from a deck or a tower, and more up on the climb. */
export const seesOver = (level: BreachLevel, b: Pick<BreachState, 'player'>): number => overTheMist(level, b) + ON_HIGH.sees * onHigh(level, b.player)

export function coasterEntities(level: BreachLevel, b: BreachState): EntityView[] {
  if (b.coasters === undefined) return []
  const seconds = b.tick / TICK_HZ, far = DRAWN.from + DRAWN.high * onHigh(level, b.player)
  return coastersOf(level).flatMap((c, i): EntityView[] => {
    const n = b.coasters![i]!, { ink, look } = c.of, lit = trainLit(n, b.tick), out = outOf(c, n)
    const inks = { train: LINE_INKS.indexOf(ink.train), rails: LINE_INKS.indexOf(ink.rails), posts: LINE_INKS.indexOf(ink.posts) }
    const cars = trainFronts(c, n, b.tick).flatMap((front, k) => Array.from({ length: c.of.cars }, (_, j) => ({ k, j, p: onRails(c, front - j * K.car.apart) }))).filter(({ p }) => distance(p, b.player.at) < far)
    return [
      ...cars.flatMap(({ k, j, p }): EntityView[] => {
        // R438: with him in the first the others follow it, lit as it is. The bar over a front seat is as far down as `clipTime` says.
        const burns = lit && (k === out || n.his === true), bar = j > 0 ? seconds : k === n.first ? barDown(b, i) : 1
        const at = v3(p.x, p.y, p.z), car = carPose(c, p.m), pose = { facing: facingOfCar(car), tilt: car.climbs, roll: p.lean, clip: burns ? ('on' as const) : ('dead' as const), clipTime: bar }
        const drawn = entity(`own:car:${i}:${k}:${j}`, 'coaster.car', at, { ...pose, variant: carVariant(j === 0, COASTER_LOOKS.indexOf(look), inks) })
        if (j > 0 || c.of.head === undefined) return [drawn]
        const nose = inCar(car, 0, HEAD_ON.up, HEAD_ON.ahead)
        return [drawn, entity(`own:head:${i}:${k}`, 'coaster.head', v3(nose.x, nose.y, nose.z), { ...pose, clip: null, variant: i })]
      }),
      entity(`own:brake:${i}`, 'coaster.brake', v3(c.station.brake.at.x, c.station.deck, c.station.brake.at.z), { facing: c.station.brake.facing, clip: 'hold', clipTime: brakeDown(n, b.tick) }),
    ]
  })
}

const POINT = { from: 24, to: 170, high: 260 } as const

/** The lamp over the brake, which burns all night; and on the train that is out one before it and one behind. */
export function coasterLamps(level: BreachLevel, b: BreachState): LampView[] {
  if (b.coasters === undefined) return []
  const eye = yourEye(level, b.player)
  const far = (p: Vec3): { readonly far?: true } => { const d = distance(p, eye); return d > POINT.from && d < POINT.to && clear(level, eye, p, 'coaster:') ? { far: true } : {} }
  return coastersOf(level).flatMap((c, i): LampView[] => {
    const n = b.coasters![i]!, s = c.station
    const lamps: LampView[] = [{ key: `lamp:own:brake:${i}`, at: v3(s.lamp.x, s.lamp.y, s.lamp.z), lightY: s.lamp.y + 0.5, colour: 0xffd7a0, on: true, light: { power: 6, pool: 'sodium' }, ...far(s.lamp) }]
    if (!trainLit(n, b.tick)) return lamps
    const front = trainFronts(c, n, b.tick)[outOf(c, n)]!
    // Low before the bow: what is over it, his own animal's jaws, is lit from beneath and no more.
    for (const [key, m, up, power, pool] of [['front', front + 1.95, 0.45, 7.5, 'torch'], ['mid', front - 4 * K.car.apart, 0.9, 2.6, 'street'], ['back', front - (c.of.cars - 1) * K.car.apart - 1.5, 0.7, 2.2, 'ember']] as const) {
      const p = onRails(c, m), at = v3(p.x, p.y + up, p.z)
      lamps.push({ key: `lamp:own:train:${i}:${key}`, at: v3(p.x, p.y, p.z), lightY: at.y, colour: key === 'back' ? 0xff5a3c : 0xffd7a0, on: true, light: { power, pool }, ...(key === 'mid' ? {} : far(at)) })
    }
    return lamps
  })
}

/** The night's lamps as he has them from the head of the climb: each that burns is a point of light, as far as the park goes. */
export function lampsFromHigh(level: BreachLevel, b: BreachState, lamps: readonly LampView[]): readonly LampView[] {
  // R402: and from the cabin over the high land.
  if (onHigh(level, b.player) < 0.5 && !liftHigh(level, b)) return lamps
  const eye = yourEye(level, b.player)
  return lamps.map((l) => { const d = distance(l.at, eye); return l.on && l.far !== true && d > POINT.from && d < POINT.high ? { ...l, far: true, lightY: l.lightY ?? l.at.y } : l })
}
/** And its sounds: what is farther off than a few steps comes up to him louder. */
export function heardFromHigh<T extends { readonly at?: Vec3 | null; readonly volume: number }>(level: BreachLevel, b: BreachState, cues: readonly T[]): T[] {
  const far = hearsFar(level, b.player)
  return far === 1 ? [...cues] : cues.map((c) => (c.at != null && distance(c.at, b.player.at) > 9 ? { ...c, volume: c.volume * far } : c))
}

const share = (x: number): number => Math.min(1, Math.max(0, x))

/** What goes on sounding: the chain, the wheels, the wind of it; the compressor under the platform; timber that gives; and up on the climb the wind. */
export function coasterMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  if (b.coasters === undefined || b.player.underground !== null) return []
  const out: OpeningMoment[] = [], S = OWN_SOUND.train, you = b.player.at, eye = yourEye(level, b.player)
  const beat = (every: number, key: string, sound: SoundCue['sound'], at: Vec3, volume: number, loose?: number): void => {
    const k = Math.floor(seconds / every), luck = loose === undefined ? 0 : hash(k, loose)
    if (luck > 0.7) return
    const t = seconds - k * every - luck * every
    if (t >= 0 && t < Math.min(WARNING.momentWindow, every) && volume > 0.02) out.push({ key: `own:${key}:${k}`, cue: { sound, at, volume } })
  }
  coastersOf(level).forEach((c, i) => {
    const n = b.coasters![i]!, s = c.station
    if (n.phase === 'rings') {
      // R438: the bell, once and again, till the brake lets go.
      const t = ((b.tick as number) - (n.since as number)) / TICK_HZ, k = Math.floor(t / SEAT_NIGHT.ringEvery)
      if (t - k * SEAT_NIGHT.ringEvery < WARNING.momentWindow && t < SEAT_NIGHT.rings - 0.6) out.push({ key: `own:bell:${i}:${n.since}:${k}`, cue: { sound: 'train.bell', at: v3(s.lamp.x, s.lamp.y + 0.4, s.lamp.z), volume: 1 } })
    } else if (n.phase === 'runs') {
      // Of one he sits in he hears the front car; of one that goes without him the middle of it.
      const front = trainFronts(c, n, b.tick)[outOf(c, n)]!, p = onRails(c, front - (n.his === true ? 0 : 3) * K.car.apart), at = v3(p.x, p.y, p.z)
      const climbs = c.of.chains.some(([from, to]) => { const m = front % c.long; return m > from + 2 && m < to + 8 }), top = 13
      if (climbs) beat(S.chain.every, `chain:${i}`, 'train.chain', at, 1)
      beat(S.rolls.every, `rolls:${i}`, 'train.rolls', at, climbs ? 0.45 : 0.35 + 0.65 * share(p.v / top))
      if (!climbs) beat(S.rush.every, `rush:${i}`, 'train.rush', at, share((p.v - 4) / (top - 4)))
    } else if (n.phase === 'fills' && distance(s.at, you) < S.fills.metres) {
      const { at } = s, into = ((b.tick as number) - (n.since as number)) / TICK_HZ
      if (into > 2) beat(S.fills.every, `fills:${i}`, 'train.fills', v3(at.x - s.out.x * 5.4 + s.front.x * 5, s.y + 1, at.z - s.out.z * 5.4 + s.front.z * 5), 1 - 0.35 * share(into / COASTER_RUNS.fillSeconds))
    }
    // What holds it up gives in the wind: the nearest of it, now and then.
    const near = c.bents.map((q) => ({ q, d: distance(q.feet[0]!, you) })).sort((x, y) => x.d - y.d)[0]
    if (near !== undefined && near.d < S.creaks.metres) beat(S.creaks.every, `creaks:${i}`, 'train.creaks', v3(near.q.feet[0]!.x, near.q.ground + 5, near.q.feet[0]!.z), S.creaks.near, 31 + i)
  })
  const high = onHigh(level, b.player)
  if (high > 0.12) beat(S.wind.every, 'wind', 'train.wind', v3(eye.x + 2, eye.y + 1, eye.z), 0.35 + 0.65 * high)
  return out
}

const HEARD: Readonly<Record<CoasterEvent['what'], readonly (readonly [SoundCue['sound'], number, number])[]>> = {
  // The bell goes on in coasterMoments.
  rings: [], off: [['train.off', 1, 0]], falls: [['train.falls', 1, 0]], brakes: [['train.brakes', 1, 0]], stands: [['train.off', 0.5, 0]], ready: [['train.ready', 0.8, 0]],
  // R438, with him in its front seat.
  sits: [['train.sits', 1, 0]], bar: [['train.bar', 1, 0]], opens: [['train.ready', 1, 0]], sky: [['lift.thunder', 1, 0]], springs: [['train.snaps', 1, 0.45]],
}
/** What one of its doings sounds like, from where it is. */
export const coasterCues = (e: CoasterEvent): SoundCue[] => HEARD[e.what].map(([sound, volume, after]) => ({ sound, at: { x: e.at.x, y: e.at.y, z: e.at.z }, volume, ...(after > 0 ? { after } : {}) }))
