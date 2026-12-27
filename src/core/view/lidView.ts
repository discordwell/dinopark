/** R418: the one thing that is seen from under a hatch's lid (breach/underLid.ts, data/lids.ts), in the frame and by ear. It goes on to its end if he climbs out meanwhile; the ball stays where it has come to. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LidNow } from '../../contract/room.ts'
import type { EntityView, LampView, OpeningMoment, SoundCue } from '../../contract/view.ts'
import { ballAt, crestAt, lampAt, lidNow, NOSE_IN, noseAt, outFrom, SNEEZES } from '../breach/underLid.ts'
import { LIDS } from '../data/lids.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { boltAt } from './liftView.ts'
import { entity, v3 } from './parkPlan.ts'

/** The facing of an entity that looks from `p` to `q`. */
const toward = (p: Vec2, q: Vec2): number => exact.atan2(q.x - p.x, q.z - p.z)
/** Farther than this he sees nothing of a ball that lies there. */
const LIES_SEEN = 40

/** Who goes by on the crest: the kind of large one this area has most of its own of, that eats plants. */
const CREST = ['diplodocus', 'triceratops', 'stegosaurus'] as const
const crestKind = (level: BreachLevel): (typeof CREST)[number] => {
  const n = (k: string): number => level.animals.filter((a) => a.species === k).length
  return CREST.reduce((a, k) => (n(k) > n(a) ? k : a))
}

export function lidEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const on = lidNow(b), ball = b.rooms?.lids?.ball, out: EntityView[] = []
  const put = (now: LidNow, key: string, asset: EntityView['asset'], metres: number, aside: number, more: Parameters<typeof entity>[3], high = 0): void => {
    const p = outFrom(now, metres, aside)
    out.push(entity(`lid:${key}`, asset, v3(p.x, groundAt(level, p) + high, p.z), more))
  }
  if (ball !== undefined && distance(ball.from, b.player.at) < LIES_SEEN) {
    const B = LIDS.ball, t = (b.tick - ball.since) / TICK_HZ, at = ballAt(t, ball.hand)
    if (t >= 0) put(ball, 'ball', 'prop.ball', at.out, at.aside, { facing: toward(outFrom(ball, at.out, at.aside), ball.from), clip: 'on', clipTime: at.rolled / B.radius })
  }
  if (on === null) return out
  const { now, t } = on
  if (now.what === 'warm' && t < LIDS.warm.seconds) put(now, 'steam', 'prop.steam', now.off, 0, { facing: toward(outFrom(now, now.off, 0), now.from), clip: 'on', clipTime: t }, 0.08)
  if (now.what === 'nose') {
    const at = noseAt(t)
    if (at === null) return out
    const p = outFrom(now, at.out, at.aside * now.hand), facing = at.toward ? toward(p, now.from) : toward(now.from, p)
    // Its nose goes to the gap and from side to side in it, and flies up as it sneezes.
    const sniffs = at.does === 'idle' && t >= NOSE_IN && t < SNEEZES ? 0.09 * exact.sin(13 * (t - NOSE_IN)) : t >= SNEEZES && t < SNEEZES + 0.12 ? 0.35 : 0
    put(now, 'nose', 'animal.compy', at.out, at.aside * now.hand, { facing: facing + 0.6 * sniffs, clip: at.does, clipTime: at.seconds, tilt: sniffs })
  }
  if (now.what === 'crest') {
    const at = crestAt(t, now.hand), C = LIDS.crest
    if (at === null) return out
    const asset = `animal.${crestKind(level)}` as const, along = outFrom(now, now.off, -now.hand), on_ = outFrom(now, now.off, now.hand), facing = toward(along, on_), seconds = b.tick / TICK_HZ
    put(now, 'large', asset, now.off, now.hand * at.large, { facing, clip: at.stands ? 'idle' : 'walk', clipTime: seconds })
    put(now, 'small', asset, now.off, now.hand * at.small, { facing, scale: C.scale, clip: 'walk', clipTime: seconds * 1.9 })
  }
  return out
}

