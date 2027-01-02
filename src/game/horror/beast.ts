/**
 * The night's large plant-eaters (R265, notes/design/round-13/night-face.md): one skin from the nape to the tail's end over a
 * chain of bones, on four legs, its head and whatever it carries (plates, a shield, horns) in the same skin. The day's rig is
 * the puppeteer as it is for the hunters (pose.ts): it says where the animal is, what it is doing and where its head is. What
 * is said here is how that looks on five tonnes standing in the rain:
 * - the back hangs low between bent legs and comes down on each foot as it takes the weight;
 * - a foot stays where it fell until the body has gone over it, and two at most are off the ground as it walks;
 * - the head is carried low and does not nod; now and then it stops, and listens. Near you it turns one eye on you and keeps
 *   it there, and that is all it does;
 * - threats, charges, falls and stuns keep the day's own timing and lie of the body (`follow`).
 * Lengths are metres in the animal's own frame at scale 1, its hips over the origin, its front +Z. Everything is a function of
 * what it is given and the frame's clock.
 */
import * as T from 'three'
import { PART, allOver } from '../../assets/looks/brochure/bodies/markings.ts'
import type { EntityView } from '../../contract/view.ts'
import type { Look as Traits } from '../../core/data/genes.ts'
import { Cutter, ringAt, skinSpine, type Body, type Ring, type Section, type Tone } from './body.ts'
import { filled, grow, liesOf, type Own } from './own.ts'
import { joint, limb } from './limbs.ts'
import { headOver, seedOf } from './pose.ts'

export interface Beast {
  /** Its hips' height standing, which the cut's heights are from. */
  readonly hip: number
  readonly spine: readonly Ring[]
  /** Bones along the tail and along the neck; between them the pelvis and the chest, after them the head. */
  readonly tail: number
  readonly neck: number
  /** Which ring each bone of the back sits at, tail's end first (may fall between two). */
  readonly at: readonly number[]
  readonly section: Section
  /** Where the skull hinges on the nape. */
  readonly hinge: readonly [y: number, z: number]
  readonly rear: BeastLeg
  readonly front: BeastLeg
  /** A ring with none of its kind's own bars on it. */
  readonly even: number
  /** The skin's colours: ring by ring and corner by corner. */
  readonly tone: (ring: number, corner: number) => Tone
  readonly shank: Tone
  /** What a lamp finds on it besides its hide, where nobody painted it. */
  readonly markInk: number
  /** Its head, and whatever stands on it. */
  readonly cut: (c: Cutter, bone: { readonly head: number; readonly back: (z: number) => readonly (readonly [number, number])[] }, look?: Traits) => void
  /** Where it carries its head, from its hips: at rest, as it goes, down at its food, and up when it listens. */
  readonly head: { readonly rest: Carry; readonly walk: Carry; readonly feed: Carry; readonly up: Carry }
  /** R433: the end of its muzzle from the skull's hinge. */
  readonly mouth: readonly [y: number, z: number]
  /** Its neck and tail go joint by joint as the day's rig bends them, where that has joints (`userData.joints`). */
  readonly jointed?: true
}
export interface BeastLeg { readonly x: number; readonly y: number; readonly z: number; readonly width: number }
type Carry = readonly [y: number, z: number, down: number]

export const beastBones = (b: Beast) => {
  const spine = b.tail + 2 + b.neck + 1
  return { pelvis: b.tail, chest: b.tail + 1, neck: b.tail + 2, head: spine - 1, legs: spine, count: spine + 12 }
}

