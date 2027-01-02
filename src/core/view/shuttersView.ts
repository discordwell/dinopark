/**
 * Unit `fp-view`. R446: how the one night begins in the control room, as he sees and hears it (the rules: src/core/breach/shutters.ts; the numbers and the owner's ruling:
 * src/core/data/openingNight.ts). The shutters come down over the great window; what is out there strikes them, finds their seam, bends them, peels them back; an eye is
 * at the gap; then the snout, the jaws, the shoulders. The two at the screens back off, look at each other, and run. Pure: a frame is a function of the breach's state.
 */
import type { AssetName, ClipName } from '../../contract/asset-names.ts'
import type { BreachState, OpeningState } from '../../contract/breach.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView, OpeningMoment, OverView, SoundCue, SoundName, Vec3 } from '../../contract/view.ts'
import { breakerOf, fitsTheTunnel, oneOfTheTwo } from '../breach/shutters.ts'
import { openingPoint, type PlanPoint } from '../geom/planPoint.ts'
import { SHUTTERS as S, TEARS as T, THE_TWO as TWO, TOOLS, WINDOW } from '../data/openingNight.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import { forward, right, type Vec2 } from '../geom/vec2.ts'
import { HEAD_OF, crownOf, eyeOf, headAt, mixed, mouthForEye, plus, unit, v3 } from './headAt.ts'
import { SET } from './openingSet.ts'

const clamp = (x: number): number => Math.max(0, Math.min(1, x))
const smooth = (x: number): number => { const k = clamp(x); return k * k * (3 - 2 * k) }
const mix = (a: number, b: number, k: number): number => a + (b - a) * k
const entity = (key: string, asset: AssetName, at: Vec3, more: Partial<Omit<EntityView, 'key' | 'asset' | 'at'>> = {}): EntityView => ({ key, asset, at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...more })
const facingOf = (d: Vec2): number => exact.atan2(d.x, d.z)
const on = (level: BreachLevel, p: PlanPoint, y = 0): Vec3 => { const q = openingPoint(level, p); return v3(q.x, y, q.z) }

/** Which piece of opening.shutters: by what the animal has to tear with. */
const VARIANT = { talons: 0, horns: 1, spikes: 2, weight: 3 } as const

// ---------------------------------------------------------------- the animal at the window

/** A place at the window: `u` across it, to the right of one who looks out; `d` metres into the room from it; `y` over the floor. */
interface AtWindow { readonly u: number; readonly d: number; readonly y: number }
const seen = (level: BreachLevel, p: AtWindow): Vec3 => on(level, { u: p.u, v: WINDOW.v - p.d }, p.y)
/** A way in the same frame. */
function ways(level: BreachLevel, u: number, d: number, y: number): Vec3 {
  const into = forward(level.opening.outward), across = right(level.opening.outward + Math.PI)
  return unit(v3(across.x * u + into.x * d, y, across.z * u + into.z * d))
}
interface Held { readonly mouth: Vec3; readonly nose: Vec3; readonly gape: number; readonly roll: number }
interface Mark { readonly t: number; readonly at: AtWindow; readonly nose: readonly [u: number, d: number, y: number]; readonly gape: number; readonly roll?: number; /** `at` is its eye's, and not its mouth's. */ readonly eye?: true }

