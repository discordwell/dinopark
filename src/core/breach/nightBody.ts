/**
 * The body a round meets on the one night (`BreachLevel.heights`): the one the picture shows. An animal stands as its pose stands
 * it, low on your track, long at a run, its head down at its food, and a round meets it there and nowhere else (2026-12-24;
 * playtest far-2: three rounds into a dilophosaurus and no word of why; two-4: "one bullet kills anything, even when aimed
 * beside it"). Until then one body of two bars, shares of the day's animal, stood for every pose: rounds went under what lay
 * low, met the air a metre over it, and beside an animal at arm's length met it whichever way they flew.
 *
 * The two-legged kinds are put together from the same numbers that draw them (src/core/data/nightBodies.ts, and what they do
 * by `holdOf`), as src/game/horror/pose.ts poses them once they have settled; the large ones are measured from their drawn skins.
 * tools/actors/true-shot.ts lays the one over the other, for every kind and pose; nightBody.test.ts keeps them together.
 */
import type { AssetName } from '../../contract/asset-names.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { BodyPart } from '../../contract/breach.ts'
import type { Does } from '../../contract/prowl.ts'
import type { EntityView } from '../../contract/view.ts'

import { BODY_ROOM, EYES, GAIT, GROWL_BODY, LIFE, NOTICE } from '../data/look.ts'
import { ASLEEP, FRAMES, GRAZED_BODY, HOLDS, LARGE_BODIES, SKULLS, type Frame, type Hold, type HoldName, type LargeBody, type Ring, type SleepingLength } from '../data/nightBodies.ts'
import * as exact from '../geom/exactMath.ts'
import type { Spot } from '../geom/vec2.ts'
import { stoodBack } from '../view/stoodBack.ts'

/** What an animal of a prowling pair does (FirstPersonView.prowls). */
export type NightDoes = Does | 'comes'

const DOING: Readonly<Partial<Record<NightDoes, HoldName>>> = { walks: 'walk', goes: 'track', listens: 'look', looks: 'stare', sniffs: 'scent', guards: 'guard', screams: 'cry' }
/** Held so, a hunter's head is on you whatever its pair knows of you. */
export const AT_YOU: ReadonlySet<HoldName> = new Set<HoldName>(['warn', 'coil', 'spring', 'cry', 'down'])

/** How a two-legged one holds itself: by what its pair has it do, where that is not told by its clip; else by its clip. */
export function holdOf(e: Pick<EntityView, 'clip' | 'hurt'>, looks: boolean, does: NightDoes | undefined): HoldName {
  // R423: with a round in its tail or a foot it is down on the ground, and no more on its feet.
  const doing = does === undefined ? undefined : does === 'lies' && e.hurt !== undefined ? 'down' : DOING[does]
  if (doing !== undefined) return doing
  switch (e.clip) {
    case 'warn': case 'roar': case 'feint': case 'wait': return 'warn'
    case 'attack': return 'coil'
    case 'leap': return 'spring'
    case 'run': case 'charge': case 'limpRun': return 'run'
    case 'eat': return 'feed'
    case 'walk': case 'limp': case 'pace': case 'circleCall': return 'walk'
    case 'watch': case 'listen': case 'turnCall': return 'look'
    case 'mourn': return 'call'
    default: return looks ? 'look' : 'ease'
  }
}

/** A number of its own for each animal, 0 to 1, by its entity's key. */
export function seedOf(key: string): number {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}

/** 536 (far-11, 2026-12-27: two side by side "walk with exactly the same steps, one drawn over the other"): the foot it stands ahead on and sets off with, its left (1) or its right (-1): of two of a pair, whose numbers follow each other, one each. */
export const leadsWith = (key: string): 1 | -1 => (key.charCodeAt(key.length - 1) % 2 === 0 ? 1 : -1)

/** Which way one on your track holds its head from its way at `seconds` of the night, radians: to one side and the other as it goes. */
export const castsAbout = (seed: number, seconds: number): number => 0.6 * exact.sin(Math.floor(seconds * 1.7 + seed * 9) * 2.1)

