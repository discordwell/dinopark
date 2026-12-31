/**
 * R385: his last two seconds as he sees them, from the last picture he had, who took him and where he lies (breach/taken.ts): he goes over on
 * his back, the sky, and then what did it, over him, in its own way. A function of the time since the blow and nothing else, so that a
 * picture of any moment of it can be made again. The hands go with him: the gun is gone, and his empty hand comes up against it.
 */
import type { CameraView, EntityView, FirstPersonView, OverView, TakenView, Vec3 } from '../../contract/view.ts'
import { FOOT_ON_HIM, OVER_HIM, TAKEN, type OverAt } from '../data/taken.ts'
import * as exact from '../geom/exactMath.ts'

const { lies: L, fall: F, sky: S, hand: H, seat: SEAT, teeth: TEETH } = TAKEN
const clamp = (x: number): number => Math.min(1, Math.max(0, x))
const smooth = (x: number): number => { const t = clamp(x); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, k: number): number => a + (b - a) * k
const wrap = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))
const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => v3(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k)
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z
const long = (a: Vec3): number => Math.sqrt(dot(a, a))
const unit = (a: Vec3): Vec3 => { const l = long(a); return l < 1e-9 ? v3(0, 0, 1) : v3(a.x / l, a.y / l, a.z / l) }
const cross = (a: Vec3, b: Vec3): Vec3 => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)

/** The path's place at `t`, eased from each of its marks to the next. */
function along(path: readonly OverAt[], t: number): Omit<OverAt, 't'> {
  const i = Math.max(1, path.findIndex((p) => p.t >= t)), [a, b] = t >= path.at(-1)!.t ? [path.at(-1)!, path.at(-1)!] : [path[i - 1]!, path[i]!]
  // The last of it is a fall upon him: slow to begin and not to end.
  const share = b.t === a.t ? 1 : clamp((t - a.t) / (b.t - a.t)), k = b === path.at(-1) ? share * share : smooth(share)
  const at = (key: Exclude<keyof OverAt, 't'>): number => mix(a[key], b[key], k)
  return { out: at('out'), up: at('up'), side: at('side'), bend: at('bend'), face: at('face'), gape: at('gape'), cock: at('cock') }
}

/** Where his eye is and how it is turned `t` seconds after the blow; `at`: what it is on, once he sees it. */
function eyeAt(from: CameraView, taken: TakenView, t: number, at: Vec3): CameraView {
  const k = clamp(t / F.seconds), down = taken.seat ? from.at.y - SEAT.down : taken.head.y + L.eye
  // Back at once and slower, down as a thing falls; then once more up, and lying.
  const back = 1 - (1 - k) * (1 - k), knock = t < F.seconds ? 0 : clamp((t - F.seconds) / F.knockSeconds)
  const eye = v3(mix(from.at.x, taken.head.x, back), mix(from.at.y, down, k * k) + F.knock * 4 * knock * (1 - knock), mix(from.at.z, taken.head.z, back))
  const to = plus(at, eye, -1), flat = exact.hypot2(to.x, to.z)
  const faces = flat < 1e-6 ? taken.toFeet : exact.atan2(to.x, to.z), yaw1 = wrap(faces + Math.PI), pitch1 = Math.min(1.45, exact.atan2(to.y, flat))
  const turn = smooth(t / S.at), over = smooth((t - S.at) / (S.by - S.at))
  const pitch = t < S.at ? mix(from.pitch, S.pitch, turn) : mix(S.pitch, pitch1, over)
  // Its side of him is where his head rolls to; a blow from behind has him over on it.
  const round = wrap(yaw1 - from.yaw), roll = F.roll * (round < 0 ? -1 : 1) * exact.sin(Math.PI * clamp(t / S.by)) + 0.05 * (round < 0 ? -1 : 1) * over
  return { ...from, at: eye, yaw: from.yaw + round * smooth(t / (S.at + 0.12)), pitch, roll, hitSecondsAgo: null }
}

