/**
 * How the night's two-legged animals hold themselves. The day's rig says where the animal is, what it is doing and where
 * its head is turned (every clip, blend and staged scene of it, as src/game/fp/actors.ts leaves it); this says how that
 * looks on a body with weight:
 * - the back is level and low, lower the nearer it is to coming;
 * - the head is held still in the world while the body moves under it, then goes to its next place at once, as a bird's
 *   does, and what it looks at it looks at without a sway;
 * - the feet are planted where they fall and stay there until the body has passed over them;
 * - the arms are folded, the mouth is shut; both open only in the spring itself;
 * - falls, stuns and the guard's scenes keep the day's own timing and lie of the body (`follow`);
 * - asleep a hunter lies as sleeper.ts has it, and is eased into that and out of it (`asleep`).
 * Everything is a function of what it is given and the frame's clock.
 */
import * as T from 'three'
import type { EntityView, FirstPersonView, OverView } from '../../contract/view.ts'
import { GRAZED_BODY, HOLDS } from '../../core/data/nightBodies.ts'
import { AT_YOU, DOWN, bentOf, castsAbout, eyesYouFrom, headStirs, holdOf, leadsWith, looksRound, seedOf, type NightDoes } from '../../core/breach/nightBody.ts'
import { BONE, BONES, type Body, type Hold, type HoldName } from './body.ts'
import { joint, limb, reachFoot } from './limbs.ts'
import { lieAsleep, SLEEPERS } from './sleeper.ts'

const TAU = Math.PI * 2
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x))
const smooth = (x: number): number => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** The share of the way a spring of `rate` a second goes in `dt`. */
const go = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt)

/** What the day's rig shows this frame, in the root's own frame. */
export interface Puppet {
  /** The hips, and how the trunk is turned. */
  readonly hip: T.Vector3
  readonly trunk: T.Quaternion
  /** Between its eyes, how its skull is turned, how far its mouth is open, and its tail's turn. */
  readonly eyes: T.Vector3
  readonly skull: T.Quaternion
  readonly gape: number
  readonly feet: readonly [T.Vector3, T.Vector3]
}

/** The day's own fall or hold, kept: the body lies as that rig lies. */
/** Down for good, once it lies: what the day's rig holds stiff in the air goes slack (two-3, 1300 to 1302: "its feet and tail stick up stiffly"). */
const SLACK = /^(death|save|struggle)/
const FOLLOWED = /^(death|knockdown|stun|save|struggle|dartFall|sleep|seize|rise|stunned|hurt|stumble)/

interface Foot { at: T.Vector3; yaw: number; from: T.Vector3; to: T.Vector3; fromYaw: number; toYaw: number; t: number; seconds: number; swinging: boolean; lift: number }

export interface Held {
  last: number
  /** The way its body lies, which is the way it goes; its head may be on you all the while. */
  heading: number
  /** Its size over the day's (`Build.grow`), let go of where the day's scene has it touch somebody. */
  grown: number
  /** 1 while it is up on something (index.ts stands it there). */
  perch: number
  /** How far its mouth is open. */
  gape: number
  readonly pos: T.Vector3
  yaw: number
  readonly velocity: T.Vector3
  turn: number
  hold: { h: number; pitch: number; up: number; ahead: number; lean: number; gape: number; still: number; arm: number; tail: number }
  feet: [Foot, Foot]
  /** The skull's hinge as held in the world, and its way to its next place. */
  readonly head: T.Vector3
  readonly headFrom: T.Vector3
  headT: number
  readonly aim: T.Quaternion
  readonly aimFrom: T.Quaternion
  readonly aimTo: T.Quaternion
  aimT: number
  cock: number
  readonly lag: [number, number, number]
  follow: number
  /** How far it lies as it sleeps, 0 to 1. */
  asleep: number
  drop: number
  roll: number
  /** R423: how far it gives on the foot it is lame on, 0 to 1; how much lower it holds a tail with a round in it, radians. */
  gives: number
  hangs: number
  /** The last round that met it: when, and which side of it. */
  hit: { at: number; side: number } | null
  readonly seed: number
  /** The clip it was in last frame and when it came to it. */
  clip: string | null
  since: number
}

export { seedOf }

const foot = (): Foot => ({ at: new T.Vector3(), yaw: 0, from: new T.Vector3(), to: new T.Vector3(), fromYaw: 0, toYaw: 0, t: 1, seconds: 0.3, swinging: false, lift: 0 })

export const heldFor = (key: string): Held => ({
  last: -1, heading: NaN, grown: 1, perch: 0, gape: 0, pos: new T.Vector3(), yaw: 0, velocity: new T.Vector3(), turn: 0, hold: { ...HOLDS.ease }, feet: [foot(), foot()], head: new T.Vector3(), headFrom: new T.Vector3(), headT: 1,
  aim: new T.Quaternion(), aimFrom: new T.Quaternion(), aimTo: new T.Quaternion(), aimT: 1, cock: 0, lag: [0, 0, 0], follow: 0, asleep: 0, drop: 0, roll: 0, gives: 0, hangs: 0, hit: null, seed: seedOf(key), clip: null, since: 0,
})

const v = Array.from({ length: 24 }, () => new T.Vector3())
const q = Array.from({ length: 12 }, () => new T.Quaternion())
const m = new T.Matrix4()
const inverse = new T.Matrix4()
const euler = new T.Euler()
const ONE = new T.Vector3(1, 1, 1)
/** How far of its length a leg is ever stretched, and how far over the ground its long foot ends in its toes, a share of the hip's height over 0.88. */
const REACHES = 0.985, BALL = 0.02
/** The forebody is pitched by so much more than the back. */
const CHEST = 0.35
const X = new T.Vector3(1, 0, 0)
const UP = new T.Vector3(0, 1, 0)