/** Which way one that walks or stands about looks, radians off its way: to a new side in one quick turn every so often, as the day's animals do (LIFE). */
export function looksRound(seed: number, seconds: number): number {
  const s = seconds + seed * 97, k = Math.floor(s / LIFE.lookSeconds)
  const side = (n: number): number => { const x = exact.sin(n * 12.9898 + seed * 78.233) * 43758.5453; return 2 * (x - Math.floor(x)) - 1 }
  return 1.4 * LIFE.glance * (side(k - 1) + (side(k) - side(k - 1)) * smooth((s - k * LIFE.lookSeconds) / LIFE.snapSeconds))
}

const STILL_HEAD = { x: 0, y: 0, z: 0 } as const
/** What a head bent down does there at `seconds` of the night, in hips' heights over 0.88: across, up, ahead. */
export function headStirs(name: HoldName, seed: number, seconds: number): { readonly x: number; readonly y: number; readonly z: number } {
  if (name === 'scent') {
    // Quick and small, from place to place over the ground, and a breath drawn at each.
    const c = Math.floor(seconds * 2.6 + seed * 9)
    return { x: 0.2 * exact.sin(c * 2.4), z: 0.11 * exact.sin(c * 3.9 + 1), y: 0.03 * Math.max(0, exact.sin(seconds * 16)) }
  }
  if (name === 'guard') return { x: 0, z: 0, y: 0.5 * smooth(exact.sin(seconds * 0.43 + seed * 20) * 7 - 5.6) }
  if (name !== 'feed') return STILL_HEAD
  // It pulls, and rests, and pulls; and every so often it stops, and is listening.
  const c = (seconds * 0.37 + seed * 3) % 1
  const pull = c < 0.16 ? exact.sin((c / 0.16) * Math.PI) : 0
  const listen = smooth(exact.sin(seconds * 0.31 + seed * 20) * 6 - 4.6)
  return { x: 0.05 * pull * exact.sin(seconds * 17), y: 0.09 * pull + 0.55 * listen, z: -0.12 * pull - 0.05 * listen }
}

const smooth = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
/**
 * It studies you with one eye, as a bird does, and changes the eye it uses; only on the spring do both come round to you: how far its skull is turned off you,
 * radians. `toYou`: how far round from the way its body lies you are; off to its side you have the near eye: the far one would turn its face round over its own back.
 */
export function eyesYouFrom(name: HoldName, toYou: number, clipTime: number, seed: number, seconds: number): number {
  const eyed = name === 'warn' || name === 'look' || name === 'down' ? 0.62 : name === 'coil' ? 0.62 * smooth((clipTime - 0.12) / 0.3) : 0
  return eyed * (Math.abs(toYou) > 0.7 ? -Math.sign(toYou) : exact.sin(seconds / 3.1 + seed * 40) > 0 ? 1 : -1)
}

// ---------------------------------------------------------------- the way its body lies

/** Faster than this it goes the way its body lies; slower, it backs off from you with its front to you, metres a second. */
const BACKS_OFF = 1.8
/**
 * Which way a hunter's body is to lie (its front is +Z turned by it): as the rules turn it, `yaw`, and once it walks, the way it goes, its head turned on you: what
 * walks across your front does not slide sideways facing you. `v`: how it goes, metres a second.
 */
export function wantsToLie(yaw: number, v: { readonly x: number; readonly z: number }): number {
  const pace = exact.hypot2(v.x, v.z)
  if (pace <= 0.9) return yaw
  const off = wrap(exact.atan2(v.x, v.z) - yaw)
  return Math.abs(off) < 2.2 || pace > BACKS_OFF ? yaw + off * Math.min(1, (pace - 0.9) / 0.8) : yaw
}
/** How fast its body comes round to that, and how fast what is known of its pace follows it: shares a second, of what is left. */
export const COMES_ROUND = { body: 7, pace: 9 } as const

// ---------------------------------------------------------------- where it is drawn

/** Clips in which an animal facing you is warning you or coming for you (src/game/fp/actors.ts says why they are drawn back). */
export const TOWARD_YOU: ReadonlySet<string> = new Set(['warn', 'attack', 'leap', 'charge', 'run'])