/** How it holds its head where the eye it looks with is at `at`, `face` 0 its one eye on `you` to 1 its nose. */
function headAt(at: Vec3, you: Vec3, crownTo: Vec3, side: -1 | 1, face: number, cock: number, gape: number, bend: number): OverView {
  const d = unit(plus(you, at, -1))
  // Square to its look, the way the top of its head goes; laid over by `cock` about the look.
  const up0 = unit(plus(crownTo, d, -dot(crownTo, d))), r0 = cross(up0, d), [s, c] = [exact.sin(cock), exact.cos(cock)]
  const up = plus(v3(up0.x * c, up0.y * c, up0.z * c), r0, s), right = cross(up, d)
  // With one eye on him its nose is a right angle and less off its look, to the side its other eye is on (its own left is +x of a head whose nose is +z).
  const off = mix(side * -1.08, 0, smooth(face)), nose = unit(plus(v3(d.x * exact.cos(off), d.y * exact.cos(off), d.z * exact.cos(off)), right, exact.sin(off)))
  return { eye: at, side: face > 0.5 ? 0 : side, nose, crown: up, gape, bend }
}

/** The one that took him, over him, `t` seconds after the blow. */
function overHim(e: EntityView, taken: TakenView, you: Vec3, t: number): { readonly e: EntityView; readonly at: Vec3 } {
  const u = v3(exact.sin(taken.toFeet), 0, exact.cos(taken.toFeet)), aside = v3(u.z, 0, -u.x), high = v3(0, 1, 0), facing = wrap(taken.toFeet + Math.PI)
  const lies = v3(taken.head.x, taken.seat ? you.y : taken.head.y + L.eye, taken.head.z)
  const stand = (metres: number, y = taken.stands): Vec3 => ({ ...plus(taken.head, u, metres), y })
  const own = { ...e, facing, clip: 'idle' as const, clipTime: e.clipTime + t }
  delete (own as { lies?: number }).lies
  if (taken.way === 'great') {
    const kind = e.asset === 'animal.apex' ? 'tyrannosaurus' : (e.asset.slice('animal.'.length) as Exclude<keyof typeof FOOT_ON_HIM.kinds, 'tyrannosaurus'>)
    const of = FOOT_ON_HIM.kinds[kind] ?? FOOT_ON_HIM.kinds.triceratops, path = FOOT_ON_HIM.path, i = Math.max(1, path.findIndex((p) => p.t >= t)), last = t >= path.at(-1)!.t
    const [a, b] = last ? [path.at(-1)!, path.at(-1)!] : [path[i - 1]!, path[i]!], share = last ? 1 : clamp((t - a.t) / (b.t - a.t)), k = b === path.at(-1) ? share * share : smooth(share)
    const foot = { at: { ...plus(taken.head, u, FOOT_ON_HIM.onto), y: taken.head.y }, up: of.lift * mix(a.up, b.up, k), out: mix(a.out, b.out, k), rears: of.rears * mix(a.rears, b.rears, k) }
    // It looks down at him over it.
    const hips = mix(of.far, of.near, mix(a.near, b.near, k)), [ahead, tall] = of.head, face = plus(plus(lies, u, Math.max(0.2, hips - ahead)), high, tall)
    const over = { ...headAt(face, lies, v3(-u.x, 0, -u.z), 1, 1, 0, 0.12, 0), foot }
    // Its face first, and then the foot between him and that.
    const sole = plus(plus(lies, u, 0.45), high, Math.max(0.9, foot.up)), on = 0.75 * foot.out
    return { e: { ...own, at: stand(hips), over }, at: v3(mix(face.x, sole.x, on), mix(face.y, sole.y, on), mix(face.z, sole.z, on)) }
  }
  const of = OVER_HIM[taken.way], small = e.asset === 'animal.compy', size = small ? 0.34 : 1, p = along(of.path, t)
  const side = e.key.length % 2 === 0 ? 1 : -1
  // Its head comes from the side its body is on: from the other its neck crossed before its own face.
  const place = plus(plus(plus(lies, u, p.out * size), high, p.up * size), aside, -side * p.side * size)
  // The top of its head is away from its own feet: it bends over him from there.
  const over = headAt(place, lies, plus(v3(-u.x, 0, -u.z), high, 0.15), side, p.face, p.cock * side, p.gape, p.bend)
  // A step round to the side the back of its head is on: so its neck is seen to come to it, and is not hidden behind it (look from outside, version 336: "hangs on black sky with no neck").
  const [eyes, faces] = OVER_HIM.round, round = -side * mix(eyes, faces, smooth(p.face)), from = plus(v3(u.x * exact.cos(round), 0, u.z * exact.cos(round)), aside, exact.sin(round))
  // One no taller than a hand stands on him.
  return { e: { ...own, at: { ...plus(taken.head, from, of.stands * size), y: taken.stands + (small ? 0.2 : 0) }, facing: exact.atan2(-from.x, -from.z), over }, at: place }
}