export function lidLamps(level: BreachLevel, b: BreachState): LampView[] {
  const on = lidNow(b)
  if (on?.now.what !== 'lamp') return []
  const { now, t } = on, L = LIDS.lamp, F = L.flares, at = lampAt(t), ground = groundAt(level, outFrom(now, now.off, now.hand * at.along)), apart = F.apart * now.off
  if (!at.burns) return []
  const round = at.toward < F.near ? [[0, 0]] as const : at.toward < F.wide ? CROSS : STAR
  return round.map(([aside, up], i): LampView => {
    const p = outFrom(now, now.off, now.hand * at.along + aside * apart)
    return { key: `lamp:lid:${i}`, at: v3(p.x, ground, p.z), lightY: ground + L.high + at.bob + up * apart, colour: 0xffe2b0, on: true, light: { power: i === 0 ? L.power * (1 + 1.6 * at.toward) : 0.01 }, far: true }
  })
}
const CROSS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const
const STAR = [...CROSS, [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [3.4, 0], [-3.4, 0]] as const

/** How bright lightning stands over what he sees from under the lid (FirstPersonView.sky). */
export function lidSky(b: BreachState): number {
  const on = lidNow(b)
  return on?.now.what === 'torn' || on?.now.what === 'open' ? boltAt(on.t) : on?.now.what === 'crest' ? boltAt(on.t, LIDS.crest.glows) : 0
}

/** How far the air opens for what goes by on the crest, as for the great one that crosses his way (felt.ts opensFor); and for lightning. */
export function lidAir(b: BreachState): number {
  const on = lidNow(b), C = LIDS.crest
  if (on?.now.what !== 'crest') return LIDS.bolt.opens * lidSky(b)
  const lasts = (2 * C.half) / C.pace + 4, k = Math.max(0, Math.min(1, Math.min(on.t / 1.2, (lasts - on.t) / 1.5)))
  return C.opens * k * k * (3 - 2 * k)
}

export function lidMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const on = lidNow(b), out: OpeningMoment[] = []
  if (on === null) return out
  const { now, t } = on, N = LIDS.nose
  const once = (when: number, key: string, sound: SoundCue['sound'], metres: number, aside: number, volume: number): void => {
    if (t < when || t >= when + 0.4) return
    const p = outFrom(now, metres, aside)
    out.push({ key: `lid:${now.since}:${key}`, cue: { sound, at: v3(p.x, groundAt(level, p) + 0.2, p.z), volume } })
  }
  if (now.what === 'nose') {
    // Its feet, two seconds before it can be seen, and nearer with each.
    for (let k = 0; k * N.feet < NOSE_IN - 0.2; k++) {
      const when = k * N.feet, at = noseAt(when), far = at === null ? N.from + (N.heard - when) * N.runs * 0.6 : at.out
      if (at === null || at.does !== 'idle') once(when, `feet:${k}`, 'lid.trot', far, 0, 1)
    }
    once(NOSE_IN + 0.1, 'sniffs', 'lid.sniffs', N.close, 0, 1)
    once(SNEEZES, 'sneezes', 'lid.sneezes', N.close, 0, 1)
    for (let k = 1; k < 6; k++) { const at = noseAt(SNEEZES + 0.12 + k * 0.22); if (at !== null) once(SNEEZES + 0.12 + k * 0.22, `off:${k}`, 'lid.trot', at.out, at.aside * now.hand, 1) }
  }
  if (now.what === 'torn' || now.what === 'open') once(LIDS.bolt.thunder, 'thunder', 'lift.thunder', 40, 0, 0.8)
  if (now.what === 'torn') {
    // Whose pen it was, from wherever it is by now: no nearer than it is, and no farther than it can be heard from.
    const h = level.rooms!.flatMap((r) => r.hatches).find((x) => distance(x.at, now.from) < 0.01), one = b.actors.find((a) => a.pen === h?.pen && a.mode !== 'dead'), d = one === undefined ? 0 : distance(one.at, now.from), k = Math.min(1, LIDS.bolt.called / Math.max(1, d))
    if (one !== undefined && t >= LIDS.bolt.calls && t < LIDS.bolt.calls + 0.4) out.push({ key: `lid:${now.since}:calls`, cue: { sound: 'animal.call', at: v3(now.from.x + (one.at.x - now.from.x) * k, groundAt(level, now.from) + 2, now.from.z + (one.at.z - now.from.z) * k), volume: 0.7 } })
  }
  if (now.what === 'ball') { once(0, 'rolls', 'lid.rolls', 5, 0, 1); once(LIDS.ball.seconds - 0.45, 'touches', 'lid.touches', LIDS.ball.close - LIDS.ball.radius, 0, 1) }
  return out
}