export function cutBeast(of: Beast, own?: Own): Body<Beast> {
  const c = new Cutter()
  const build = own ? filled(of, own.look, own.kind) : of
  if (own) c.lies = liesOf(own.kind, build, null)
  const B = beastBones(build)
  const bones = Array.from({ length: B.head + 1 }, (_, i) => i)
  // Under a marking all over it its own bars are left out: two patterns are none.
  const even = own !== undefined && allOver(own.look) !== null
  skinSpine(c, build.spine, build.at, bones, build.section, even ? (_, j) => build.tone(build.even, j) : build.tone)
  const bind = Array.from({ length: B.count }, () => new T.Vector3())
  bones.forEach((bone) => {
    const [z, y] = ringAt(build.spine, build.at[bone]!)
    bind[bone]!.set(0, y, z)
  })
  bind[B.head]!.set(0, build.hinge[0], build.hinge[1])
  // The legs are drawn from the hip down, in lengths of their own: a haunch that goes up into the flank, a knee, a foot like a post.
  c.part = PART.limb
  for (const [k, leg] of [[0, build.rear], [2, build.front]] as const)
    for (const side of [0, 1]) {
      const bone = B.legs + 3 * (k + side)
      const { a, b, sole } = lengths(leg)
      const w = leg.width
      const back = k === 0
      const dark: Tone = [build.shank[0] * 0.62, build.shank[1] * 0.62, build.shank[2] * 0.62]
      c.limb(bone, [
        [-0.24 * a, back ? 0.02 : -0.02, 0.28 * w, 0.62 * w],
        [0.12 * a, back ? 0.08 * w : 0, 0.76 * w, (back ? 1.3 : 1.06) * w],
        [0.55 * a, back ? 0.1 * w : -0.06 * w, 0.74 * w, (back ? 1.08 : 0.94) * w],
        [1.02 * a, back ? 0.1 * w : -0.1 * w, 0.56 * w, 0.66 * w],
      ], 0, 7, [build.shank, build.shank, build.shank, dark])
      c.limb(bone + 1, [
        [-0.08 * b, back ? 0.06 * w : -0.08 * w, 0.58 * w, 0.7 * w],
        [0.3 * b, 0, 0.6 * w, 0.68 * w],
        [0.8 * b, 0, 0.5 * w, 0.54 * w],
        [1.04 * b, 0, 0.54 * w, 0.58 * w],
      ], 0, 7, [build.shank, build.shank, dark, dark])
      // The foot stands on its own bone at the ground, +Y up it.
      c.part = PART.foot
      const mud: Tone = [0.12, 0.11, 0.095]
      const ring = (y: number, rx: number, rz: number, z: number, tone: Tone) => Array.from({ length: 8 }, (_, i) => {
        const t = (i / 8) * Math.PI * 2
        return c.vertex([rx * Math.sin(t), y, z + rz * Math.cos(t)], [[bone + 2, 1]], tone)
      })
      const rows = [ring(1.12 * sole, 0.54 * w, 0.6 * w, 0, dark), ring(0.3 * sole, 0.68 * w, 0.8 * w, 0.08 * w, dark), ring(0, 0.74 * w, 0.9 * w, 0.12 * w, mud)]
      c.tube(3, 8, (i, j) => rows[i]![j]!)
      if (!back) {
        // R385: what is under a forefoot, for him it comes down on: a worn round sole, paler than its rim, and the nails round its front.
        const on: (readonly [number, number])[] = [[bone + 2, 1]], N = 9, worn: Tone = [0.25, 0.225, 0.185]
        const middle = c.vertex([0, -0.035, 0.06 * w], on, [0.19, 0.17, 0.14])
        const edge = Array.from({ length: N }, (_, i) => { const t = (i / N) * Math.PI * 2 + 0.2, r = 0.8 + 0.06 * ((i * 5) % 3); return c.vertex([r * 0.7 * w * Math.sin(t), -0.012, 0.12 * w + r * 0.86 * w * Math.cos(t)], on, worn) })
        for (let i = 0; i < N; i++) c.sheet(middle, edge[i]!, edge[(i + 1) % N]!)
        for (const n of [-1, 0, 1]) {
          const nail: Tone = [0.5, 0.46, 0.36], x = n * 0.44 * w, z = (0.94 - 0.2 * n * n) * w
          c.sheet(c.vertex([x - 0.17 * w, -0.014, z - 0.02 * w], on, nail), c.vertex([x + 0.17 * w, -0.014, z - 0.02 * w], on, nail), c.vertex([x + n * 0.05 * w, -0.02, z + 0.24 * w], on, nail))
        }
      }
      for (const n of [-1, 0, 1]) c.blade([[bone + 2, 1]], [n * 0.36 * w, 0.2 * sole, (0.86 - 0.1 * n * n) * w], [n * 0.42 * w, 0.01, (1.16 - 0.16 * n * n) * w], [0.13 * w, 0, 0], [0.26, 0.24, 0.19])
      c.part = PART.limb
    }
  c.part = PART.bare
  const back = (z: number): (readonly [number, number])[] => {
    // The two bones of the back a place over `z` moves with.
    for (let i = B.chest; i > 0; i--) if (z >= bind[i - 1]!.z || i === 1) {
      const t = Math.min(1, Math.max(0, (z - bind[i - 1]!.z) / (bind[i]!.z - bind[i - 1]!.z)))
      return [[i - 1, 1 - t], [i, t]]
    }
    return [[B.pelvis, 1]]
  }
  build.cut(c, { head: B.head, back }, own?.look)
  if (own) grow(c, own, build, bones, B.head)
  return { build, geometry: c.geometry(), bind }
}