/** Where the seam is. */
const SEAM = { u: -0.3, y: 2.58 } as const
/** Its head, mark by mark, over the seconds of its tearing. Between two of them it is on its way. */
const HEAD: readonly Mark[] = [
  { t: 0, at: { u: 1.9, d: -2.1, y: 2.9 }, nose: [-0.5, 0.8, -0.1], gape: 0 },
  { t: T.down, at: { u: 0.3, d: -1.7, y: 2.7 }, nose: [-0.1, 1, -0.1], gape: 0 },
  { t: T.gives + 0.4, at: { u: SEAM.u, d: -0.75, y: SEAM.y }, nose: [0, 1, 0], gape: 0 },
  // It breathes in at the gap it has made.
  { t: T.gives + 1, at: { u: SEAM.u, d: -0.2, y: SEAM.y - 0.02 }, nose: [0.05, 1, 0.1], gape: 0.02 },
  { t: T.peels, at: { u: SEAM.u + 0.1, d: -0.5, y: SEAM.y }, nose: [0.1, 1, 0], gape: 0.1 },
  { t: T.peeled + 0.1, at: { u: 1.5, d: -1.1, y: SEAM.y + 0.1 }, nose: [-0.6, 0.8, 0], gape: 0.05 },
  // Its eye comes along the gap, stops, and has him.
  { t: T.eye - 0.2, at: { u: 1.75, d: -0.42, y: SEAM.y + 0.14 }, nose: [-0.97, 0.16, -0.04], gape: 0, eye: true },
  { t: T.eye + 0.7, at: { u: 0.92, d: -0.3, y: SEAM.y + 0.12 }, nose: [-0.95, 0.22, -0.08], gape: 0, eye: true },
  { t: T.looked - 0.9, at: { u: 0.8, d: -0.27, y: SEAM.y + 0.13 }, nose: [-0.95, 0.26, -0.12], gape: 0, roll: 0.05, eye: true },
  { t: T.looked, at: { u: 0.86, d: -0.3, y: SEAM.y + 0.16 }, nose: [-0.93, 0.3, -0.05], gape: 0, roll: -0.06, eye: true },
  // Back, and in.
  { t: T.snout - 0.12, at: { u: 0.35, d: -1.1, y: SEAM.y + 0.1 }, nose: [-0.1, 1, 0], gape: 0.05 },
  { t: T.snout + 0.12, at: { u: 0.2, d: 0.62, y: SEAM.y - 0.02 }, nose: [0, 1, -0.05], gape: 0.12 },
  { t: T.snout + 0.8, at: { u: 0.1, d: 0.5, y: SEAM.y + 0.02 }, nose: [0.12, 1, 0.04], gape: 0.06, roll: 0.22 },
  { t: T.jaws - 0.1, at: { u: 0, d: 0.85, y: SEAM.y - 0.05 }, nose: [-0.1, 1, 0], gape: 0.1, roll: -0.2 },
  { t: T.jaws + 0.25, at: { u: 0, d: 1.5, y: SEAM.y }, nose: [0, 1, 0.05], gape: 0.85 },
  { t: T.jaws + 1, at: { u: 0.3, d: 1.6, y: SEAM.y - 0.1 }, nose: [0.25, 1, -0.05], gape: 0.7, roll: 0.25 },
  { t: T.shoulders, at: { u: -0.25, d: 1.5, y: SEAM.y - 0.15 }, nose: [-0.25, 1, -0.1], gape: 0.3, roll: -0.25 },
  { t: T.shoulders + 0.7, at: { u: 0.2, d: 2.3, y: 2.3 }, nose: [0.1, 1, -0.15], gape: 0.5, roll: 0.15 },
  { t: T.through, at: { u: 0, d: 3.1, y: 2.1 }, nose: [0, 1, -0.12], gape: 0.75 },
]
/** One with horns comes in behind them: its nose down, its brow to the room. */
const LOWERS = { nose: 0.62, y: 0.42, d: 0.75 } as const
function between(level: BreachLevel, kind: SpeciesId, t: number): Held {
  const horned = TOOLS[kind] === 'horns'
  const of = (m: Mark): Held => {
    const [nu, nd, ny] = m.nose, low = horned && m.eye !== true && m.t > T.looked, nose = ways(level, nu, nd, low ? ny - LOWERS.nose : ny), roll = m.roll ?? 0, at = seen(level, low ? { u: m.at.u, d: m.at.d - LOWERS.d, y: m.at.y - LOWERS.y } : m.at)
    // With its nose to the left of one who looks out, it is its left eye that has the room.
    return { mouth: m.eye === true ? mouthForEye(kind, at, 1, nose, crownOf(nose, roll)) : at, nose, gape: m.gape, roll }
  }
  const i = Math.max(1, HEAD.findIndex((m) => m.t >= t)), last = t >= HEAD.at(-1)!.t, a = of(last ? HEAD.at(-1)! : HEAD[i - 1]!), b = of(last ? HEAD.at(-1)! : HEAD[i]!)
  const k = last ? 1 : smooth((t - HEAD[i - 1]!.t) / (HEAD[i]!.t - HEAD[i - 1]!.t))
  return { mouth: mixed(a.mouth, b.mouth, k), nose: unit(mixed(a.nose, b.nose, k)), gape: mix(a.gape, b.gape, k), roll: mix(a.roll, b.roll, k) }
}