/** Whether an animal at `e` faces `you` within EYES.facingDegrees (its own place: on top of you it does). */
export function facesYou(e: Pick<EntityView, 'at' | 'facing'>, you: { readonly x: number; readonly z: number }): boolean {
  const to = { x: you.x - e.at.x, z: you.z - e.at.z }
  const gap = exact.hypot2(to.x, to.z)
  return gap < 1e-6 || (exact.sin(e.facing) * to.x + exact.cos(e.facing) * to.z) / gap >= exact.cos((EYES.facingDegrees * Math.PI) / 180)
}

/** Where an animal whose box the eye stands in is drawn: moved straight away from the eye until that is outside it (BODY_ROOM). `at` where the eye is outside already, or over it or under it. */
export function gaveGround(e: Pick<EntityView, 'asset' | 'at' | 'scale'>, at: { readonly x: number; readonly z: number }, yaw: number, eye: Spot): { readonly x: number; readonly z: number } {
  const [w, h, l] = assetSpec(e.asset).size
  const m = BODY_ROOM.marginMetres
  const hx = (w * e.scale) / 2 + m
  const hz = (l * e.scale) / 2 + m
  // Over its back, or under its feet: in a tunnel it stands over his head, and was drawn away from him, off the grate it darkens (2026-12-31).
  if (eye.y - e.at.y > h * e.scale + m || eye.y < e.at.y) return at
  const [dx, dz, sin, cos] = [eye.x - at.x, eye.z - at.z, exact.sin(yaw), exact.cos(yaw)]
  // The eye in the animal's own frame (its front is +Z turned by its yaw).
  const px = dx * cos - dz * sin
  const pz = dx * sin + dz * cos
  if (Math.abs(px) >= hx || Math.abs(pz) >= hz) return at
  const length = exact.hypot2(px, pz)
  // Straight out from its middle; from the very middle, out through its front.
  const [vx, vz] = length < 1e-6 ? [0, 1] : [px / length, pz / length]
  const exit = (p: number, v: number, half: number): number => (Math.abs(v) < 1e-9 ? Infinity : ((v > 0 ? half : -half) - p) / v)
  const by = Math.min(exit(px, vx, hx), exit(pz, vz, hz))
  return { x: at.x - (vx * cos + vz * sin) * by, z: at.z - (-vx * sin + vz * cos) * by }
}

// ---------------------------------------------------------------- the body

/** A length of the body between two places of its own frame (x across, y up, z ahead), `ra` and `rb` half as high there, `flat` times that half as wide. */
export interface Bar {
  readonly a: readonly [number, number, number]
  readonly b: readonly [number, number, number]
  readonly ra: number
  readonly rb: number
  readonly flat: number
  /** R423: what of the body it is; absent: its trunk, its neck or its head, a thigh. */
  readonly part?: Exclude<BodyPart, 'trunk'>
  /** A thigh of a leg that goes, at one place of its swing: it counts as the trunk where the round meets nothing else of it (roundMeets). */
  readonly thigh?: true
}

type Yz = readonly [y: number, z: number]
/** `v` turned nose down by `p` radians. */
const turned = ([y, z]: Yz, p: number): Yz => [y * exact.cos(p) - z * exact.sin(p), y * exact.sin(p) + z * exact.cos(p)]
const plus = (a: Yz, b: Yz): Yz => [a[0] + b[0], a[1] + b[1]]
const minus = (a: Yz, b: Yz): Yz => [a[0] - b[0], a[1] - b[1]]
const longOf = ([y, z]: Yz): number => exact.hypot2(y, z)

const mix = (a: number, b: number, k: number): number => a + (b - a) * k
const placeOn = (rings: readonly Ring[], at: number): Yz => {
  const i = Math.min(rings.length - 2, Math.max(0, Math.floor(at)))
  return [mix(rings[i]![1], rings[i + 1]![1], at - i), mix(rings[i]![0], rings[i + 1]![0], at - i)]
}

/** A tube through rings as bars, one between each two. */
export const tube = (rings: readonly Ring[]): Bar[] =>
  rings.slice(1).map((b, i) => {
    const a = rings[i]!
    return { a: [0, a[1], a[0]], b: [0, b[1], b[0]], ra: a[3], rb: b[3], flat: (a[2] + b[2]) / (a[3] + b[3]) }
  })