/**
 * Places `bones` (matrices in the root's own frame) for this frame. `root` is where the animal stands in the world, `you`
 * the eye, `looks` whether the rules say it looks at you, `does` what the rules have it do on its round, `lie` how high the ground is at a place,
 * `night` the rules' own clock: which way its head is turned a round has to know as well (nightBody.ts).
 */
export function pose(body: Body, bones: readonly T.Bone[], held: Held, e: EntityView, puppet: Puppet, root: T.Object3D, you: { readonly x: number; readonly y: number; readonly z: number }, looks: boolean, now: number, does?: NightDoes, lie: (x: number, z: number) => number = () => 0, night = now): void {
  const { build, bind } = body
  const k = build.hip / 0.88
  const scale = root.scale.y || 1
  const yaw = root.rotation.y
  inverse.copy(root.matrixWorld).invert()
  const fresh = held.last < 0 || now - held.last > 0.6 || now < held.last || held.pos.distanceTo(root.position) > 4 * k * scale
  const dt = fresh ? 1 / 30 : now - held.last
  held.last = now
  if (e.clip !== held.clip || fresh) {
    held.since = now
    held.clip = e.clip
  }

  // How it goes: read from the ground it covers, not from its clip.
  const speedNow = v[0]!.copy(root.position).sub(held.pos).multiplyScalar(1 / Math.max(dt, 1e-3)).setY(0)
  if (fresh || dt <= 0) speedNow.set(0, 0, 0)
  held.velocity.lerp(speedNow, fresh ? 1 : go(9, dt))
  held.turn += (((fresh || dt <= 0) ? 0 : wrap(yaw - held.yaw) / Math.max(dt, 1e-3)) - held.turn) * go(8, dt)
  held.pos.copy(root.position)
  held.yaw = yaw
  const speed = held.velocity.length() / scale

  const sleeper = SLEEPERS[e.asset], sleeps = sleeper !== undefined && e.clip === 'sleep'
  // It lets itself down slowly, and is up in a moment.
  held.asleep = fresh ? Number(sleeps) : clamp(held.asleep + (sleeps ? dt / 0.9 : -dt / 0.4))
  const follows = !sleeps && e.clip !== null && FOLLOWED.test(e.clip)
  held.follow = fresh ? Number(follows) : clamp(held.follow + (follows ? dt : -dt) / 0.16)
  const f = smooth(held.follow)

  // How it holds itself, eased toward what it is doing: down slowly, up quickly, and into the spring at once.
  let name = holdOf(e, looks, does)
  // What nobody frightens feeds as it stands about, a while at a time.
  if (build.gentle && !looks && name === 'ease' && speed < 0.4 && (now * 0.09 + held.seed * 3) % 1 < 0.6) name = 'feed'
  const of = (n: HoldName): Hold => build.holds?.[n] ?? HOLDS[n]
  const { over } = e
  const want = over === undefined ? of(name === 'ease' && speed > 0.5 ? 'walk' : name) : between(of('look'), of('feed'), over.bend)
  const rate = over !== undefined ? 14 : name === 'cry' ? 18 : name === 'spring' ? 26 : name === 'coil' ? 9 : name === 'warn' ? 2.6 : name === 'run' ? 8 : 3.2
  const s = go(rate, dt)
  for (const key of Object.keys(held.hold) as (keyof Held['hold'])[]) held.hold[key] = fresh ? want[key] : held.hold[key] + (want[key] - held.hold[key]) * s
  const H = held.hold
  // The mouth: shut, the growl behind it; it parts in the last instant before the spring and is wide open a third of the way through that: shut till he had it on him, it came as a lump with no mouth.
  let gape = H.gape
  if (name === 'spring') gape = 0.95 * smooth((0.6 - e.clipTime) / 0.2)
  if (name === 'coil') gape = 0.2 * smooth((0.16 - e.clipTime) / 0.14)
  if (name === 'feed') gape = 0.05 + 0.16 * Math.max(0, Math.sin(now * 5.1 + held.seed * 9)) ** 3

  // Breath: slow, and held when it is about to come.
  const breath = Math.sin(now * (speed > 2 ? 7 : 1.7) + held.seed * 7) * (1 - H.still)

  // The feet. Each stays where it fell until the hips have gone past it; standing, the left stands ahead of the right.
  const going = clamp((speed - 0.12) / 0.5)
  const running = smooth((speed / Math.sqrt(k) - 3) / 3)
  const stride = k * (0.75 + 0.4 * (speed / Math.sqrt(k)))
  // A leg reaches so far and no farther: the faster it goes, the longer both feet are off the ground.
  const air = Math.max(0.36 + 0.28 * running, 1 - (0.94 * k) / stride)
  const longest = (build.leg.thigh + build.leg.shin) * REACHES + build.leg.meta
  // On a bank each foot stands where the ground is under it, and the back lies along the slope; on a deck or a stair it is as level as that.
  const [hereX, hereZ] = [root.position.x, root.position.z]
  const under = lie(hereX, hereZ)
  const onGround = Math.abs(root.position.y - under) < 0.3
  const step = (x: number, z: number): number => (onGround ? clamp(lie(x, z) - under, -0.5, 0.5) : 0)
  const across = v[1]!.copy(held.velocity).setY(0)
  if (across.lengthSq() > 1e-6) across.normalize()
  // 536: the foot that leads is asked first, and so sets off first: two of a pair walk half a step apart.
  const leads = leadsWith(e.key)
  for (const [i, side] of leads > 0 ? ([[0, 1], [1, -1]] as const) : ([[1, -1], [0, 1]] as const)) {
    const ft = held.feet[i]!
    const standing = (1 - going) * k * (side === leads ? 0.13 : -0.07)
    const rest = v[2]!.set(side * (build.hipX * (0.95 - 0.3 * running) + 0.015 * k), 0, H.lean * k + 0.05 * k + standing).applyMatrix4(root.matrixWorld)
    rest.y = root.position.y + step(rest.x, rest.z)
    if (fresh) {
      ft.at.copy(rest)
      ft.yaw = yaw
      ft.swinging = false
      ft.t = 1
      ft.lift = 0
    }
    if (ft.swinging) {
      ft.t = Math.min(1, ft.t + dt / ft.seconds)
      // The place it is going to moves with the body until it is nearly down.
      if (ft.t < 0.7) {
        ft.to.copy(rest).addScaledVector(across, going * stride * scale * (1 - air) * 0.5).addScaledVector(held.velocity, ft.seconds * (1 - ft.t))
        ft.toYaw = yaw + held.turn * ft.seconds * 0.5
      }
      const t = smooth(ft.t)
      ft.at.lerpVectors(ft.from, ft.to, t)
      ft.at.y = root.position.y + step(ft.at.x, ft.at.z)
      ft.yaw = ft.fromYaw + wrap(ft.toYaw - ft.fromYaw) * t
      ft.lift = Math.sin(Math.PI * ft.t) ** 0.8
      if (ft.t >= 1) {
        ft.swinging = false
        ft.lift = 0
        // It comes down with its weight on it.
        held.drop = 1
      }
    } else {
      const off = v[3]!.copy(rest).sub(ft.at).setY(0).length() / scale
      const other = held.feet[1 - i]!
      const reach = going > 0.05 ? Math.max(0.12 * k, stride * (1 - air) * 0.5) : 0.17 * k
      const twisted = Math.abs(wrap(yaw - ft.yaw)) > 0.55
      // The other is so far through its step as this one sets off: half a stride between them, as it walks and as it runs.
      const half = Math.min(1, 0.5 / air), early = other.swinging ? Math.max(0, half - other.t) : 0
      const down = build.hip * H.h + (root.position.y - ft.at.y) / scale, strained = off > 0.88 * Math.sqrt(Math.max(0, longest * longest - down * down))
      if (strained || ((off > reach || twisted) && early === 0)) {
        ft.swinging = true
        ft.t = 0
        ft.from.copy(ft.at)
        ft.to.copy(rest)
        ft.fromYaw = ft.yaw
        ft.toYaw = yaw
        ft.seconds = going > 0.05 ? clamp((air * stride) / Math.max(speed, 0.6), 0.12, 0.5) : 0.34
        // One that has to go before its turn is the longer on its way, and the other the sooner down, till they are half a stride apart again.
        ft.seconds *= 1 + 0.5 * early
        other.seconds *= 1 - 0.3 * early
      }
    }
  }
  held.drop *= Math.exp(-dt * 9)
  const [L, R] = held.feet
  const load = (L.swinging ? -1 : 0) + (R.swinging ? 1 : 0)
  held.roll += (load - held.roll) * go(9, dt)
  // R423: on the foot that has a round in it its weight gives, and it is off it again as soon as it can be.
  const lame = e.hurt === 'left' ? 0 : e.hurt === 'right' ? 1 : null, bears = lame !== null && !held.feet[lame]!.swinging && held.feet[1 - lame]!.swinging
  held.gives += (Number(bears) - held.gives) * go(bears ? 22 : 10, dt)
  if (bears) held.feet[1 - lame!]!.t = Math.min(1, held.feet[1 - lame!]!.t + (0.7 * dt) / held.feet[1 - lame!]!.seconds)
  const lameSide = lame === 0 ? 1 : -1

  // The round's shove: the hips go from under it on the side it was met, and it is low and moving again at once.
  let shove = 0
  let buckle = 0
  if (held.hit) {
    const t = now - held.hit.at
    if (t > 1.6 || t < 0) held.hit = null
    else {
      shove = Math.exp(-t * 7) * Math.min(1, t * 24)
      buckle = Math.exp(-t * 2.6) * Math.min(1, t * 14)
    }
  }
  const hitSide = held.hit?.side ?? 1

  // The hips and the back.
  const hip = v[4]!.set(0.035 * k * held.roll * (1 - running) - 0.1 * k * shove * hitSide, build.hip * H.h + 0.006 * k * breath - (0.03 + 0.03 * running) * k * held.drop - 0.2 * k * buckle - GRAZED_BODY.gives * k * held.gives, H.lean * k - 0.12 * k * shove)
  const slope = Math.atan2(step(hereX + Math.sin(yaw) * 0.6, hereZ + Math.cos(yaw) * 0.6) - step(hereX - Math.sin(yaw) * 0.6, hereZ - Math.cos(yaw) * 0.6), 1.2)
  const pitch = -0.55 * slope + H.pitch + 0.02 * held.drop - 0.03 * breath * 0.3 + 0.16 * shove
  const bank = clamp(-held.turn * 0.05, -0.16, 0.16) + 0.05 * held.roll * (1 - 0.5 * running) + 0.34 * shove * hitSide + 0.12 * buckle * hitSide - GRAZED_BODY.leans * held.gives * lameSide
  let stoops = pitch
  /** Over him who lies there its head is where the scene has it, and its body follows from that. */
  const bends = over !== undefined && over.mouth !== true && over.foot === undefined ? smooth(over.bend / 0.35) : 0
  if (bends > 0) {
    headOver(over!, build.eye, root.scale, held)
    const to = behindHead(body, v[5]!.copy(held.head).applyMatrix4(inverse), v[6]!.set(0, 0, -1).applyQuaternion(held.aim).applyQuaternion(q[0]!.setFromAxisAngle(UP, -yaw)))
    hip.y += (to.high - hip.y) * bends
    hip.z += (to.ahead - hip.z) * bends
    stoops += (to.pitch - stoops) * bends
  }
  const back = q[0]!.setFromEuler(euler.set(stoops, 0, bank, 'YXZ'))
  if (e.clip === 'leap') {
    // The leap's length and time are the rules'. It goes flat and at the height of your chest, not over you.
    hip.y = Math.max(hip.y, build.hip * H.h + (puppet.hip.y - build.hip * H.h) * 0.55)
  }
  // On its side it lies on the ground: its hips are narrower than the day's, whose height would leave it in the air.
  let lies = 0
  if (f > 0) {
    hip.lerp(puppet.hip, f)
    back.slerp(puppet.trunk, f)
    lies = f * clamp(1 - 1.2 * Math.abs(v[5]!.copy(UP).applyQuaternion(back).y))
    hip.y += Math.min(0, build.hipX + 0.68 * build.leg.thick - hip.y) * lies
  }

  const limp = e.clip !== null && SLACK.test(e.clip) ? lies * lies : 0
  /** How far the ground falls away under a place of a dead body, at an edge it lies over: what is out there hangs (new-1, 153: "legs stand out in the air over a bank's edge"). */
  const away = (x: number, z: number): number => {
    if (limp === 0 || !onGround) return 0
    const at = v[19]!.set(x, 0, z).applyMatrix4(root.matrixWorld), drop = (lie(at.x, at.z) - under) / scale
    return drop < -0.5 ? Math.max(drop, -1.5) : 0
  }

  // The head: aimed first, then held.
  const gazeYou = looks || (!build.gentle && AT_YOU.has(name))
  const hinge = v[5]!.set(0, build.hinge[0] + H.up * k, build.hinge[1] + H.ahead * k)
  /** Its head down at the ground, how high over it: at its food, on your scent, over a hatch's glass. */
  const bent = bentOf(build, name)
  if (bent !== null) hinge.set(0, bent * k - hip.y, build.hinge[1] * 0.92)
  hinge.add(hip)
  if (bent === null) hinge.y -= 0.25 * k * pitch
  const stirs = headStirs(name, held.seed, night)
  hinge.x += stirs.x * k
  hinge.y += stirs.y * k
  hinge.z += stirs.z * k
  const aim = q[1]!
  /** How far round from the way its body lies you are. */
  let toYou = 0
  if (gazeYou && !follows) {
    const at = v[6]!.copy(hinge).applyMatrix4(root.matrixWorld)
    const dx = you.x - at.x
    const dz = you.z - at.z
    const dy = you.y - 0.12 - at.y
    toYou = wrap(Math.atan2(dx, dz) - yaw)
    const turned = clamp(toYou, -2, 2)
    aim.setFromEuler(euler.set(-clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.7, 0.8), yaw + turned, 0, 'YXZ'))
  } else {
    // Where the day's rig looks, with its nods taken out.
    const way = v[6]!.set(0, 0, 1).applyQuaternion(puppet.skull)
    const turned = Math.atan2(way.x, way.z)
    const down = DOWN[name] ?? clamp(-Math.asin(clamp(way.y, -1, 1)), -0.12, 0.3) + 0.06
    // On your track it looks to one side and the other as it goes, on its round about it; staring it looks where its body lies.
    const side = name === 'track' ? castsAbout(held.seed, night) : (name === 'walk' || name === 'ease') && !build.gentle ? looksRound(held.seed, night) : name === 'stare' || name === 'scent' || name === 'guard' || name === 'call' ? 0 : clamp(turned, -2.4, 2.4)
    aim.setFromEuler(euler.set(down, yaw + side, 0, 'YXZ'))
  }
  // It studies you with one eye, as a bird does, and changes the eye it uses; only on the spring do both come round to you.
  const eyed = eyesYouFrom(name, toYou, e.clipTime, held.seed, night)
  if (gazeYou && !follows && eyed !== 0) aim.multiply(q[2]!.setFromAxisAngle(UP, eyed))
  // It cocks its head, seldom, and holds it so.
  const c = (now / 7.3 + held.seed * 5) % 1
  held.cock += (((c > 0.62 && name !== 'spring' && name !== 'run' ? (held.seed > 0.5 ? 0.3 : -0.3) : 0) * (name === 'look' || name === 'warn' ? 1 : 0.4)) - held.cock) * go(16, dt)
  aim.multiply(q[2]!.setFromEuler(euler.set(0, 0, held.cock)))
  if (fresh) {
    held.aim.copy(aim)
    held.aimTo.copy(aim)
    held.aimT = 1
  }
  // Turned at once and then not at all: small errors are left until they are worth a movement.
  const lax = gazeYou ? 0.05 : 0.12
  if (held.aimT >= 1 && held.aimTo.angleTo(aim) > lax) {
    held.aimFrom.copy(held.aim)
    held.aimT = 0
  }
  if (held.aimT < 1) {
    held.aimTo.copy(aim)
    held.aimT = Math.min(1, held.aimT + dt / (0.07 + 0.1 * clamp(held.aimFrom.angleTo(held.aimTo))))
    held.aim.copy(held.aimFrom).slerp(held.aimTo, smooth(held.aimT))
  }
  // Its place, held in the world while the body comes up under it; at speed, or going down on something, it goes with the body.
  const place = v[7]!.copy(hinge).applyMatrix4(root.matrixWorld)
  const free = name === 'spring' || name === 'run' || name === 'feed' || speed > 3.2 || f > 0
  if (fresh || free) {
    held.head.lerp(place, fresh ? 1 : go(name === 'feed' ? 14 : 40, dt))
    held.headT = 1
  } else {
    const slack = (0.045 + 0.11 * going) * k * scale
    const off = held.head.distanceTo(place)
    if (held.headT >= 1 && off > slack) {
      held.headFrom.copy(held.head)
      held.headT = 0
    }
    if (held.headT < 1) {
      held.headT = Math.min(1, held.headT + dt / (0.11 + 0.02 * k))
      const to = v[8]!.copy(place).addScaledVector(held.velocity, 0.06 * going)
      held.head.lerpVectors(held.headFrom, to, smooth(held.headT))
    }
    if (off > 0.6 * k * scale) held.head.copy(place)
  }
  if (over !== undefined) {
    // R385: over him who lies there its eye is where that says, and its head turned so. R433: or its mouth, at a teat, to which it comes in a moment.
    const was = over.mouth === true && !fresh ? { at: held.head.clone(), aim: held.aim.clone() } : null
    headOver(over, over.mouth === true ? [0, ...(build.mouth ?? [0, 0])] : build.eye, root.scale, held)
    if (was !== null) { held.head.lerpVectors(was.at, held.head.clone(), go(16, dt)); held.aim.slerpQuaternions(was.aim, held.aim.clone(), go(12, dt)) }
    gape = over.gape
  }
  const head = v[9]!.copy(held.head).applyMatrix4(inverse)
  const skull = q[3]!.setFromEuler(euler.set(0, -yaw, 0)).multiply(held.aim)
  // Opened to bite, the upper jaw lifts as far as the lower one drops: it is the inside of its mouth that comes at you.
  if ((name === 'spring' || over !== undefined) && f < 1) skull.multiply(q[2]!.setFromAxisAngle(X, -0.5 * gape * (1 - f)))
  if (shove > 0) {
    // The head goes to where it was met.
    head.x += 0.16 * k * shove * hitSide
    head.y -= 0.12 * k * shove
    head.z -= 0.2 * k * shove
    skull.multiply(q[2]!.setFromEuler(euler.set(0.5 * shove, 0.9 * shove * hitSide, 0.5 * shove * hitSide)))
    gape = Math.max(gape, 0.5 * shove)
  }
  if (f > 0) {
    // Its eyes where the day's are, so what it holds in its jaws there it holds here.
    const eyes = v[10]!.set(0, -build.eye[1], -build.eye[2]).applyQuaternion(puppet.skull).add(puppet.eyes)
    head.lerp(eyes, f)
    skull.slerp(puppet.skull, f)
    gape += (puppet.gape * 0.8 - gape) * f
    head.y += Math.min(0, 0.13 * k - head.y) * lies
  }

  const set = (bone: number, at: T.Vector3, turn: T.Quaternion, size: T.Vector3 = ONE): void => {
    const b = bones[bone]!
    // The skin was cut unturned about `bind`: a bone's matrix carries it from there.
    m.compose(at, turn, size)
    b.matrixWorld.copy(m).multiply(offsets(body)[bone]!)
  }
  const span = (a: number, b: number, out: T.Vector3): T.Vector3 => out.copy(bind[b]!).sub(bind[a]!)

  set(BONE.pelvis, hip, back)
  const chestTurn = q[4]!.copy(back)
  if (f < 1) chestTurn.multiply(q[2]!.setFromEuler(euler.set((CHEST * stoops - 0.02) * (1 - f), clamp(held.turn * 0.05, -0.2, 0.2) * (1 - f), 0)))
  const chest = v[11]!.copy(span(BONE.pelvis, BONE.chest, v[12]!)).applyQuaternion(back).add(hip)
  set(BONE.chest, chest, chestTurn, v[13]!.set(1 + 0.022 * breath, 1 + 0.03 * breath, 1))

  // The neck: from the shoulders to wherever the head is held, bowed up and back.
  const root1 = v[14]!.copy(span(BONE.chest, BONE.neck1, v[12]!)).applyQuaternion(chestTurn).add(chest)
  const l1 = span(BONE.neck1, BONE.neck2, v[12]!).length()
  const l2 = span(BONE.neck2, BONE.head, v[12]!).length()
  const reach = v[15]!.copy(head).sub(root1)
  let d = reach.length()
  const [near, far] = [(l1 + l2) * 0.45, (l1 + l2) * 1.06]
  if (d > far || d < near) {
    // Past its neck's length the body gives, not the neck.
    const to = clamp(d, near, far)
    head.copy(root1).addScaledVector(reach, to / Math.max(d, 1e-6))
    reach.copy(head).sub(root1)
    d = to
  }
  const along = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1)
  const bow = Math.sqrt(Math.max(0, l1 * l1 - along * along))
  const way = v[16]!.copy(reach).multiplyScalar(1 / Math.max(d, 1e-6))
  const up = v[17]!.set(0, 1, -0.6).applyQuaternion(chestTurn)
  // Over him it comes to the skull from behind it, and not up from under the jaw.
  if (bends > 0) up.lerp(v[12]!.set(0, 0, -1).applyQuaternion(skull), 0.8 * bends)
  up.addScaledVector(way, -up.dot(way)).normalize()
  const root2 = v[18]!.copy(root1).addScaledVector(way, along).addScaledVector(up, bow)
  const turnTo = (a: number, b: number, from: T.Vector3, to: T.Vector3, base: T.Quaternion, out: T.Quaternion): T.Quaternion => {
    const rest = span(a, b, v[19]!).normalize().applyQuaternion(base)
    const now_ = v[20]!.copy(to).sub(from).normalize()
    return out.setFromUnitVectors(rest, now_).multiply(base)
  }
  set(BONE.neck1, root1, turnTo(BONE.neck1, BONE.neck2, root1, root2, chestTurn, q[5]!))
  set(BONE.neck2, root2, turnTo(BONE.neck2, BONE.head, root2, head, q[5]!, q[6]!))
  set(BONE.head, head, skull)
  held.gape = clamp(gape, 0, 1.1)

  // The tail: a stiff length that comes round after the body, each part later than the one before it.
  const slack = [7, 4.2, 2.6]
  for (let i = 0; i < 3; i++) held.lag[i] = fresh ? yaw : held.lag[i]! + wrap(yaw - held.lag[i]!) * go(slack[i]!, dt)
  let from = v[21]!.copy(span(BONE.pelvis, BONE.tail1, v[12]!)).applyQuaternion(back).add(hip)
  // R423: with a round in it, it hangs, and drags after.
  held.hangs += ((e.hurt === 'tail' ? GRAZED_BODY.tail : 0) - held.hangs) * (fresh ? 1 : go(5, dt))
  const sway = (1 - H.still * 0.8) * (e.hurt === 'tail' ? 0.015 : 0.05)
  const chain = [BONE.tail1, BONE.tail2, BONE.tail3, BONE.tail4] as const
  for (let i = 0; i < 4; i++) {
    const late = i === 0 ? 0 : clamp(wrap(held.lag[i - 1]! - yaw), -0.9, 0.9)
    const swing = Math.sin(now * (speed > 0.5 ? (TAU * speed) / Math.max(stride, 0.1) / 1 : 0.8) + held.seed * 11 - i * 0.7) * sway * (0.4 + i * 0.5)
    const turn = q[8]!.setFromEuler(euler.set(H.tail + held.hangs + 0.05 - 0.02 * i, late + swing + 0.5 * shove * hitSide * (i * 0.4), 0, 'YXZ'))
    if (f > 0) turn.slerp(q[9]!.copy(back).multiply(q[2]!.setFromEuler(euler.set(-0.05 * i, 0.12 * i * (held.seed - 0.5), 0))), f)
    if (limp > 0) {
      // Its own weight brings each length of it to the ground.
      const run = v[14]!.copy(span(chain[i]!, i < 3 ? chain[i + 1]! : chain[2], v[12]!)).multiplyScalar(i < 3 ? 1 : -1).applyQuaternion(turn)
      const long = run.length()
      const out = away(from.x + run.x, from.z + run.z)
      const sinks = clamp(((0.07 - 0.012 * i) * k + out - from.y) / Math.max(long, 1e-6), out < 0 ? -0.96 : -0.75, 0.75)
      const flat = Math.hypot(run.x, run.z)
      if (flat > 1e-4) {
        const lie = v[15]!.set((run.x / flat) * Math.sqrt(1 - sinks * sinks), sinks, (run.z / flat) * Math.sqrt(1 - sinks * sinks))
        turn.premultiply(q[9]!.setFromUnitVectors(run.multiplyScalar(1 / long), lie).slerp(q[10]!.identity(), 1 - limp))
      }
    }
    set(chain[i]!, from, turn)
    if (i < 3) from = from.add(span(chain[i]!, chain[i + 1]!, v[12]!).applyQuaternion(turn))
  }

  // The legs, from the hip to where each foot is.
  const { thigh, shin, meta } = build.leg
  for (const [i, side, bone] of [[0, 1, BONE.thighL], [1, -1, BONE.thighR]] as const) {
    const ft = held.feet[i]!
    const socket = v[12]!.set(side * build.hipX, -0.03 * k, 0.01 * k).applyQuaternion(back).add(hip)
    const toe = v[13]!.copy(ft.at)
    toe.y += (0.1 + 0.1 * running) * k * scale * ft.lift
    toe.applyMatrix4(inverse)
    let footYaw = ft.yaw - yaw
    let heel = 0.52 + 0.5 * (1 - H.h) + 0.75 * ft.lift
    let curl = 0.9 * Math.sin(Math.PI * clamp(ft.t * 1.15)) * Number(ft.swinging)
    if (e.clip === 'leap') {
      // Off the ground both come up under it, claws ahead, and it lands on them.
      const t = clamp(1 - e.clipTime / 0.625)
      const tuck = smooth(t / 0.35)
      toe.lerp(v[14]!.set(side * build.hipX, hip.y - 0.42 * k + 0.04 * k * side, hip.z + (0.12 + 0.34 * smooth((t - 0.3) / 0.5)) * k), tuck)
      heel = 0.9
      curl = 0.9 - 1.5 * smooth((t - 0.3) / 0.4)
      ft.at.copy(v[15]!.copy(toe).setY(0).applyMatrix4(root.matrixWorld)).setY(root.position.y)
      ft.swinging = false
    }
    if (f > 0) {
      toe.lerp(puppet.feet[i]!, f)
      footYaw *= 1 - f
      heel += (0.7 - heel) * f
    }
    if (limp > 0) {
      // The upper leg falls across the lower one, both bent and on the ground, no farther off than a leg is long.
      const lie = v[15]!.set(toe.x - socket.x, 0, toe.z - socket.z)
      const most = (thigh + shin + meta) * 0.62, off = lie.length()
      if (off > most) lie.multiplyScalar(most / off)
      lie.add(socket).setY((0.065 + (socket.y > hip.y ? 0.1 : 0)) * k)
      // Over the edge it hangs from the hip, bent over the lip.
      const over = away(lie.x, lie.z)
      if (over < 0) lie.set(socket.x + (lie.x - socket.x) * 0.45, Math.max(over, -(thigh + shin) * 0.8), socket.z + (lie.z - socket.z) * 0.45)
      toe.lerp(lie, limp)
    }
    const forward = v[14]!.set(Math.sin(footYaw), 0, Math.cos(footYaw))
    if (f > 0) forward.lerp(v[15]!.set(0, 0, 1).applyQuaternion(back), f).normalize()
    const upward = v[15]!.set(0, 1, 0)
    if (f > 0) upward.lerp(v[16]!.set(0, 1, 0).applyQuaternion(back), f).normalize()
    // The leg ends a little over the ground, in its toes.
    const ball = v[17]!.copy(toe).addScaledVector(upward, BALL * k)
    const ankle = v[16]!.copy(ball).addScaledVector(upward, Math.cos(heel) * meta).addScaledVector(forward, -Math.sin(heel) * meta)
    if (limp > 0) ankle.y += (Math.max(0.05 * k, Math.min(ankle.y, toe.y + 0.12 * k)) - ankle.y) * limp
    reachFoot(socket, ankle, ball, (thigh + shin) * REACHES, meta)
    toe.copy(ball).addScaledVector(upward, -BALL * k)
    const knee = v[18]!
    joint(socket, ankle, thigh, shin, forward, knee)
    limb(bones[bone]!, socket, knee, forward)
    limb(bones[bone + 1]!, knee, ankle, forward)
    limb(bones[bone + 2]!, ankle, ball, forward)
    const flat = q[8]!.setFromRotationMatrix(m.makeBasis(v[19]!.crossVectors(upward, forward).normalize(), upward, v[20]!.crossVectors(v[19]!, upward)))
    flat.multiply(q[2]!.setFromAxisAngle(X, curl))
    bones[bone + 3]!.matrixWorld.compose(toe, flat, ONE)
  }

  // The arms, folded under the breast; out only in the spring.
  if (build.arm) {
    const { at, upper, fore } = build.arm
    const out = H.arm * (1 - f)
    for (const [side, bone] of [[1, BONE.upperL], [-1, BONE.upperR]] as const) {
      const shoulder = v[12]!.set(side * at[0], at[1], at[2]).sub(v[13]!.copy(bind[BONE.chest]!)).applyQuaternion(chestTurn).add(chest)
      const a = v[13]!.set(side * 0.1, -0.62, -0.78).lerp(v[14]!.set(side * 0.35, -0.45, 0.82), out).normalize().applyQuaternion(chestTurn)
      const elbow = v[14]!.copy(shoulder).addScaledVector(a, upper)
      const b = v[15]!.set(-side * 0.12, -0.5, 0.86).lerp(v[16]!.set(side * 0.05, -0.1, 1), out).normalize().applyQuaternion(chestTurn)
      const wrist = v[16]!.copy(elbow).addScaledVector(b, fore)
      const ahead = v[17]!.set(0, 0, 1).applyQuaternion(chestTurn)
      limb(bones[bone]!, shoulder, elbow, ahead)
      limb(bones[bone + 1]!, elbow, wrist, v[17]!.set(0, 1, 0).applyQuaternion(chestTurn))
    }
  }

  if (held.asleep > 0 && sleeper !== undefined) {
    const by = smooth(held.asleep), rise = (x: number, z: number): number => { const at = v[0]!.set(x, 0, z).applyMatrix4(root.matrixWorld); return step(at.x, at.z) / scale }
    lieAsleep(body, abed, sleeper, held.seed > 0.5 ? 1 : -1, Math.sin(now * 1.15 + held.seed * 7), rise, e.headUp)
    held.gape *= 1 - by
    // Between two places of a bone, by where it is cut and how it is turned: into v[1] and q[0].
    const mid = (i: number): void => {
      const { x, y, z } = bind[i]!
      m.copy(bones[i]!.matrixWorld).multiply(bound.makeTranslation(x, y, z)).decompose(v[1]!, q[0]!, v[2]!)
      m.copy(abed[i]!.matrixWorld).multiply(bound).decompose(v[3]!, q[1]!, v[4]!)
      v[1]!.lerp(v[3]!, by)
      q[0]!.slerp(q[1]!, by)
      v[2]!.lerp(v[4]!, by)
    }
    for (let i = 0; i < BONES; i++) {
      const at = bones[i]!.matrixWorld
      if (by >= 1) { at.copy(abed[i]!.matrixWorld); continue }
      if (i >= BONE.thighL && i <= BONE.toesR) continue
      mid(i)
      const { x, y, z } = bind[i]!
      at.compose(v[1]!, q[0]!, v[2]!).multiply(bound.makeTranslation(-x, -y, -z))
    }
    // A leg between the two is a leg still: its hip, its knee's side, its heel and its toes are half way, and it is bent to them.
    if (by < 1) for (const bone of [BONE.thighL, BONE.thighR]) {
      const [socket, knee, ankle, toe, front, ahead] = [v[5]!, v[6]!, v[7]!, v[8]!, v[9]!, v[10]!]
      mid(bone)
      socket.copy(v[1]!)
      front.set(0, 0, 1).applyQuaternion(q[0]!)
      mid(bone + 1)
      knee.copy(v[1]!)
      mid(bone + 2)
      ankle.copy(v[1]!)
      ahead.set(0, 0, 1).applyQuaternion(q[0]!)
      mid(bone + 3)
      toe.copy(v[1]!)
      const toes = q[2]!.copy(q[0]!), ball = v[11]!.copy(toe)
      reachFoot(socket, ankle, ball, (thigh + shin) * REACHES, meta)
      const pole = v[12]!.copy(knee).sub(v[13]!.copy(socket).add(ankle).multiplyScalar(0.5))
      joint(socket, ankle, thigh, shin, pole, knee)
      limb(bones[bone]!, socket, knee, front)
      limb(bones[bone + 1]!, knee, ankle, front)
      limb(bones[bone + 2]!, ankle, ball, ahead)
      bones[bone + 3]!.matrixWorld.compose(ball, toes, ONE)
    }
  }
}
/**
 * Where a body stands whose skull is hinged at `head` and has its back toward `behind` (a unit long), in the root's frame: its neck comes out from behind the skull, bowed a little, and its hips are as high and its back
 * as steep as that asks of it, within what its legs do. Held down as it feeds, its chest was lower than its head: the neck climbed up into that from under the jaw, and opened wide the mouth stood in its own neck.
 */