/** The animal: outside, at the gap, in the room, and with its head in the tunnel after him. Null: it has gone, or it is in the tunnel (opening.ts draws that one). */
function breaker(level: BreachLevel, b: BreachState, o: OpeningState): EntityView | null {
  const s = o.shutters!, kind = breakerOf(level), H = HEAD_OF[kind], since = s.through === undefined ? -1 : o.sinceCut - s.through
  let h = between(level, kind, s.torn), bend = 0.2
  if (since >= 0) {
    if (fitsTheTunnel(level) && o.raptor !== null) return null
    const outward = forward(level.opening.outward), you = b.player.at
    if (o.beat === 'dome') {
      // At him who is there yet, from above, its mouth open.
      const eye = v3(you.x, 1.75, you.z), k = clamp(since / S.takes), nose = unit(plus(eye, h.mouth, -1))
      h = { mouth: mixed(h.mouth, plus(eye, nose, -0.35), k * k), nose: unit(mixed(h.nose, nose, smooth(2 * k))), gape: mix(h.gape, 1, smooth(2 * k)), roll: 0 }
    } else {
      // To the tunnel's mouth, low, and its head in it as far as its shoulders let it: it roars down it after him, once, and stands and looks.
      const M = S.mouth, k = smooth(since / M.comes), t = since - M.comes, roar = smooth(t / 0.25) * (1 - smooth((t - 1.5) / 0.5)), breath = exact.sin(2.1 * t)
      const to = on(level, { u: 0.06 * breath, v: M.at - 0.7 * smooth(t / 0.3) }, 1.55 + 0.03 * breath)
      h = { mouth: mixed(h.mouth, to, k), nose: unit(mixed(h.nose, v3(outward.x, -0.03, outward.z), k)), gape: mix(mix(h.gape, 0.12, k), 0.95, roar), roll: 0.12 * exact.sin(9 * t) * roar }
      bend = 0.6
      if (since > M.comes + M.stays && level.opening.out?.eater.round === true) return null
    }
  }
  const crown = crownOf(h.nose, h.roll), flat = unit(v3(h.nose.x, 0, h.nose.z)), into = forward(level.opening.outward)
  // With its side to the gap its body stands along the wall; else behind its head.
  const lies = unit(v3(mix(into.x, flat.x, 0.55), 0, mix(into.z, flat.z, 0.55))), at = plus(h.mouth, lies, -H.long), climbs = H.climbs * (1 - smooth(since / S.mouth.comes))
  const over: OverView = headAt(kind, h.mouth, h.nose, crown, h.gape, bend)
  return entity('opening:breaker', SPECIES[kind].asset, { ...at, y: climbs }, { facing: facingOf(lies), clip: 'idle', clipTime: o.sinceCut + 10, over })
}

/** How large that eye is drawn, of each: it is what he sees of it first, from the desk. */
const EYE = { tyrannosaurus: 1.7, triceratops: 1.4, stegosaurus: 1.3, diplodocus: 1.4, dilophosaurus: 1.1, velociraptor: 0.9, gallimimus: 0.9 } as const
/** The eye at the gap: its lids part as it comes, it finds him, its slit draws together, it blinks. */
function eyeAtTheGap(level: BreachLevel, b: BreachState, o: OpeningState): EntityView | null {
  const t = o.shutters!.torn, kind = breakerOf(level)
  if (t < T.eye - 0.35 || t > T.looked + 0.3) return null
  const h = between(level, kind, t), into = forward(level.opening.outward), at = plus(eyeOf(kind, h.mouth, 1, h.nose, crownOf(h.nose, h.roll)), v3(into.x, 0, into.z), 0.02), you = b.player.at
  const blinks = Math.max(0, 1 - Math.abs(t - T.eye - 1.75) / 0.11), found = smooth((t - T.eye - 0.95) / 0.22), open = smooth((t - T.eye + 0.3) / 0.6) * (1 - blinks)
  return entity('opening:eye', 'opening.eye', at, { facing: facingOf({ x: you.x - at.x, z: you.z - at.z }), clip: 'open', clipTime: open < 1 ? open : 1 + 0.9 * found, scale: EYE[kind], variant: slitOf(kind) })
}
/** In one that eats plants it lies. */
const slitOf = (kind: SpeciesId): number => (SPECIES[kind].builder.diet === 'herb' ? 1 : 0)

