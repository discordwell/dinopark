/**
 * His gondolas in the night's frame (R294): the cabins where they hang now, the levers' boxes, what light there is, what is heard of it all,
 * and how the eye of whoever is in a cabin goes with it. What stands still of them is the scene's (src/game/scene/cableway.ts).
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CableEvent, CableNight } from '../../contract/ownPark.ts'
import type { EntityView, LampView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { CABIN_KINDS, LINE_INKS } from '../data/gondola.ts'
import { CABIN, CABLE, CABLE_HEARD } from '../data/ownNight.ts'
import { OWN_SOUND } from '../data/ownSound.ts'
import { JOB, PLAYER } from '../data/breach.ts'
import { WARNING } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, forward } from '../geom/vec2.ts'
import { hash } from '../land/ground.ts'
import { intoCabin, outOfCabin } from '../breach/cabin.ts'
import { cabinNow } from '../breach/cableways.ts'
import { overTheGround } from '../breach/aloft.ts'
import { clear, yourEye } from '../ground/sight.ts'
import { cabinLit, doorOpenOf, linesOf, motorRuns } from '../breach/ride.ts'
import { LIFT_CABIN, liftClip, liftClock, liftLamp, shaftLamp } from './liftView.ts'
import { entity, v3 } from './parkPlan.ts'

/** Cabins farther than this are not in the frame. */
const DRAWN = 75

/** What `share` of the way from the mist to over it the eye of whoever stands this high is: it lies on the ground, and from a deck one sees over some of it (FirstPersonView.over). */
export const overTheMist = (level: BreachLevel, b: Pick<BreachState, 'player'>): number => Math.min(1, Math.max(0, (overTheGround(level, b.player) - 2.4) / 4.6))

const swing = (n: CableNight, k: number): number => (n.phase === 'stuck' && k === n.cabin ? 0 : k * 2.1)

export function cableEntities(level: BreachLevel, b: BreachState): EntityView[] {
  if (b.cables === undefined) return []
  const seconds = b.tick / TICK_HZ
  return linesOf(level).flatMap((c, i): EntityView[] => {
    const n = b.cables![i]!, since = ((b.tick as number) - (n.since as number)) / TICK_HZ, { ink } = c.line
    const variant = CABIN_KINDS.indexOf(c.line.cabin) * 64 + LINE_INKS.indexOf(ink.cabins) * 8 + LINE_INKS.indexOf(ink.lamps)
    // R402: the one that goes to the high land's hall.
    const own = n.chair === undefined ? undefined : liftClip(n)
    return [
      ...Array.from({ length: c.line.cabins }, (_, k) => ({ k, at: cabinNow(c, n, k) })).filter(({ at }) => distance(at, b.player.at) < DRAWN).map(({ k, at }) => {
        if (own !== undefined && k === n.cabin) return entity(`own:cabin:${i}:${k}`, 'line.cabin', v3(at.x, at.y, at.z), { facing: at.facing, clip: own.clip, clipTime: liftClock(n, b.tick), variant: variant + LIFT_CABIN })
        const clip = k !== n.cabin ? 'dead' : n.phase === 'stuck' ? 'hold' : doorOpenOf(n, k) ? 'open' : cabinLit(n, k) ? 'on' : 'dead'
        return entity(`own:cabin:${i}:${k}`, 'line.cabin', v3(at.x, at.y, at.z), { facing: at.facing, clip, clipTime: clip === 'open' || clip === 'hold' ? since : seconds + swing(n, k), variant })
      }),
      // 632 (playtest day-6, "the machine with four dark screens, a loudspeaker and two arrows on the platform": it could not tell what that was): the high land's goes by its own weight, and nothing on its decks starts it.
      ...(n.chair !== undefined ? [] : c.stations).map((s, j) => {
        const pull = n.phase === 'horn' && n.station === j ? 1 : n.pull?.station === j ? n.pull.seconds / JOB.pullSeconds : 0
        return entity(`own:lever:${i}:${j}`, 'relay.box', v3(s.lever.at.x, s.deck, s.lever.at.z), { facing: s.lever.facing, variant: 10, clip: pull > 0 ? 'hold' : motorRuns(n) ? 'on' : 'dead', clipTime: pull })
      }),
    ]
  })
}