function behindHead({ build, bind }: Body, head: T.Vector3, behind: T.Vector3): { readonly high: number; readonly ahead: number; readonly pitch: number } {
  const long = 0.86 * (bind[BONE.neck1]!.distanceTo(bind[BONE.neck2]!) + bind[BONE.neck2]!.distanceTo(bind[BONE.head]!))
  const [y, z] = [head.y + behind.y * long, head.z + behind.z * long]
  const [a, b] = [bind[BONE.chest]!, bind[BONE.neck1]!].map((p, i) => [p.y - bind[[BONE.pelvis, BONE.chest][i]!]!.y, p.z - bind[[BONE.pelvis, BONE.chest][i]!]!.z] as const) as [readonly [number, number], readonly [number, number]]
  let best = { high: build.hip, ahead: 0, pitch: 0 }, least = Infinity
  for (let i = 0; i <= 30; i++) {
    const pitch = -0.25 + i * 0.04, more = pitch * (1 + CHEST)
    const [up, on] = [a[0] * Math.cos(pitch) - a[1] * Math.sin(pitch) + b[0] * Math.cos(more) - b[1] * Math.sin(more), a[1] * Math.cos(pitch) + a[0] * Math.sin(pitch) + b[1] * Math.cos(more) + b[0] * Math.sin(more)]
    const high = clamp(y - up, 0.72 * build.hip, 1.04 * build.hip), ahead = clamp(z - on, -0.3 * build.hip, 0.3 * build.hip)
    // Of the ways that do it the one that is least of a stoop.
    const off = Math.hypot(y - up - high, z - on - ahead) + 0.03 * Math.abs(pitch - 0.2)
    if (off < least) { least = off; best = { high, ahead, pitch } }
  }
  return best
}