// ---------------------------------------------------------------- the two

function two(level: BreachLevel, o: OpeningState): EntityView[] {
  const s = o.shutters!, out: EntityView[] = [], spots = [0, 1].map((w) => oneOfTheTwo(level, o, w)), window = facingOf(forward(level.opening.outward + Math.PI))
  spots.forEach((x, w) => {
    if (x === null) return
    const at = on(level, x.at), to = x.goes === null ? null : on(level, x.goes), other = spots[1 - w], ran = s.ran !== undefined && o.sinceCut > s.ran.at + 0.12 * w
    const looks = !ran && other != null && s.torn >= T.gives - 0.1, they = other == null ? null : on(level, other.at)
    const facing = ran && to !== null ? facingOf({ x: to.x - at.x, z: to.z - at.z }) : looks && they !== null ? window + turn(facingOf({ x: they.x - at.x, z: they.z - at.z }) - window) * smooth((s.torn - T.gives + 0.1) / 0.3) : window
    const [clip, clipTime]: [ClipName, number] = ran ? ['run', x.metres / 3.6] : to !== null ? ['walk', 40 - x.metres / 1.5] : o.sinceCut < T.blows[0] ? ['interact', 0.7 + 0.12 * exact.sin(6 * o.sinceCut + w)] : ['idle', o.sinceCut * 1.6 + 1.3 * w]
    out.push(entity(`opening:desk:${w}`, 'person.desk', at, { facing, clip, clipTime, scale: TWO.who[w]!.tall, variant: w }))
  })
  const dropped = dropsAt(level, o)
  if (dropped !== null) out.push(entity('opening:mug', 'opening.mug', dropped.at, { facing: 0.7, clip: 'drops', clipTime: dropped.seconds }))
  return out
}
const turn = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))
/** What one of them let go of, before her feet as they were. */
function dropsAt(level: BreachLevel, o: OpeningState): { readonly at: Vec3; readonly seconds: number } | null {
  const ran = o.shutters!.ran
  if (ran === undefined) return null
  const p = oneOfTheTwo(level, { sinceCut: ran.at, shutters: { torn: 0, pace: 1, ran } }, TWO.dropper)!.at
  return { at: on(level, { u: p.u - 0.32, v: p.v + 0.2 }), seconds: o.sinceCut - ran.at }
}

// ---------------------------------------------------------------- the room

/** The room's dome, its shutters, the animal, the two. `facing`: as the set stands (view/opening.ts). */
export function roomEntities(level: BreachLevel, b: BreachState, o: OpeningState, facing: number): EntityView[] {
  // What waits its turn is there from the first picture, under the floor: made in the picture that first shows it, it would hold that picture up.
  const under = (key: string, asset: AssetName, more: Partial<EntityView>): EntityView => entity(key, asset, on(level, { u: 0, v: SET.domeCentre }, -44), more)
  const s = o.shutters!, dome = on(level, { u: 0, v: SET.domeCentre }), past = s.through === undefined ? 0 : Math.max(0, o.sinceCut - s.through), its = breaker(level, b, o)
  return [
    entity('opening:dome', 'opening.dome', dome, { facing, clip: 'idle', variant: 1 }),
    entity('opening:shutters', 'opening.shutters', dome, { facing, clip: 'torn', clipTime: Math.min(T.through + 3, s.torn + past), variant: VARIANT[TOOLS[breakerOf(level)]] }),
    its ?? under('opening:breaker', SPECIES[breakerOf(level)].asset, { clip: 'idle' }), eyeAtTheGap(level, b, o) ?? under('opening:eye', 'opening.eye', { clip: 'open', variant: slitOf(breakerOf(level)) }), ...two(level, o),
    ...(s.ran === undefined ? [under('opening:mug', 'opening.mug', { clip: 'drops' })] : []),
    // One that comes down the tunnel after him is drawn as he meets it there (view/opening.ts).
    ...(fitsTheTunnel(level) && o.raptor === null ? [under('opening:raptor', SPECIES[breakerOf(level)].asset, { clip: 'idle' })] : []),
  ]
}