const POINT = { from: 24, to: 130 } as const

/** The lamp on each deck, which burns all night, and the one in the cabin that runs. */
export function cableLamps(level: BreachLevel, b: BreachState): LampView[] {
  if (b.cables === undefined) return []
  const eye = yourEye(level, b.player)
  /** Seen from afar as a point, where the land leaves it in view. */
  const far = (p: Vec3): { readonly far?: true } => { const d = distance(p, eye); return d > POINT.from && d < POINT.to && clear(level, eye, p, 'line:') ? { far: true } : {} }
  return linesOf(level).flatMap((c, i): LampView[] => {
    const n = b.cables![i]!, at = cabinNow(c, n, n.cabin), lit = cabinLit(n, n.cabin)
    return [
      ...c.stations.map((s, j) => ({ key: `lamp:own:deck:${i}:${j}`, at: v3(s.lamp.x, s.lamp.y, s.lamp.z), lightY: s.lamp.y + 0.5, colour: 0xffd7a0, on: true, light: { power: 6, pool: 'sodium' as const }, ...far(s.lamp) })),
      ...(n.chair !== undefined ? [...liftLamp(level, b), shaftLamp(level, b)!].map((l) => ({ ...l, ...far({ x: l.at.x, y: l.lightY!, z: l.at.z }) })) : lit ? [{ key: `lamp:own:cabin:${i}`, at: v3(at.x, at.y, at.z), lightY: at.y + CABIN.roof - 0.25, colour: 0xffd7a0, on: true, light: { power: 5, pool: 'torch' as const }, ...far({ x: at.x, y: at.y + CABIN.roof - 0.25, z: at.z }) }] : []),
    ]
  })
}

/** Standing at a cabin's side and looking down, he leans out over it: from how near the side, over how much of a downward look, and how far beyond the side his eye comes, metres and radians. */
const LEANS = { near: 0.35, from: 0.18, over: 0.4, beyond: 0.14, most: 0.75 } as const
const share = (x: number): number => Math.min(1, Math.max(0, x))

/** How the eye goes with a cabin: a hand's breadth, slow; and out over its side with one who stands there and looks down. */
export function carriedEye(b: BreachState, eye: Vec3): Vec3 {
  const { up, pitch, yaw } = b.player
  if (up?.on !== 'cabin' || b.cables === undefined) return eye
  const n = b.cables[up.line]!, t = ((b.tick as number) - (n.phase === 'stuck' ? (n.since as number) : 0)) / TICK_HZ
  // 629: as he has just stepped in it goes a little under him, and is still again.
  const in_ = n.chair?.does === 'stands' ? (n.chair.aboard ?? 0) : null
  const [much, hz] = in_ !== null ? [0.05 * Math.max(0.24, 1 - in_ / 3) * Math.min(1, in_ * 3), 1.9] : n.phase === 'stuck' ? [0.13 * (0.35 + 0.65 * Math.max(0, 1 - t / 20)), 1.12] : n.phase === 'carries' ? [0.045, 1.7] : [0.012, 1.5]
  const by = much * exact.sin(t * hz), [s, c] = [exact.sin(up.facing), exact.cos(up.facing)]
  const pose = { ...up.at, facing: up.facing }, at = intoCabin(pose, eye), way = intoCabin({ x: 0, z: 0, y: 0, facing: up.facing }, forward(yaw))
  // 628: not while its door stands open at a deck: there is no depth under it to look into, and with his eye over its side he saw himself come through that.
  const down = doorOpenOf(n, up.cabin) ? 0 : share((-pitch - LEANS.from) / LEANS.over) * (1 - share(b.player.stoop ?? 0))
  const lean = (k: 'x' | 'z'): number => {
    const room = CABIN.half[k] + LEANS.beyond - Math.abs(at[k]), side = at[k] * way[k] > 0 ? share((Math.abs(at[k]) - (CABIN.half[k] - CABIN.wall - PLAYER.radius - LEANS.near)) / LEANS.near) : 0
    return way[k] * down * side * Math.min(LEANS.most, Math.max(0, room))
  }
  const to = outOfCabin(pose, { x: at.x + lean('x'), z: at.z + lean('z') })
  return { x: to.x + c * by, y: eye.y + 0.25 * Math.abs(by) * exact.sin(t * hz * 2), z: to.z - s * by }
}