/** Of the others none runs on where it stands: they stop, and look on. */
const GOING = /^(run|walk|charge|leap|attack|limp|limpRun|pace)$/

/** The picture `t` seconds after the blow, from the last one he had. */
export function takenView(from: FirstPersonView, taken: TakenView, since: number): FirstPersonView {
  const t = taken.teeth === true && since > TEETH.from ? TEETH.from + TEETH.share * (since - TEETH.from) : since
  const had = from.entities.find((e) => e.key === taken.by)
  if (had === undefined) return from
  const start = taken.way === 'great' ? F.seconds : OVER_HIM[taken.way].from
  const lies = v3(taken.head.x, taken.seat ? from.camera.at.y - SEAT.down : taken.head.y + L.eye, taken.head.z)
  const over = overHim(had, taken, lies, Math.max(t, start))
  const camera = eyeAt(from.camera, taken, t, over.at)
  // No blood: the red at the edges of a wound goes with the blow, and leaves the picture to what stands over him.
  const { hurt: _hurt, struck: _struck, flights: _flights, breathing: _breathing, ...rest } = from
  const others = (e: EntityView): EntityView => (e.asset.startsWith('animal.') && e.clip !== null && GOING.test(e.clip) ? { ...e, clip: 'idle' } : e.clip === null ? e : { ...e, clipTime: e.clipTime + t })
  const prowls = from.prowls === undefined ? undefined : Object.fromEntries(Object.entries(from.prowls).filter(([key]) => key !== taken.by))
  return {
    ...rest,
    ...(prowls === undefined ? {} : { prowls }),
    camera,
    entities: from.entities.map((e) => (e.key !== taken.by ? others(e) : t < start ? { ...e, clipTime: e.clipTime + t } : over.e)),
    ...(from.hands === undefined ? {} : { hands: handsAt(from.hands, taken, over.e, t) }),
  }
}

/** The gun goes out of his hand as he goes over; the other comes up, open, against what is over him, and holds nothing off. */
function handsAt(hands: NonNullable<FirstPersonView['hands']>, taken: TakenView, e: EntityView, t: number): NonNullable<FirstPersonView['hands']> {
  const { wheel: _wheel, flew: _flew, lamp, ...kept } = hands
  const o = e.over, up = t >= H.up && t < H.gone && o !== undefined && taken.way !== 'great'
  // Under its jaw, a hand's breadth from it.
  const at = o === undefined ? null : plus(plus(o.eye, o.crown, -0.2), o.nose, 0.12)
  return {
    ...kept,
    ...(lamp === undefined ? {} : { lamp: { ...lamp, asks: false } }),
    raised: 0, open: 0, loading: null, magazine: null, took: null, binding: null, shot: null,
    drawn: t < H.drops ? hands.drawn : 0,
    // Flat against its throat, the fingers up.
    reach: up && at !== null ? { grip: 'push', at, done: null, strain: 1 } : null,
    seconds: hands.seconds + t,
  }
}