/** How far he sits below his own height yet, metres. */
export const sitsLower = (o: OpeningState): number => (o.shutters === undefined || o.beat !== 'dome' ? 0 : S.sits.lower * (1 - smooth((o.sinceCut - T.blows[0]) / S.sits.up)))

/** Whether the lamps under the dome have their current: they dip at every blow, and die as it comes in. */
export function domeLampBurns(o: OpeningState, i: number): boolean {
  const s = o.shutters
  if (s === undefined) return true
  if (s.torn >= T.through || (i === 0 && s.torn >= T.jaws + 0.3)) return false
  const hits = [...T.blows, T.gives, T.snout, T.jaws, T.shoulders].some((at, k) => { const u = s.torn - at - 0.03; return u >= 0 && u < 0.5 && (Math.floor(u * 17 + k) % 3 !== 1 ? u < 0.34 : false) })
  return !hits
}
/** The glow of his screens on what is in the gap. */
// Before the gap and well into the room: close by its right end it lit one leaf and left the other blue, a hard edge between them from the gap to the desk (outside look at 336, row 10).
export function gapLamps(level: BreachLevel, o: OpeningState): LampView[] {
  const s = o.shutters!, at = seen(level, { u: -0.1, d: 2.1, y: 0 }), k = smooth((s.torn - T.gives) / 0.4)
  return k <= 0 ? [] : [{ key: 'lamp:opening:gap', at, lightY: 2.05, colour: 0xffffff, on: true, light: { power: 2.6 * k, pool: 'torch' } }]
}

/** How hard the picture shakes, 0 to about 1. */
export function shuttersShake(o: OpeningState): number {
  const { torn, through } = o.shutters!, hit = (at: number, strength: number, seconds: number): number => { const u = torn - at; return u >= 0 && u < seconds ? strength * exact.square(1 - u / seconds) : 0 }
  const far = o.beat === 'dome' ? 1 : o.beat === 'tunnel' ? 0.45 : 0.25, roars = through === undefined ? 0 : ((u) => (u > 0 && u < 1.6 ? 0.35 * (1 - u / 1.6) : 0))(o.sinceCut - through - S.mouth.comes)
  return Math.max(roars, far * Math.max(hit(T.down, 0.3, 0.3), hit(T.blows[0], 0.75, 0.6), hit(T.blows[1], 0.7, 0.6), hit(T.blows[2], 1, 0.7), hit(T.gives, 0.3, 0.4), torn > T.peels && torn < T.peeled ? 0.12 : 0, hit(T.snout, 0.8, 0.6), hit(T.jaws, 0.7, 0.8), hit(T.shoulders, 0.9, 1), hit(T.through - 0.1, 1, 0.9)))
}

// ---------------------------------------------------------------- what is heard