/** What goes on sounding: the motor and the cabin that runs, the creak of the rest where one hangs near, and water that still falls. */
export function ownMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  if (level.own === undefined || b.player.underground !== null) return []
  const out: OpeningMoment[] = [], S = OWN_SOUND
  /** `loose` (whose it is): not on the beat, and not every time. */
  const beat = (every: number, key: string, sound: SoundCue['sound'], at: Vec3, volume: number, loose?: number): void => {
    const k = Math.floor(seconds / every), luck = loose === undefined ? 0 : hash(k, loose)
    if (luck > 0.75) return
    const t = seconds - k * every - luck * every
    if (t >= 0 && t < Math.min(WARNING.momentWindow, every)) out.push({ key: `own:${key}:${k}`, cue: { sound, at, volume } })
  }
  const you = b.player.at
  linesOf(level).forEach((c, i) => {
    const n = b.cables?.[i]
    if (n === undefined) return
    for (let k = 0; k < c.line.cabins; k++) {
      const at = cabinNow(c, n, k), d = distance(at, you), mine = b.player.up?.on === 'cabin' && b.player.up.line === i && b.player.up.cabin === k
      if (motorRuns(n) && k === n.cabin && d < CABLE_HEARD.hum + 15) beat(S.hum.every, `hum:${i}`, n.phase === 'waits' ? 'cable.idles' : 'cable.hum', v3(at.x, at.y, at.z), mine ? S.hum.aboard : S.hum.near)
      else if (d < S.creak.metres) beat(S.creak.every + (k % 3) * 1.7, `creak:${i}:${k}`, 'cable.creak', v3(at.x, at.y, at.z), mine ? S.creak.aboard : S.creak.near, i * 16 + k)
    }
    // The motor itself, under the deck it was started from.
    if (motorRuns(n)) for (const s of c.stations) if (distance(s.at, you) < 40) beat(S.hum.every, `motor:${i}:${s.post}`, 'cable.motor', v3(s.at.x, s.y + 1, s.at.z), S.hum.motor)
  })
  // Rain on the roof close over his head, in a cabin and on a deck.
  if (b.player.up?.on === 'cabin' || linesOf(level).some((c) => c.stations.some((s) => distance(s.at, you) < CABLE.deck.half && (b.player.feet ?? 0) > s.deck - 1))) beat(S.rain.every, 'rain', 'cable.rain', v3(you.x, (b.player.feet ?? 0) + 2.4, you.z), S.rain.volume)
  const w = [...level.own.water].sort((p, q) => distance(p, you) - distance(q, you))[0]
  if (w !== undefined && distance(w, you) < S.water.metres) beat(S.water.every, 'water', 'fountain.falls', v3(w.x, w.y, w.z), S.water.volume)
  return out
}

const HEARD: Readonly<Record<CableEvent['what'], readonly [SoundCue['sound'], number]>> = {
  horn: ['cable.horn', 1], starts: ['cable.starts', 1], stops: ['cable.stops', 0.9], stands: ['cable.clunk', 0.8], goes: ['cable.clunk', 0.7], mast: ['cable.mast', 1], dies: ['cable.dies', 1], wakes: ['cable.starts', 1], rung: ['cable.rung', 0.6],
  // R402, the high land's. 629: his weight in it, and the strap off its crank.
  aboard: ['cable.creak', 1], strap: ['cable.rung', 0.5],
  lets: ['lift.lets', 1], bites: ['lift.bites', 1], hangs: ['lift.hangs', 1], tooth: ['lift.tooth', 1], lamp: ['cable.rung', 0.35], lowers: ['lift.bites', 0.9], lands: ['lift.lands', 1],
  looks: ['animal.breath', 1], warns: ['animal.growl', 1], draws: ['animal.rise', 1], knock: ['lift.knock', 1], leaves: ['animal.breath', 0.7], sky: ['lift.thunder', 1], gate: ['gate.clack', 1],
}
/** What one of its doings sounds like, from where it is. */
export function cableCues(e: CableEvent): SoundCue[] {
  const [sound, volume] = HEARD[e.what]
  return [{ sound, at: { x: e.at.x, y: e.at.y, z: e.at.z }, volume }]
}
