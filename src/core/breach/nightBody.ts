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
import type { Does } from '../../contract/prowl.ts'
import type { EntityView } from '../../contract/view.ts'
import { REACH, TRUCE } from '../data/animals.ts'
import { COMPANION } from '../data/breach.ts'
import { BODY_ROOM, EYES, NOTICE } from '../data/look.ts'
import { ASLEEP, FRAMES, HOLDS, LARGE_BODIES, SKULLS, type Frame, type Hold, type HoldName, type LargeBody, type Ring } from '../data/nightBodies.ts'
import * as exact from '../geom/exactMath.ts'
import type { Spot } from '../geom/vec2.ts'

/** What an animal of a prowling pair does (FirstPersonView.prowls). */
export type NightDoes = Does | 'comes'

const DOING: Readonly<Partial<Record<NightDoes, HoldName>>> = { walks: 'walk', goes: 'track', listens: 'look', looks: 'stare', sniffs: 'scent', guards: 'guard' }

/** How a two-legged one holds itself: by what its pair has it do, where that is not told by its clip; else by its clip. */
export function holdOf(e: Pick<EntityView, 'clip'>, looks: boolean, does: NightDoes | undefined): HoldName {
  const doing = does === undefined ? undefined : DOING[does]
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

// ---------------------------------------------------------------- where it is drawn

/** Clips in which an animal facing you is warning you or coming for you (src/game/fp/actors.ts says why they are drawn back). */
export const TOWARD_YOU: ReadonlySet<string> = new Set(['warn', 'attack', 'leap', 'charge', 'run'])

/** Whether an animal at `e` faces `you` within EYES.facingDegrees (its own place: on top of you it does). */
export function facesYou(e: Pick<EntityView, 'at' | 'facing'>, you: { readonly x: number; readonly z: number }): boolean {
  const to = { x: you.x - e.at.x, z: you.z - e.at.z }
  const gap = exact.hypot2(to.x, to.z)
  return gap < 1e-6 || (exact.sin(e.facing) * to.x + exact.cos(e.facing) * to.z) / gap >= exact.cos((EYES.facingDegrees * Math.PI) / 180)
}

/** How far a long muzzle reaches ahead of the pelvis at contact, by kind, metres. */
const RELIEF: Readonly<Partial<Record<AssetName, number>>> = { 'animal.velociraptor': 1.26, 'animal.dilophosaurus': 2.95, 'animal.triceratops': 3.92, 'animal.apex': 6.3, 'animal.diplodocus': 3.85 }

/** How far back along its own way one that comes for you is drawn, `gap` metres from you, at scale 1: the rules measure from its pelvis, and its mouth is kept on the near side of your eye. */
export function stoodBack(asset: AssetName, gap: number): number {
  const contact = asset === 'animal.diplodocus' ? TRUCE.blunderMetres : asset === 'animal.apex' || asset === 'animal.triceratops' ? REACH.largeMetres : REACH.fodderMetres
  const start = COMPANION.shadowMetres
  return (RELIEF[asset] ?? 0) * Math.min(1, Math.max(0, (start - gap) / (start - contact)))
}

/** Where an animal whose box the eye stands in is drawn: moved straight away from the eye until that is outside it (BODY_ROOM). `at` where the eye is outside already. */
export function gaveGround(e: Pick<EntityView, 'asset' | 'at' | 'scale'>, at: { readonly x: number; readonly z: number }, yaw: number, eye: Spot): { readonly x: number; readonly z: number } {
  const [w, h, l] = assetSpec(e.asset).size
  const m = BODY_ROOM.marginMetres
  const hx = (w * e.scale) / 2 + m
  const hz = (l * e.scale) / 2 + m
  if (eye.y - e.at.y > h * e.scale + m) return at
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

/** The leap: its hips this much higher and its feet this much under them and ahead, shares of the hip's height (pose.ts: it goes flat, at the height of your chest). */
const LEAP = { up: 0.36, under: 0.48, ahead: 0.3 } as const
/** A foot's swing to either side of its place, shares of the hip's height, by how it goes. */
const SWING: Readonly<Partial<Record<HoldName, number>>> = { walk: 0.24, track: 0.26, run: 0.36 }
/** The head bent down to the ground, over it by this share of the hip's height (over 0.88, pose.ts `bent`). */
const BENT: Readonly<Partial<Record<HoldName, number>>> = { feed: 0.2, scent: 0.17, guard: 0.62 }
/** How far down its skull points where it does not look at you, radians. */
const DOWN: Readonly<Partial<Record<HoldName, number>>> = { feed: 0.95, scent: 1.05, guard: 0.8, track: 0.42, call: -0.62 }

/** One two-legged kind as `name` holds it, at scale 1; `gaze`: its skull's turn across and down, from its own way ahead, where it is on you. */
function standing(kind: keyof typeof FRAMES, name: HoldName, gaze: { readonly across: number; readonly down: number } | null): Bar[] {
  const frame: Frame = FRAMES[kind]
  const H: Hold = frame.holds?.[name] ?? HOLDS[name]
  const { spine, at } = frame
  const k = frame.hip / 0.88
  const bind = at.map((i, n): Yz => (n === at.length - 1 ? frame.hinge : placeOn(spine, i)))
  const [t4, t3, t2, t1, pelvis, chest, neck1, neck2, head] = bind as [Yz, Yz, Yz, Yz, Yz, Yz, Yz, Yz, Yz]
  const hip: Yz = [frame.hip * H.h + (name === 'spring' ? LEAP.up * frame.hip : 0), H.lean * k]
  const back = H.pitch
  const upper = 1.35 * back - 0.02
  const chestAt = plus(hip, turned(minus(chest, pelvis), back))
  const root = plus(chestAt, turned(minus(neck1, chest), upper))
  // The skull's hinge, and the neck from the shoulders to it, bowed up and back.
  const bent = BENT[name]
  let nape: Yz = bent === undefined ? [hip[0] + frame.hinge[0] + H.up * k - 0.25 * k * back, hip[1] + frame.hinge[1] + H.ahead * k] : [bent * k, hip[1] + frame.hinge[1] * 0.92]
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
    const p = H.tail + 0.05 - 0.02 * i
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
  const bars = tube(posed)
  // The skull. What studies you turns one eye on you and then the other, half a turn off to either side: short, and thick enough for both.
  const S = SKULLS[kind]
  const studies = gaze !== null && (name === 'warn' || name === 'look' || name === 'coil')
  const [across, down] = gaze === null ? [0, DOWN[name] ?? 0.06] : [gaze.across, gaze.down]
  const reach = S.reach * (studies ? 0.72 : 0.9)
  const [cd, sd] = [exact.cos(down), exact.sin(down)]
  bars.push({ a: [0, nape[0] + S.up, nape[1]], b: [exact.sin(across) * cd * reach, nape[0] + S.up - sd * reach, nape[1] + exact.cos(across) * cd * reach], ra: S.high, rb: S.high * 0.8, flat: (S.wide / S.high) * (studies ? 1.5 : 1) })
  // The legs, from the hip to where each foot is.
  const { thigh, shin, meta, toes, thick } = frame.leg
  const swing = (SWING[name] ?? 0) * frame.hip
  for (const side of [1, -1]) {
    const x = side * frame.hipX
    const socket = plus(hip, turned([-0.03 * k, 0], back))
    const rest = H.lean * k + 0.05 * k
    const feet: Yz[] = name === 'spring' ? [[hip[0] - LEAP.under * frame.hip, hip[1] + LEAP.ahead * frame.hip]] : swing > 0 ? [[0, rest + swing], [0, rest - swing]] : [[0, rest + (side > 0 ? 0.13 : -0.07) * k]]
    for (const toe of feet) {
      const heel = name === 'spring' ? 0.9 : 0.52 + 0.5 * (1 - H.h)
      let ankle: Yz = [toe[0] + exact.cos(heel) * meta + 0.02 * k, toe[1] - exact.sin(heel) * meta]
      const gap = minus(ankle, socket)
      const most = (thigh + shin) * 0.985
      if (longOf(gap) > most) ankle = [socket[0] + (gap[0] * most) / longOf(gap), socket[1] + (gap[1] * most) / longOf(gap)]
      const knee = kneeOf(socket, ankle, thigh, shin)
      bars.push(
        { a: [x, socket[0], socket[1]], b: [x, knee[0], knee[1]], ra: 1.15 * thick, rb: 0.5 * thick, flat: 0.6 },
        { a: [x, knee[0], knee[1]], b: [x, ankle[0], ankle[1]], ra: 0.5 * thick, rb: 0.3 * thick, flat: 0.8 },
        { a: [x, ankle[0], ankle[1]], b: [x, toe[0] + 0.1 * thick, toe[1]], ra: 0.25 * thick, rb: 0.22 * thick, flat: 1 },
        { a: [x, toe[0] + 0.1 * thick, toe[1]], b: [x, toe[0] + 0.05 * thick, toe[1] + toes], ra: 0.25 * thick, rb: 0.1 * thick, flat: 1.8 },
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

// ---------------------------------------------------------------- the round

/** An animal as the picture has it this tick (src/core/view/firstPersonView.ts drawnActor). */
export interface Seen { readonly e: EntityView; readonly looks: boolean; readonly does?: NightDoes | undefined }

const KIND: Readonly<Partial<Record<AssetName, keyof typeof FRAMES>>> = { 'animal.velociraptor': 'velociraptor', 'animal.dilophosaurus': 'dilophosaurus', 'animal.gallimimus': 'gallimimus', 'animal.compy': 'compy' }
const PACK: ReadonlySet<AssetName> = new Set(['animal.velociraptor', 'animal.dilophosaurus', 'animal.compy'])
/** Metres more all round, for a sight that is held by a hand. */
const SLACK = 0.04

/** Where, how turned and how large the body of `seen` is drawn for an eye at `eye`, and its bars. */
export function bodyOf({ e, looks, does }: Seen, eye: Spot): { readonly at: Spot; readonly yaw: number; readonly scale: number; readonly bars: readonly Bar[] } {
  const kind = KIND[e.asset]
  const to = { x: eye.x - e.at.x, z: eye.z - e.at.z }
  const gap = exact.hypot2(to.x, to.z)
  const prowls = does !== undefined && does !== 'comes'
  // Standing about near you, it has turned its body to you (NOTICE).
  const yaw = !prowls && PACK.has(e.asset) && (e.clip === 'idle' || e.clip === 'watch') && gap <= NOTICE.metres ? exact.atan2(to.x, to.z) : e.facing
  let at: { readonly x: number; readonly z: number } = e.at
  if (!prowls && e.clip !== null && TOWARD_YOU.has(e.clip) && facesYou(e, eye)) {
    const back = stoodBack(e.asset, gap) * e.scale
    at = { x: e.at.x - exact.sin(yaw) * back, z: e.at.z - exact.cos(yaw) * back }
  } else at = gaveGround(e, at, yaw, eye)
  const place: Spot = { ...at, y: e.at.y }
  if (kind === undefined) {
    const large = LARGE_BODIES[e.asset]
    const body = large === undefined ? undefined : (e.clip === null ? undefined : large[e.clip]) ?? large.idle
    return { at: place, yaw, scale: e.scale, bars: body === undefined ? [] : largeBars(body) }
  }
  const scale = e.scale * FRAMES[kind].grow
  const asleep = e.clip === 'sleep' ? ASLEEP[kind] : undefined
  if (asleep !== undefined) return { at: place, yaw, scale, bars: largeBars(asleep) }
  const name = holdOf(e, looks, does)
  const frame: Frame = FRAMES[kind]
  const aims = looks || (frame.gentle !== true && (name === 'warn' || name === 'coil' || name === 'spring'))
  const head = e.at.y + frame.hip * scale
  const gaze = !aims ? null : {
    across: Math.max(-2, Math.min(2, wrap(exact.atan2(eye.x - at.x, eye.z - at.z) - yaw))),
    down: -Math.max(-0.7, Math.min(0.8, exact.atan2(eye.y - 0.12 - head, Math.max(0.3, exact.hypot2(eye.x - at.x, eye.z - at.z))))),
  }
  return { at: place, yaw, scale, bars: standing(kind, name, gaze) }
}

const wrap = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))

/** The middle of its trunk as it is drawn: where a hand puts the sight. */
export function middleOf(seen: Seen, eye: Spot): Spot {
  const { at, yaw, scale, bars } = bodyOf(seen, eye)
  const thickest = bars.reduce((a, b) => (b.ra + b.rb > a.ra + a.rb ? b : a))
  const [x, y, z] = [0, 1, 2].map((i) => ((thickest.a[i]! + thickest.b[i]!) / 2) * scale) as [number, number, number]
  const [sin, cos] = [exact.sin(yaw), exact.cos(yaw)]
  return { x: at.x + x * cos + z * sin, y: at.y + y, z: at.z - x * sin + z * cos }
}

/**
 * How far along its line (metres from the eye) a round flown along `way`, a step of length 1, meets the body of `seen`; null where
 * it passes it, or meets it no nearer than `reach`.
 */
export function roundMeets(seen: Seen, eye: Spot, way: Spot, reach: number): number | null {
  const { at, yaw, scale, bars } = bodyOf(seen, eye)
  const [sin, cos] = [exact.sin(yaw), exact.cos(yaw)]
  // The eye and the way in the body's own frame, its front +Z, at scale 1.
  const own = (x: number, y: number, z: number): readonly [number, number, number] => [(x * cos - z * sin) / scale, y / scale, (x * sin + z * cos) / scale]
  const o = own(eye.x - at.x, eye.y - at.y, eye.z - at.z)
  const u = own(way.x, way.y, way.z)
  let best: number | null = null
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
    const met = Math.max(0, s - Math.sqrt((radius * radius - gap * gap) / uu))
    if (met < reach && (best === null || met < best)) best = met
  }
  return best
}