/** One sound of the tearing: when, what, where at the window, how loud. */
const HEARD: readonly (readonly [at: number, sound: SoundName, u: number, y: number, volume: number])[] = [
  [0, 'shutter.falls', 0, 2.6, 1],
  [T.blows[0], 'shutter.blow', -1.15, 2.4, 1], [T.blows[0] + 0.3, 'shutter.screw', -1.5, 2.9, 0.8],
  [T.blows[0] + 1.3, 'felt.breath', 0.4, 2.4, 0.7],
  [T.blows[1], 'shutter.blow', 1.3, 2.9, 0.95], [T.blows[1] + 0.26, 'shutter.screw', 1.9, 3.2, 0.7],
  [T.blows[2], 'shutter.blow', -0.1, 2.5, 1.2], [T.blows[2] + 0.24, 'shutter.screw', -0.7, 3.1, 0.8],
  [T.sniffs, 'animal.sniff', -1.2, 2.3, 1.3], [T.sniffs + 0.8, 'animal.sniff', -0.4, 2.5, 1.5],
  [T.finds, 'shutter.finds', SEAM.u, SEAM.y, 1],
  [T.bends, 'shutter.bends', SEAM.u, SEAM.y, 1], [T.bends + 0.3, 'shutter.screw', -0.8, 2.6, 0.9], [T.bends + 0.72, 'shutter.screw', 0.25, 2.6, 0.7],
  [T.gives, 'shutter.gives', SEAM.u, SEAM.y, 1], [T.gives + 0.95, 'felt.breath', SEAM.u, SEAM.y, 1.4],
  [T.peels, 'shutter.peels', 0.4, 2.7, 1], [T.peels + 0.4, 'shutter.screw', 0.5, 2.7, 0.8], [T.peels + 1.35, 'shutter.screw', 1.3, 2.9, 0.9], [T.peels + 2.2, 'shutter.screw', 2.1, 2.7, 0.7],
  [T.eye + 0.9, 'animal.breath', 0.8, 2.5, 1.5],
  [T.snout, 'shutter.bursts', 0.2, 2.5, 0.9],
  [T.jaws, 'animal.roar', 0, 2.5, 1.3], [T.jaws + 0.05, 'shutter.bends', 0.5, 2.8, 0.9],
  [T.shoulders, 'shutter.bursts', 0, 2.4, 1.15], [T.shoulders + 0.5, 'shutter.screw', -2, 3.3, 0.8],
  [T.through - 0.15, 'shutter.bursts', -0.6, 2, 1],
]
export function shutterMoments(level: BreachLevel, o: OpeningState): OpeningMoment[] {
  const s = o.shutters!, kind = breakerOf(level), out: OpeningMoment[] = [], window = SET.momentWindow
  const cue = (sound: SoundName, at: Vec3, volume: number, more: Partial<SoundCue> = {}): SoundCue => ({ sound, at, volume, ...more })
  // After a death the first of it is over before the dark is.
  const from = o.deaths > 0 && o.sinceCut < T.blows[0] ? T.blows[0] : 0
  HEARD.forEach(([at, sound, u, y, volume], n) => {
    if (at < from || s.torn < at || s.torn - at >= window * Math.max(1, s.pace)) return
    out.push({ key: `shutters:${o.deaths}:${n}`, cue: cue(sound, seen(level, { u, d: 0.1, y }), volume, sound.startsWith('animal.') || sound.startsWith('felt.') ? { by: kind } : {}) })
  })
  const at = (name: string, then: number, cues: readonly SoundCue[]): void => { if (o.sinceCut >= then && o.sinceCut - then < window) cues.forEach((c, i) => out.push({ key: `${name}:${o.deaths}:${i}`, cue: c })) }
  if (s.ran !== undefined) {
    const mug = dropsAt(level, o)!
    at('mug', s.ran.at + 0.44, [cue('mug.breaks', mug.at, 1)])
    // Their feet, down the length of the tunnel and out.
    for (const w of [0, 1]) for (let k = 0; k < 22; k++) {
      const then = s.ran.at + 0.12 * w + 0.16 + k * 0.29
      if (o.sinceCut < then || o.sinceCut - then >= 0.25) continue
      const p = oneOfTheTwo(level, { ...o, sinceCut: then }, w)
      if (p !== null) at(`feet${w}:${k}`, then, [cue('member.step', on(level, p.at), 0.9)])
    }
  }
  if (s.through !== undefined) {
    const mouth = on(level, { u: 0, v: S.mouth.at + 1 }, 1.6)
    at('through', s.through + 0.02, [cue('animal.charge', on(level, { u: 0, v: WINDOW.v - 3 }, 1.5), 1, { by: kind })])
    if (o.beat !== 'dome' && !fitsTheTunnel(level)) at('roars', s.through + S.mouth.comes, [cue('animal.roar', mouth, 1.4, { by: kind })])
  }
  return out
}