/** A leg's knee, bent ahead, between a hip and an ankle. */
function kneeOf(hip: Yz, ankle: Yz, thigh: number, shin: number): Yz {
  const way = minus(ankle, hip)
  const d = Math.max(1e-4, longOf(way))
  const along = Math.max(-thigh, Math.min(thigh, (thigh * thigh - shin * shin + d * d) / (2 * d)))
  const bend = Math.sqrt(Math.max(0, thigh * thigh - along * along))
  const [uy, uz] = [way[0] / d, way[1] / d]
  // Ahead, square to the way down.
  return [hip[0] + uy * along + uz * bend, hip[1] + uz * along - uy * bend]
}

/** The leap: how much higher its hips are at the top of it, by kind, how long it is drawn for, seconds, and how far under them and ahead its feet are, shares of the hip's height (pose.ts). */
const LEAP = { up: { velociraptor: 0.73, dilophosaurus: 0.23, gallimimus: 0, compy: 1.55 }, seconds: 0.625, under: 0.48, ahead: 0.3 } as const
/**
 * The head bent down to the ground: its skull's hinge over it by this share of the hip's height (over 0.88), for the rule and the picture (pose.ts) alike; null: it is not. At its food and on a scent its snout is at the ground
 * (Frame.snout): at a fifth of its hip's height, until 2026-12-27, whatever ate or sniffed had its face in the earth up to the eyes (tools/play/clips.ts: 35 to 42 cm).
 */
export const bentOf = ({ snout }: Pick<Frame, 'snout'>, name: HoldName): number | null => (name === 'feed' || name === 'scent' ? snout : name === 'guard' ? 0.62 : null)
/** How far down its skull points where it does not look at you, radians. */
export const DOWN: Readonly<Partial<Record<HoldName, number>>> = { feed: 0.95, scent: 1.05, guard: 0.8, track: 0.42, call: -0.62 }

/** How far a foot falls ahead of its place and leaves the ground behind it, at `speed` metres a second at scale 1 (pose.ts: a leg reaches so far and no farther). */
function strideOf(k: number, speed: number): number {
  const r = Math.sqrt(k), going = Math.min(1, Math.max(0, (speed - 0.12) / 0.5)), run = Math.min(1, Math.max(0, (speed / r - 3) / 3))
  const stride = k * (0.75 + 0.4 * (speed / r))
  return going * stride * (1 - Math.max(0.36 + 0.28 * run * run * (3 - 2 * run), 1 - (0.94 * k) / stride)) * 0.5
}

/** R423: the rings of its spine that are its tail: those behind the last over its hips, from which on it is thinner than they are. */
const TAIL_RINGS = 5

/** One two-legged kind as `name` holds it, at scale 1; `gaze`: its skull's turn across and down, from its own way ahead, where it is on you; `stirs`: what its bent head does;
 * `sunk`: how far into its coil it is; `leapt`: how far up in its leap; `hangs`: how much lower it holds its tail. */