/** Upper leg, lower leg and the height of the foot, from the day's own rig (herbivores.ts), whose reach these keep. */
export const lengths = (leg: BeastLeg) => {
  const sole = 0.83 * leg.width
  const span = leg.y - sole
  return { sole, a: 0.55 * span, b: 0.52 * span }
}

/** What the day's rig shows this frame, in the root's own frame. */
export interface BeastPuppet {
  readonly hip: T.Vector3
  readonly trunk: T.Quaternion
  readonly head: T.Vector3
  readonly skull: T.Quaternion
  readonly tail: T.Quaternion
  /** The left and right hind, then the left and right fore, as the day's rig counts them (its left is -X). */
  readonly feet: readonly { readonly at: T.Vector3; readonly turn: T.Quaternion }[]
  /** The day's own joints of a neck and a tail that have them, root first, in the root's frame. */
  readonly neckJoints: readonly T.Matrix4[] | null
  readonly tailJoints: readonly T.Matrix4[] | null
}

interface Hoof { readonly at: T.Vector3; yaw: number; readonly from: T.Vector3; readonly to: T.Vector3; fromYaw: number; toYaw: number; t: number; seconds: number; swinging: boolean; lift: number }
const hoof = (): Hoof => ({ at: new T.Vector3(), yaw: 0, from: new T.Vector3(), to: new T.Vector3(), fromYaw: 0, toYaw: 0, t: 1, seconds: 0.6, swinging: false, lift: 0 })

export interface Carried {
  last: number
  readonly seed: number
  readonly pos: T.Vector3
  yaw: number
  readonly velocity: T.Vector3
  turn: number
  follow: number
  readonly hooves: readonly Hoof[]
  /** The head as it is held in the world, and how it is turned. */
  readonly head: T.Vector3
  readonly skull: T.Quaternion
  /** 0 down at rest to 1 up and listening; 0 to 1 its eye on you. */
  up: number
  eyed: number
  /** The side its near eye is on, kept until you are well round to the other. */
  side: number
  feeding: number
  drop: number
  readonly sway: [number, number]
  readonly lag: number[]
  hit: { at: number; side: number } | null
}
export const carriedFor = (key: string): Carried => ({
  last: -1, seed: seedOf(key), pos: new T.Vector3(), yaw: 0, velocity: new T.Vector3(), turn: 0, follow: 0, hooves: [hoof(), hoof(), hoof(), hoof()], head: new T.Vector3(), skull: new T.Quaternion(),
  up: 0, eyed: 0, side: 1, feeding: 0, drop: 0, sway: [0, 0], lag: [], hit: null,
})

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x))
const smooth = (x: number): number => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const go = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt)

/** What it does of itself; every other clip is the day's own, body and feet. */
const ITS_OWN = /^(idle|walk|eat|run)$/
/** It has seen you standing this near, metres, and keeps an eye on you. */
const EYES_YOU = 13