const abed: readonly T.Bone[] = Array.from({ length: BONES }, () => new T.Bone())
const bound = new T.Matrix4()

const between = (a: Hold, b: Hold, k: number): Hold => Object.fromEntries((Object.keys(a) as (keyof Hold)[]).map((key) => [key, a[key] + (b[key] - a[key]) * k])) as unknown as Hold

/** The skull's hinge and its turn in the world for an eye (its place from that hinge), or a mouth, that is where `over` has it. */
export function headOver(over: OverView, eye: readonly [number, number, number, ...number[]], scale: T.Vector3, held: Pick<Held, 'aim' | 'aimT' | 'head' | 'headT'>): void {
  const z = v[20]!.set(over.nose.x, over.nose.y, over.nose.z).normalize(), y = v[21]!.set(over.crown.x, over.crown.y, over.crown.z)
  const x = v[22]!.crossVectors(y, z).normalize()
  held.aim.setFromRotationMatrix(m.makeBasis(x, y.crossVectors(z, x), z))
  held.aimT = held.headT = 1
  const off = v[23]!.set(over.side * eye[0], eye[1], eye[2]).multiply(scale).applyQuaternion(held.aim)
  held.head.set(over.eye.x, over.eye.y, over.eye.z).sub(off)
}

const memo = new WeakMap<Body, T.Matrix4[]>()
/** Each bone's inverse bind. */
function offsets(body: Body): T.Matrix4[] {
  let out = memo.get(body)
  if (!out) memo.set(body, (out = Array.from({ length: BONES }, (_, i) => new T.Matrix4().makeTranslation(-body.bind[i]!.x, -body.bind[i]!.y, -body.bind[i]!.z))))
  return out
}