function standing(kind: keyof typeof FRAMES, name: HoldName, { gaze, speed, stirs, sunk, leapt, hangs, leads }: { readonly leads: 1 | -1; readonly gaze: { readonly across: number; readonly down: number } | null; readonly speed: number; readonly stirs: ReturnType<typeof headStirs>; readonly sunk: number; readonly leapt: number; readonly hangs: number }): Bar[] {
  const frame: Frame = FRAMES[kind]
  const held = (n: HoldName): Hold => frame.holds?.[n] ?? HOLDS[n]
  // Sinking into its coil out of its call it is on the way from the one to the other.
  const [to, was] = [held(name), held('look')]
  const H = sunk >= 1 ? to : { h: mix(was.h, to.h, sunk), pitch: mix(was.pitch, to.pitch, sunk), up: mix(was.up, to.up, sunk), ahead: mix(was.ahead, to.ahead, sunk), lean: mix(was.lean, to.lean, sunk), tail: mix(was.tail, to.tail, sunk) }
  const { spine, at } = frame
  const k = frame.hip / 0.88
  const bind = at.map((i, n): Yz => (n === at.length - 1 ? frame.hinge : placeOn(spine, i)))
  const [t4, t3, t2, t1, pelvis, chest, neck1, neck2, head] = bind as [Yz, Yz, Yz, Yz, Yz, Yz, Yz, Yz, Yz]
  const hip: Yz = [frame.hip * H.h + leapt * LEAP.up[kind] * frame.hip, H.lean * k]
  const back = H.pitch
  const upper = 1.35 * back - 0.02
  const chestAt = plus(hip, turned(minus(chest, pelvis), back))
  const root = plus(chestAt, turned(minus(neck1, chest), upper))
  // The skull's hinge, and the neck from the shoulders to it, bowed up and back.
  const bent = bentOf(frame, name)
  let nape: Yz = bent === null ? [hip[0] + frame.hinge[0] + H.up * k - 0.25 * k * back, hip[1] + frame.hinge[1] + H.ahead * k] : [(bent + stirs.y) * k, hip[1] + frame.hinge[1] * 0.92 + stirs.z * k]
  const [l1, l2] = [longOf(minus(neck2, neck1)), longOf(minus(head, neck2))]
  const far = longOf(minus(nape, root))
  const d = Math.min((l1 + l2) * 1.06, Math.max((l1 + l2) * 0.45, far))
  const way: Yz = [(nape[0] - root[0]) / far, (nape[1] - root[1]) / far]
  nape = [root[0] + way[0] * d, root[1] + way[1] * d]
  const along = Math.max(-l1, Math.min(l1, (l1 * l1 - l2 * l2 + d * d) / (2 * d)))
  const bow = Math.sqrt(Math.max(0, l1 * l1 - along * along))
  const lift = turned([1, -0.6], upper)
  const off = lift[0] * way[0] + lift[1] * way[1]
  const square: Yz = [lift[0] - way[0] * off, lift[1] - way[1] * off]
  const middle: Yz = [root[0] + way[0] * along + (square[0] / longOf(square)) * bow, root[1] + way[1] * along + (square[1] / longOf(square)) * bow]
  const aimed = (rest: Yz, now: Yz): number => exact.atan2(rest[0], rest[1]) - exact.atan2(now[0], now[1])
  // The tail, stiff behind it, each length of it turned a little less than the one before.
  const tails: { readonly from: Yz; readonly p: number }[] = []
  let from = plus(hip, turned(minus(t1, pelvis), back))
  for (const [i, bone] of [t1, t2, t3, t4].entries()) {
    const p = H.tail + hangs + 0.05 - 0.02 * i
    tails.push({ from, p })
    const next = [t2, t3, t4][i]
    if (next !== undefined) from = plus(from, turned(minus(next, bone), p))
  }
  const bones: readonly { readonly from: Yz; readonly bind: Yz; readonly p: number }[] = [
    { ...tails[3]!, bind: t4 }, { ...tails[2]!, bind: t3 }, { ...tails[1]!, bind: t2 }, { ...tails[0]!, bind: t1 },
    { from: hip, bind: pelvis, p: back }, { from: chestAt, bind: chest, p: upper },
    { from: root, bind: neck1, p: aimed(minus(neck2, neck1), minus(middle, root)) }, { from: middle, bind: neck2, p: aimed(minus(head, neck2), minus(nape, middle)) },
    { from: nape, bind: head, p: 0 },
  ]
  const posed = spine.map(([z, y, w, h], i): Ring => {
    // The ring goes with the two bones it lies between (body.ts sharesAt).
    let n = at.findIndex((r) => i <= r)
    if (n < 0) n = at.length - 1
    const t = n === 0 ? 1 : (i - at[n - 1]!) / (at[n]! - at[n - 1]!)
    const share = Math.min(1, Math.max(0, t * t * (3 - 2 * t)))
    const on = (b: number): Yz => plus(bones[b]!.from, turned(minus([y, z], bones[b]!.bind), bones[b]!.p))
    const [p, q] = [on(Math.max(0, n - 1)), on(n)]
    return [mix(p[1], q[1], share), mix(p[0], q[0], share), w, h]
  })
  const bars = tube(posed).map((bar, i): Bar => (i < TAIL_RINGS ? { ...bar, part: 'tail' } : bar))
  const S = SKULLS[kind]
  const [across, down] = gaze === null ? [0, DOWN[name] ?? 0.06] : [gaze.across, gaze.down]
  const reach = S.reach * 0.9
  const [cd, sd] = [exact.cos(down), exact.sin(down)]
  bars.push({ a: [stirs.x * k, nape[0] + S.up, nape[1]], b: [stirs.x * k + exact.sin(across) * cd * reach, nape[0] + S.up - sd * reach, nape[1] + exact.cos(across) * cd * reach], ra: S.high, rb: S.high * 0.8, flat: S.wide / S.high })
  // The legs, from the hip to where each foot is.
  const { thigh, shin, meta, toes, thick } = frame.leg
  // Which foot is where as it goes only the screen's clock says: a leg is met anywhere in its swing.
  const swing = 0.8 * strideOf(k, speed)
  for (const side of [1, -1]) {
    // Its front is +Z and up is +Y: its left is +X.
    const x = side * frame.hipX, part = side > 0 ? 'left' : 'right'
    const socket = plus(hip, turned([-0.03 * k, 0], back))
    // Its feet stay where they stood in its call while the hips go back.
    const rest = (name === 'coil' && sunk < 1 ? was.lean : H.lean) * k + 0.05 * k
    const feet: Yz[] = name === 'spring' ? [[hip[0] - LEAP.under * frame.hip, hip[1] + LEAP.ahead * frame.hip]] : swing > 0.02 ? [1, 0.5, 0, -0.5, -1].map((n): Yz => [0, rest + n * swing]) : [[0, rest + (side === leads ? 0.13 : -0.07) * k]]
    for (const toe of feet) {
      const heel = name === 'spring' ? 0.9 : 0.52 + 0.5 * (1 - H.h)
      let ankle: Yz = [toe[0] + exact.cos(heel) * meta + 0.02 * k, toe[1] - exact.sin(heel) * meta]
      const gap = minus(ankle, socket)
      const most = (thigh + shin) * 0.985
      if (longOf(gap) > most) ankle = [socket[0] + (gap[0] * most) / longOf(gap), socket[1] + (gap[1] * most) / longOf(gap)]
      const knee = kneeOf(socket, ankle, thigh, shin)
      bars.push(
        { a: [x, socket[0], socket[1]], b: [x, knee[0], knee[1]], ra: 1.15 * thick, rb: 0.5 * thick, flat: 0.6, ...(feet.length > 1 ? { thigh: true as const } : {}) },
        { a: [x, knee[0], knee[1]], b: [x, ankle[0], ankle[1]], ra: 0.5 * thick, rb: 0.3 * thick, flat: 0.8, part },
        { a: [x, ankle[0], ankle[1]], b: [x, toe[0] + 0.1 * thick, toe[1]], ra: 0.25 * thick, rb: 0.22 * thick, flat: 1, part },
        { a: [x, toe[0] + 0.1 * thick, toe[1]], b: [x, toe[0] + 0.05 * thick, toe[1] + toes], ra: 0.25 * thick, rb: 0.1 * thick, flat: 1.8, part },
      )
    }
  }
  return bars
}