const v = Array.from({ length: 24 }, () => new T.Vector3())
const q = Array.from({ length: 10 }, () => new T.Quaternion())
const m = new T.Matrix4()
const inverse = new T.Matrix4()
const euler = new T.Euler()
const ONE = new T.Vector3(1, 1, 1)

/** Places `bones` (matrices in the root's own frame) for this frame. `root`: where it stands in the world; `you`: the eye. */
export function poseBeast(body: Body<Beast>, bones: readonly T.Bone[], held: Carried, e: EntityView, puppet: BeastPuppet, root: T.Object3D, you: { readonly x: number; readonly y: number; readonly z: number }, now: number): void {
  const { build, bind } = body
  const B = beastBones(build)
  const h = build.hip
  const scale = root.scale.y || 1
  const yaw = root.rotation.y
  inverse.copy(root.matrixWorld).invert()
  const fresh = held.last < 0 || now - held.last > 0.6 || now < held.last || held.pos.distanceTo(root.position) > 3 * h * scale
  const dt = fresh ? 1 / 30 : now - held.last
  held.last = now
  const speedNow = v[0]!.copy(root.position).sub(held.pos).multiplyScalar(1 / Math.max(dt, 1e-3)).setY(0)
  if (fresh || dt <= 0) speedNow.set(0, 0, 0)
  held.velocity.lerp(speedNow, fresh ? 1 : go(6, dt))
  held.turn += ((fresh || dt <= 0 ? 0 : wrap(yaw - held.yaw) / Math.max(dt, 1e-3)) - held.turn) * go(5, dt)
  held.pos.copy(root.position)
  held.yaw = yaw
  const speed = held.velocity.length() / scale
  const own = e.clip === null || ITS_OWN.test(e.clip)
  held.follow = fresh ? Number(!own) : clamp(held.follow + (own ? -dt : dt) / 0.35)
  const f = smooth(held.follow)

  // ---- the feet
  const going = clamp((speed - 0.1) / 0.5)
  const running = smooth((speed / Math.sqrt(h) - 1.6) / 1.4)
  const stride = h * (0.72 + 0.42 * (speed / Math.sqrt(h)))
  const across = v[1]!.copy(held.velocity)
  if (across.lengthSq() > 1e-6) across.normalize()
  const most = running > 0.5 ? 3 : speed / Math.sqrt(h) > 0.5 ? 2 : 1
  let up = held.hooves.filter((x) => x.swinging).length
  // The one farthest behind its place goes next.
  const order = [0, 1, 2, 3].map((i) => {
    const leg = i < 2 ? build.rear : build.front
    const rest = v[2 + i]!.set((i % 2 ? 1 : -1) * leg.x * (1.04 - 0.16 * running), 0, leg.z + (1 - going) * h * (i === 1 || i === 2 ? 0.07 : -0.06)).applyMatrix4(root.matrixWorld)
    rest.y = root.position.y
    return { i, rest, off: v[6]!.copy(rest).sub(held.hooves[i]!.at).setY(0).length() / scale }
  }).sort((a, b) => b.off - a.off)
  for (const { i, rest, off } of order) {
    const ft = held.hooves[i]!
    if (fresh || off > 1.4 * h) {
      ft.at.copy(rest)
      ft.yaw = yaw
      Object.assign(ft, { swinging: false, t: 1, lift: 0 })
      if (fresh && going > 0) ft.at.addScaledVector(across, stride * scale * 0.3 * (((i * 0.26 + held.seed) % 1) - 0.5))
      continue
    }
    if (ft.swinging) {
      ft.t = Math.min(1, ft.t + dt / ft.seconds)
      if (ft.t < 0.75) {
        ft.to.copy(rest).addScaledVector(across, going * stride * scale * 0.3).addScaledVector(held.velocity, ft.seconds * (1 - ft.t))
        ft.toYaw = yaw + held.turn * ft.seconds * 0.5
      }
      const t = smooth(ft.t)
      ft.at.lerpVectors(ft.from, ft.to, t)
      ft.yaw = ft.fromYaw + wrap(ft.toYaw - ft.fromYaw) * t
      ft.lift = Math.sin(Math.PI * ft.t) ** 0.7
      if (ft.t >= 1) {
        ft.swinging = false
        ft.lift = 0
        held.drop = 1
        up--
      }
    } else if (up < most && (off > (going > 0.05 ? stride * 0.3 : 0.16 * h) || Math.abs(wrap(yaw - ft.yaw)) > 0.5)) {
      ft.swinging = true
      ft.t = 0
      ft.from.copy(ft.at)
      ft.to.copy(rest)
      ft.fromYaw = ft.yaw
      ft.toYaw = yaw
      ft.seconds = going > 0.05 ? clamp((0.27 * stride) / Math.max(speed, 0.4), 0.16, 0.75) : 0.6
      up++
    }
  }
  held.drop *= Math.exp(-dt * 5)
  // Its weight goes over to the side that stands, and forward off a hind foot.
  let side = 0
  let fore = 0
  held.hooves.forEach((x, i) => {
    side += x.lift * (i % 2 ? -1 : 1)
    fore += x.lift * (i < 2 ? 1 : -1)
  })
  const settle = Math.sin(now * 0.23 + held.seed * 20) * (1 - going)
  held.sway[0] += (side + 0.5 * settle - held.sway[0]) * go(4, dt)
  held.sway[1] += (fore - held.sway[1]) * go(4, dt)

  let shove = 0
  if (held.hit) {
    const t = now - held.hit.at
    if (t > 1.4 || t < 0) held.hit = null
    else shove = Math.exp(-t * 6) * Math.min(1, t * 22)
  }
  const hitSide = held.hit?.side ?? 1

  // ---- the back
  const breath = Math.sin(now * (running > 0.3 ? 4 : 1.05) + held.seed * 7)
  const hip = v[7]!.set(0.022 * h * held.sway[0] - 0.05 * h * shove * hitSide, h * (0.952 + 0.004 * breath - 0.018 * held.drop - 0.03 * running - 0.03 * shove), 0)
  const trunk = q[0]!.setFromEuler(euler.set(0.02 + 0.012 * held.sway[1] + 0.03 * held.feeding, clamp(held.turn * 0.08, -0.12, 0.12), -0.02 * held.sway[0] + 0.1 * shove * hitSide, 'YXZ'))
  if (f > 0) {
    hip.lerp(puppet.hip, f)
    trunk.slerp(puppet.trunk, f)
  }
  if (e.over?.foot !== undefined && e.over.foot.rears > 0) {
    // R385: up on its hind legs over him.
    trunk.premultiply(q[9]!.setFromEuler(euler.set(-e.over.foot.rears, 0, 0)))
    hip.y += 0.1 * h * Math.sin(e.over.foot.rears)
  }

  // ---- the head
  const dx = you.x - root.position.x
  const dz = you.z - root.position.z
  const metres = Math.hypot(dx, dz) / scale
  const toYou = wrap(Math.atan2(dx, dz) - yaw)
  // R381: whoever of his goes along its fence with him has its eye on him all the way.
  const sees = own && (e.key.startsWith('dear:') || (speed < 1.6 && metres < EYES_YOU)) && Math.abs(toYou) < 2.7
  held.eyed = clamp(held.eyed + (sees ? dt / 1.1 : -dt / 2.2))
  if (Math.abs(toYou) > 0.35) held.side = Math.sign(toYou)
  // Left to itself it stands with its head down, and lifts it for a while, and puts it down.
  const c = (now / 13 + held.seed * 7) % 1
  const listens = Math.max(smooth(held.eyed), running, own ? smooth((c - 0.56) / 0.06) * (1 - smooth((c - 0.86) / 0.08)) : 0)
  held.up += clamp(listens - held.up, -dt * 0.9, dt * 1.1)
  held.feeding = clamp(held.feeding + (e.clip === 'eat' ? dt / 1.2 : -dt / 0.8))
  const eating = smooth(held.feeding) * (1 - smooth(held.eyed))
  const at = v[8]!
  const { rest, walk, feed, up: raised } = build.head
  const lie = (k: 0 | 1 | 2): number => {
    let x = rest[k] + (walk[k] - rest[k]) * going
    x += (raised[k] - x) * smooth(held.up)
    return x + (feed[k] - x) * eating
  }
  // It pulls at what it eats, and chews.
  const pull = Math.max(0, Math.sin(now * 1.3 + held.seed * 9)) ** 6 * eating
  at.set(0, lie(0) + 0.05 * h * pull, lie(1) - 0.04 * h * pull)
  // It turns the near eye on you: half round, not all the way, and never past its own shoulder.
  const round = smooth(held.eyed) * clamp(toYou - held.side * 0.72, -1.05, 1.05)
  const reach = at.z - bind[B.neck]!.z
  at.x = Math.sin(round * 0.62) * reach
  at.z = bind[B.neck]!.z + Math.cos(round * 0.62) * reach
  at.x += Math.sin(now * 0.31 + held.seed * 30) * 0.1 * reach * (1 - smooth(held.eyed)) * (1 - running)
  at.applyQuaternion(trunk).add(hip)
  const skull = q[1]!.setFromEuler(euler.set(lie(2) + 0.02 * breath * eating, round, 0.05 * Math.sin(now * 0.4 + held.seed * 12) * (1 - f), 'YXZ'))
  const day = v[9]!.copy(puppet.head)
  if (f > 0) {
    at.lerp(day, f)
    skull.slerp(puppet.skull, f)
  }
  if (build.jointed) {
    // A neck of nine metres is the day's, joint by joint; only its head is held as the others' is.
    at.copy(day)
    skull.copy(puppet.skull)
  }
  // R433: its mouth at a teat, and its head goes with that; a neck of joints is swung over there whole, from its root.
  const sucks = e.over?.mouth === true
  let joints = puppet.neckJoints
  if (sucks) {
    const to = { head: new T.Vector3(), aim: new T.Quaternion(), headT: 1, aimT: 1 }
    headOver(e.over!, [0, ...build.mouth], root.scale, to)
    at.copy(to.head).applyMatrix4(inverse)
    skull.setFromRotationMatrix(m.extractRotation(root.matrixWorld)).invert().multiply(to.aim)
    if (joints !== null) {
      const from = new T.Vector3().setFromMatrixPosition(joints[0]!), was = day.clone().sub(from), now_ = at.clone().sub(from), k = now_.length() / Math.max(1e-6, was.length()), swing = new T.Quaternion().setFromUnitVectors(was.normalize(), now_.normalize())
      joints = joints.map((joint_) => { const [p, turn, size] = [new T.Vector3(), new T.Quaternion(), new T.Vector3()]; joint_.decompose(p, turn, size); return new T.Matrix4().compose(p.sub(from).applyQuaternion(swing).multiplyScalar(k).add(from), turn.premultiply(swing), size) })
    }
  }
  // Held in the world: what the body does under it does not reach it at once.
  const place = v[10]!.copy(at).applyMatrix4(root.matrixWorld)
  const rootTurn = q[2]!.setFromRotationMatrix(m.extractRotation(root.matrixWorld))
  const faced = q[3]!.copy(rootTurn).multiply(skull)
  const rate = f > 0.5 || running > 0.5 ? 26 : sucks ? 15 : 5
  held.head.lerp(place, fresh || f > 0.98 ? 1 : go(rate, dt))
  held.skull.slerp(faced, fresh || f > 0.98 ? 1 : go(rate, dt))
  // Never so far behind that the neck shows it.
  const late = v[11]!.copy(held.head).sub(place)
  const slack = 0.09 * h * scale
  if (late.length() > slack) held.head.copy(place).addScaledVector(late.normalize(), slack)
  const head = v[12]!.copy(held.head).applyMatrix4(inverse)
  const face = q[4]!.copy(rootTurn).invert().multiply(held.skull)
  if (shove > 0) {
    head.x -= 0.09 * h * shove * hitSide
    face.multiply(q[5]!.setFromEuler(euler.set(0.1 * shove, 0.4 * shove * hitSide, 0.25 * shove * hitSide)))
  }

  const set = (bone: number, p: T.Vector3, turn: T.Quaternion, size: T.Vector3 = ONE): void => {
    m.compose(p, turn, size)
    bones[bone]!.matrixWorld.copy(m).multiply(offsets(body)[bone]!)
  }
  const span = (a: number, b: number, out: T.Vector3): T.Vector3 => out.copy(bind[b]!).sub(bind[a]!)

  set(B.pelvis, hip, trunk)
  const chestTurn = q[6]!.copy(trunk).multiply(q[5]!.setFromEuler(euler.set(0.015 * held.sway[1] * (1 - f), 0, 0.02 * held.sway[0] * (1 - f))))
  const chest = v[13]!.copy(span(B.pelvis, B.chest, v[14]!)).applyQuaternion(trunk).add(hip)
  set(B.chest, chest, chestTurn, v[14]!.set(1 + 0.016 * breath * (1 - f), 1 + 0.02 * breath * (1 - f), 1))

  // ---- the neck: a curve that leaves the shoulders the way they lie and comes to the nape the way the head is turned
  if (joints !== null) for (let i = 0; i < build.neck; i++) bones[B.neck + i]!.matrixWorld.copy(joints[i]!).multiply(offsets(body)[B.neck + i]!)
  else {
    const p0 = v[14]!.copy(span(B.chest, B.neck, v[15]!)).applyQuaternion(chestTurn).add(chest)
    const l = p0.distanceTo(head)
    const p1 = v[15]!.set(0, 0.06, 1).normalize().applyQuaternion(chestTurn).multiplyScalar(0.36 * l).add(p0)
    const p2 = v[16]!.set(0, 0.1, -1).normalize().applyQuaternion(face).multiplyScalar(0.36 * l).add(head)
    const on = (t: number, out: T.Vector3): T.Vector3 => {
      const u = 1 - t
      return out.copy(p0).multiplyScalar(u * u * u).addScaledVector(p1, 3 * u * u * t).addScaledVector(p2, 3 * u * t * t).addScaledVector(head, t * t * t)
    }
    const total = bind[B.head]!.z - bind[B.neck]!.z
    for (let i = 0; i < build.neck; i++) {
      const t = (bind[B.neck + i]!.z - bind[B.neck]!.z) / total
      const p = on(t, v[17]!)
      const way = on(Math.min(1, t + 0.2), v[18]!).sub(on(Math.max(0, t - 0.2), v[19]!)).normalize()
      const base = q[7]!.copy(chestTurn).slerp(face, t)
      set(B.neck + i, p, q[8]!.setFromUnitVectors(v[20]!.set(0, 0, 1).applyQuaternion(base), way).multiply(base))
    }
  }
  set(B.head, head, face)

  // ---- the tail: stiff, carried off the ground, each length of it later than the one before
  if (puppet.tailJoints !== null) for (let i = 0; i < build.tail; i++) bones[B.pelvis - 1 - i]!.matrixWorld.copy(puppet.tailJoints[i]!).multiply(offsets(body)[B.pelvis - 1 - i]!)
  else {
    const from = v[14]!.copy(span(B.pelvis, B.pelvis - 1, v[15]!)).applyQuaternion(trunk).add(hip)
    const turn = q[7]!.copy(trunk)
    // What the day's tail does beyond its rest, shared down its length.
    const dayTail = q[8]!.copy(puppet.trunk).invert().multiply(puppet.tail)
    for (let i = 0; i < build.tail; i++) {
      held.lag[i] = fresh ? yaw : (held.lag[i] ?? yaw) + wrap(yaw - (held.lag[i] ?? yaw)) * go(4 / (i + 1), dt)
      const swing = 0.03 * Math.sin(now * (0.7 + 1.4 * going) + held.seed * 11 - i * 0.6) * (i + 1)
      const before = i === 0 ? yaw : held.lag[i - 1]!
      turn.multiply(q[5]!.setFromEuler(euler.set(0.01 * i, clamp(wrap(held.lag[i]! - before), -0.35, 0.35) + swing * 0.5 + 0.2 * shove * hitSide * 0.3, 0, 'YXZ')))
      if (f > 0) turn.slerp(q[9]!.copy(puppet.trunk).multiply(q[5]!.identity().slerp(dayTail, Math.min(1, 0.75 + 0.12 * i))), f)
      set(B.pelvis - 1 - i, from, turn)
      if (i < build.tail - 1) from.add(span(B.pelvis - 1 - i, B.pelvis - 2 - i, v[15]!).applyQuaternion(turn))
    }
  }

  // ---- the legs, from the hip to where each foot is
  held.hooves.forEach((ft, i) => {
    // R385: this one comes down on him.
    const stamps = e.over?.foot
    if (i > 1 && stamps !== undefined) {
      // From where it stands under a body that rears: the one goes out over him, the other hangs.
      const from = v[21]!.set((i % 2 ? 1 : -1) * build.front.x, 0, build.front.z).applyMatrix4(root.matrixWorld)
      if (i === 3) ft.at.set(from.x + (stamps.at.x - from.x) * stamps.out, stamps.at.y + stamps.up, from.z + (stamps.at.z - from.z) * stamps.out)
      else ft.at.set(from.x, root.position.y + 2.2 * h * scale * Math.sin(stamps.rears) * 0.4, from.z)
      Object.assign(ft, { yaw, swinging: false, t: 1, lift: i === 3 ? Math.min(1, stamps.up) * 0.6 : 0.4 * Math.min(1, 2 * stamps.rears) })
      ft.at.y -= 0.13 * h * scale * ft.lift
    }
    const leg = i < 2 ? build.rear : build.front
    const { a, b, sole } = lengths(leg)
    const bone = B.legs + 3 * i
    const socket = v[14]!.set((i % 2 ? 1 : -1) * leg.x, leg.y - h, leg.z).applyQuaternion(trunk).add(hip)
    const foot = v[15]!.copy(ft.at)
    foot.y += 0.13 * h * scale * ft.lift
    foot.applyMatrix4(inverse)
    const turn = q[5]!.setFromEuler(euler.set(0.5 * ft.lift, ft.yaw - yaw, 0, 'YXZ'))
    if (f > 0) {
      foot.lerp(puppet.feet[i]!.at, f)
      turn.slerp(puppet.feet[i]!.turn, f)
    }
    const ankle = v[16]!.set(0, sole, 0).applyQuaternion(turn).add(foot)
    const gap = v[17]!.copy(ankle).sub(socket)
    const longest = (a + b) * 0.995
    if (gap.length() > longest) {
      // Out of its reach the foot comes to the leg, not the leg to the foot.
      ankle.copy(socket).addScaledVector(gap.normalize(), longest)
      foot.copy(ankle).sub(v[17]!.set(0, sole, 0).applyQuaternion(turn))
    }
    const ahead = v[18]!.set(0, 0, i < 2 ? 1 : -1).applyQuaternion(trunk)
    const knee = v[19]!
    joint(socket, ankle, a, b, ahead, knee)
    const front = v[20]!.set(0, 0, 1).applyQuaternion(trunk)
    limb(bones[bone]!, socket, knee, front)
    limb(bones[bone + 1]!, knee, ankle, front)
    bones[bone + 2]!.matrixWorld.compose(foot, turn, ONE)
  })
}

const memo = new WeakMap<Body<Beast>, T.Matrix4[]>()
/** Each bone's inverse bind; the legs' are cut in their own frames. */
function offsets(body: Body<Beast>): T.Matrix4[] {
  let out = memo.get(body)
  if (!out) memo.set(body, (out = body.bind.map((p) => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z))))
  return out
}