/** A large one: its measured rings, and a post for each foot. */
const largeBars = (body: LargeBody): Bar[] => [
  ...tube(body.rings).map((bar, i): Bar => (body.across === undefined ? bar : { ...bar, a: [body.across[i]!, bar.a[1], bar.a[2]], b: [body.across[i + 1]!, bar.b[1], bar.b[2]] })),
  ...body.legs.flatMap(([x, z, top, r]) => [1, -1].map((side): Bar => ({ a: [side * x, top, z], b: [side * x, r * 0.8, z], ra: r * 1.2, rb: r, flat: 0.85 }))),
]

/** One curled up asleep, to its left (1) or its right. */
const MIRRORED = { trunk: 'trunk', tail: 'tail', left: 'right', right: 'left' } as const
const asleepBars = (body: readonly SleepingLength[], side: 1 | -1): Bar[] => body.map(([part, ax, ay, az, bx, by, bz, ra, rb, flat]): Bar => {
  const of = side > 0 ? part : MIRRORED[part]
  return { a: [side * ax, ay, az], b: [side * bx, by, bz], ra, rb, flat, ...(of === 'trunk' ? {} : { part: of }) }
})

// ---------------------------------------------------------------- the round

/** No part of any body is drawn farther than this from where the rules stand it, metres: the longest neck, and what it is moved back by. */
export const BODY_REACH = 18

/** An animal as the picture has it this tick (src/core/view/firstPersonView.ts drawnActor). */
export interface Seen { readonly e: EntityView; readonly looks: boolean; readonly does?: NightDoes | undefined; /** How fast it goes, metres a second. */ readonly speed: number; /** The night's clock, seconds. */ readonly seconds: number }

const KIND: Readonly<Partial<Record<AssetName, keyof typeof FRAMES>>> = { 'animal.velociraptor': 'velociraptor', 'animal.dilophosaurus': 'dilophosaurus', 'animal.gallimimus': 'gallimimus', 'animal.compy': 'compy' }
const PACK: ReadonlySet<AssetName> = new Set(['animal.velociraptor', 'animal.dilophosaurus', 'animal.compy'])
/** Metres more all round, for a sight that is held by a hand. */
const SLACK = 0.05

/** Where, how turned and how large the body of `seen` is drawn for an eye at `eye`, and its bars. */
export function bodyOf({ e: given, looks, does, speed, seconds }: Seen, eye: Spot): { readonly at: Spot; readonly yaw: number; readonly scale: number; readonly bars: readonly Bar[] } {
  const prowls = does !== undefined && does !== 'comes'
  // One that comes and has stopped stands and watches (src/game/fp/actors.ts `gait`, `holding`).
  const e: EntityView = !prowls && given.clip === 'walk' && speed < 0.003 && GAIT.assets.includes(given.asset) ? { ...given, clip: 'watch' } : given
  const kind = KIND[e.asset]
  const to = { x: eye.x - e.at.x, z: eye.z - e.at.z }
  const gap = exact.hypot2(to.x, to.z)
  // Standing about near you, it has turned its body to you (NOTICE).
  const faces = !prowls && PACK.has(e.asset) && (e.clip === 'idle' || e.clip === 'watch') && gap <= NOTICE.metres ? exact.atan2(to.x, to.z) : e.facing
  // Its body lies the way it goes, its head on you (EntityView.lies).
  const yaw = e.lies ?? faces
  let at: { readonly x: number; readonly z: number } = e.at
  if (!prowls && e.clip !== null && TOWARD_YOU.has(e.clip) && facesYou(e, eye)) {
    const back = stoodBack(e.asset, gap) * e.scale
    at = { x: e.at.x - exact.sin(faces) * back, z: e.at.z - exact.cos(faces) * back }
  } else at = gaveGround(e, at, faces, eye)
  const place: Spot = { ...at, y: e.at.y }
  if (kind === undefined) {
    const large = LARGE_BODIES[e.asset]
    const body = large === undefined ? undefined : (e.clip === null ? undefined : large[e.clip]) ?? large.idle
    return { at: place, yaw, scale: e.scale, bars: body === undefined ? [] : largeBars(body) }
  }
  const scale = e.scale * FRAMES[kind].grow
  const asleep = e.clip === 'sleep' ? ASLEEP[kind] : undefined
  if (asleep !== undefined) return { at: place, yaw, scale, bars: asleepBars(asleep, seedOf(e.key) > 0.5 ? 1 : -1) }
  const name = holdOf(e, looks, does)
  const frame: Frame = FRAMES[kind]
  const aims = looks || (frame.gentle !== true && AT_YOU.has(name))
  const head = e.at.y + frame.hip * scale
  const toYou = wrap(exact.atan2(eye.x - at.x, eye.z - at.z) - yaw), seed = seedOf(e.key)
  const gaze = aims ? {
    across: Math.max(-2, Math.min(2, toYou)) + eyesYouFrom(name, toYou, e.clipTime, seed, seconds),
    down: -Math.max(-0.7, Math.min(0.8, exact.atan2(eye.y - 0.12 - head, Math.max(0.3, exact.hypot2(eye.x - at.x, eye.z - at.z))))),
  } : name === 'track' ? { across: castsAbout(seed, seconds), down: DOWN.track! } : name === 'walk' || name === 'ease' ? { across: looksRound(seed, seconds), down: 0.06 } : null
  return { at: place, yaw, scale, bars: standing(kind, name, {
    gaze, speed: speed / scale, stirs: headStirs(name, seed, seconds),
    sunk: e.clip === 'attack' && e.clipTime < GROWL_BODY.coilSeconds ? sunkIn(GROWL_BODY.coilSeconds - e.clipTime) : 1,
    leapt: name === 'spring' ? exact.sin(Math.PI * Math.min(1, e.clipTime / LEAP.seconds)) : 0,
    hangs: e.hurt === 'tail' ? GRAZED_BODY.tail : 0, leads: leadsWith(e.key),
  }) }
}

/** How far a hold has eased into its next in `t` seconds, at nine a second (pose.ts `go`; its series, whose bits are the same on every machine). */
const sunkIn = (t: number): number => 1 - 1 / (1 + 9 * t + 40.5 * t * t)
const wrap = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))

/** The middle of its trunk as it is drawn: where a hand puts the sight. */
export function middleOf(seen: Seen, eye: Spot): Spot {
  const { at, yaw, scale, bars } = bodyOf(seen, eye)
  const thickest = bars.reduce((a, b) => (b.ra + b.rb > a.ra + a.rb ? b : a))
  const [x, y, z] = [0, 1, 2].map((i) => ((thickest.a[i]! + thickest.b[i]!) / 2) * scale) as [number, number, number]
  const [sin, cos] = [exact.sin(yaw), exact.cos(yaw)]
  return { x: at.x + x * cos + z * sin, y: at.y + y, z: at.z - x * sin + z * cos }
}

/** Where a round meets a body: how far along its line, metres from the eye, and what of it. */
export interface Met { readonly metres: number; readonly part: BodyPart }

/**
 * Where a round flown along `way`, a step of length 1, meets the body of `seen`; null where it passes it, or meets it no nearer than `reach`.
 * R423: its back, its neck or its head before all else, whatever of it the round goes through on its way there: a tail before the hips it hangs from stops nothing. A shin or a foot before a thigh: as one walks each leg
 * is met anywhere in its swing, and a thigh that is not where it is drawn just now is no reason that a round under the knee he sees should kill.
 */
export function roundMeets(seen: Seen, eye: Spot, way: Spot, reach: number): Met | null {
  const { at, yaw, scale, bars } = bodyOf(seen, eye)
  const [sin, cos] = [exact.sin(yaw), exact.cos(yaw)]
  // The eye and the way in the body's own frame, its front +Z, at scale 1.
  const own = (x: number, y: number, z: number): readonly [number, number, number] => [(x * cos - z * sin) / scale, y / scale, (x * sin + z * cos) / scale]
  const o = own(eye.x - at.x, eye.y - at.y, eye.z - at.z)
  const u = own(way.x, way.y, way.z)
  let best: Met | null = null, first = 0
  for (const bar of bars) {
    // Across, the frame is drawn in until the bar is round; lines stay lines.
    const f = bar.flat
    const [ux, uy, uz] = [u[0] / f, u[1], u[2]]
    const [px, py, pz] = [bar.a[0] / f - o[0] / f, bar.a[1] - o[1], bar.a[2] - o[2]]
    const [dx, dy, dz] = [(bar.b[0] - bar.a[0]) / f, bar.b[1] - bar.a[1], bar.b[2] - bar.a[2]]
    const [uu, dd, ud, up, dp] = [ux * ux + uy * uy + uz * uz, dx * dx + dy * dy + dz * dz, ux * dx + uy * dy + uz * dz, ux * px + uy * py + uz * pz, dx * px + dy * py + dz * pz]
    const near = uu * dd - ud * ud
    const t = Math.max(0, Math.min(1, near > 1e-12 ? (ud * up - uu * dp) / near : 0))
    const s = Math.max(0, (up + t * ud) / uu)
    const gap = exact.hypot(px + dx * t - ux * s, py + dy * t - uy * s, pz + dz * t - uz * s)
    const radius = bar.ra + (bar.rb - bar.ra) * t + SLACK / scale
    if (gap > radius) continue
    const metres = Math.max(0, s - Math.sqrt((radius * radius - gap * gap) / uu)), part = bar.part ?? 'trunk'
    const rank = bar.thigh === true ? 0 : part === 'trunk' ? 2 : 1
    if (metres < reach && (best === null || rank > first || (rank === first && metres < best.metres))) [best, first] = [{ metres, part }, rank]
  }
  return best
}
