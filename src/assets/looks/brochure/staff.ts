import * as T from 'three'
import { proneInk } from './living.ts'
import { drop as landing } from './detail.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import type { Vec3 } from '../../../contract/view.ts'
import { Cut, cream, gold, ink, instance, PI, tau, tile, type Press, type V } from './ink.ts'
import type { FolkPose } from './folk/seam.ts'
import { isSave, resistance, struggleOf, saveBeats, saveLengths, windUp, type SaveClip } from './save.ts'
import { clamp, ease, sides, step, twins, knee, solveJoint, restOnFloor } from './motion.ts'

export interface Staff {
  skin: string
  hair: string
  trousers: string
  shirt: string
  accent: string
  size: V
  hat: (m: Cut) => void
  gear: (m: Cut) => void
  dispatch?: boolean
  release?: boolean
  rifle?: T.Mesh
  beard?: boolean
  /** Sleeves down to the wrist, bare hands, and no brass at the belt (R413). */
  jacket?: boolean
  /** R432: somebody out by the road of an evening, in bare hands: one who leads a dance, one who follows, or neither. */
  evening?: 'leads' | 'follows' | 'neither'
  /** People with something of their own to do (folk/seam.ts): clips of their own, each with the seconds of one beat. */
  poses?: Readonly<Record<string, { readonly beat: number; readonly at: (a: number) => FolkPose }>>
  /** R446: one who carries no gun and can lift an arm over his head. */
  waves?: boolean
}
const boot = '#242838'
const cloth = '#3a6874'
export function staff(press: Press, kit: Staff) {
  const { skin, hair, trousers, shirt, accent, rifle } = kit
  const keeper = !rifle && !kit.dispatch
  const root = new T.Group(),
    figure = new T.Group(),
    pelvis = new T.Group()
  root.add(figure)
  figure.scale.set(...kit.size)
  figure.add(pelvis)
  // The spine, head, weapon and both hands have independent targets.
  const vest = new Cut(press),
    face = new Cut(press)
  vest.lathe(
    shirt,
    [
      [-0.059, 0.161, 0.126],
      [0.136, 0.176, 0.121],
      [0.341, 0.226, 0.144],
      [0.432, 0.231, 0.126],
      [0.489, 0.116, 0.093],
    ],
    8,
  )
  vest.post(skin, 0, 0.516, 0.009, 0.081, 0.169, 0.071, 7)
  vest.lathe(
    boot,
    [
      [-0.046, 0.183, 0.134],
      [0.038, 0.187, 0.131],
    ],
    8,
  )
  vest.box(kit.jacket ? '#6d675a' : gold, 0, 0, 0.136, 0.099, 0.055, 0.02)
  for (const s of sides) {
    vest.box(trousers, s * 0.179, 0.005, -0.031, 0.085, 0.116, 0.126)
    vest.beam(accent, [s * 0.119, 0.472, 0.095], [s * 0.028, 0.361, 0.145], 0.048, 0.03)
  }
  kit.gear(vest)
  vest.shadowShape((m) => m.box(ink, 0, 0.225, 0, 0.452, 0.57, 0.255))
  const body = vest.finish()
  pelvis.add(body)
  if (rifle) body.add(rifle)
  const chin = kit.beard ? hair : skin
  face.lathe(
    (i, j) => (j === 0 ? chin : (i === 3 || i === 4) && j > 1 ? hair : skin),
    [
      [-0.126, 0.066, 0.078, 0, 0.039],
      [-0.089, 0.103, 0.108, 0, 0.021],
      [-0.014, 0.128, 0.131, 0, 0.01],
      [0.096, 0.133, 0.141],
      [0.151, 0.101, 0.103],
    ],
    8,
  )
  face.lathe(
    skin,
    [
      [-0.052, 0.026, 0.021, 0, 0.143],
      [0.018, 0.012, 0.013, 0, 0.127],
    ],
    4,
  )
  const pupil = '#221c26',
    shadow = '#503136'
  for (const s of sides) {
    face.post(skin, s * 0.126, -0.017, 0, 0.021, 0.066, 0.023, 5)
    face.at([s * 0.049, 0.003, 0.124], s * 0.37, () => {
      face.panel(shadow, 0, 0.005, 0.003, 0.064, 0.034)
      face.panel(cream, 0, 0.004, 0.0045, 0.047, press.night ? 0.023 : 0.015)
      face.panel(pupil, s * -0.006, 0.006, 0.006, 0.022, 0.026)
      face.beam(hair, [-s * 0.033, press.night ? 0.046 : 0.027, 0.003], [s * 0.036, 0.032, 0.004], 0.019)
    })
  }
  face.panel(shadow, 0, -0.078, 0.13, 0.065, press.night ? 0.023 : 0.009)
  if (press.night) face.panel(cream, 0, -0.072, 0.131, 0.049, 0.006)
  if (kit.release) face.surface = tile.scotchlite
  kit.hat(face)
  face.shadowShape((m) => m.box(ink, 0, 0.027, 0, 0.27, 0.323, 0.285))
  const head = face.finish()
  head.name = 'head'
  if (rifle) rifle.name = 'detail rifle'
  body.add(head)
  head.position.set(0, 0.639, 0.039)
  const thigh = new Cut(press),
    shin = new Cut(press),
    shoe = new Cut(press)
  thigh.lathe(
    trousers,
    [
      [-0.479, 0.081, 0.083],
      [-0.264, 0.094, 0.108],
      [-0.074, 0.112, 0.125],
      [0.02, 0.099, 0.108],
    ],
    7,
  )
  thigh.box(trousers, 0, -0.254, -0.019, 0.206, 0.162, 0.151)
  thigh.box(accent, 0, -0.19, -0.015, 0.208, 0.026, 0.154)
  shin.lathe(
    (_, j) => [boot, cloth, trousers][j]!,
    [
      [-0.409, 0.078, 0.082],
      [-0.24, 0.089, 0.09],
      [-0.226, 0.09, 0.094],
      [0.023, 0.084, 0.089],
    ],
    6,
  )
  shoe.lathe(
    boot,
    [
      [-0.09, 0.099, 0.161, 0, 0.058],
      [-0.048, 0.101, 0.16, 0, 0.056],
      [0.052, 0.074, 0.086],
    ],
    7,
  )
  for (const part of [thigh, shin]) part.shadowShape((p) => p.panel(ink, 0, -0.208, 0, 0.183, 0.458))
  shoe.shadowShape((p) => p.box(ink, 0, -0.03, 0.048, 0.19, 0.11, 0.31))
  const legs = twins(press, pelvis, [thigh, shin, shoe])
  const sleeve = new Cut(press),
    hand = new Cut(press)
  if (kit.release) sleeve.surface = tile.scotchlite
  sleeve.lathe(
    (_, j) => (kit.jacket ? shirt : [skin, accent, shirt, shirt][j]!),
    [
      [-0.316, 0.052, 0.052],
      [kit.release ? -.25 : -.212, 0.072, 0.072],
      [-0.17, 0.086, 0.094],
      [-0.029, 0.097, 0.101],
      [0.042, 0.064, 0.071],
    ],
    7,
  )
  hand.lathe(
    (_, j) => (kit.jacket || kit.evening ? [skin, accent, shirt, shirt] : [keeper ? gold : boot, keeper ? cream : boot, skin, skin])[j]!,
    [
      [-0.346, 0.047, 0.05],
      [-0.235, 0.058, 0.052],
      [-0.205, 0.057, 0.058],
      [-0.079, 0.067, 0.062],
      [0.014, 0.052, 0.052],
    ],
    6,
  )
  hand.box(kit.jacket || kit.evening ? skin : keeper ? gold : boot, 0, -0.296, 0.037, 0.071, 0.076, 0.062)
  for (const part of [sleeve, hand]) part.shadowShape((p) => p.panel(ink, 0, -0.148, 0, 0.148, 0.32))
  const arms = twins(press, body, [sleeve, hand])
  const down = new T.Vector3(0, -1, 0),
    line = new T.Vector3(),
    pole = new T.Vector3()
  const target = new T.Vector3(),
    inverse = new T.Quaternion()
  const wrist = new T.Vector3(),
    elbow = new T.Vector3()
  const lengths: Record<string, number> = {
    idle: 2.6,
    walk: 1.04,
    run: 0.645,
    death: 1.14,
    ...(kit.evening ? { dance: 1.7, paint: 3.4, fly: 3.1 } : {}),
    ...Object.fromEntries(Object.entries(kit.poses ?? {}).map(([clip, { beat }]) => [clip, beat])),
    ...(keeper ? { interact: 1.66, sit: 4.1, hold: 2.9, ...(kit.waves ? { wave: 1.69 } : {}) } : { aim: 1.34, fire: 0.51, tackle: 0.86, wait: 3.55, wave: 1.69, panic: 2.2, ...saveLengths,
      thrown: saveLengths.saveApex, trampled: saveLengths.saveApex }),
  }
  // Recover the exact floor transform in the moving torso's frame
  // after solving the arms and floor. Only the release variants do this.
  const released = kit.release ? new T.Matrix4() : null
  const finalAim = kit.release
    ? new T.Quaternion().setFromEuler(new T.Euler(0, landing.facing, landing.roll, 'YXZ'))
    : null
  function bendArm(upper: T.Group, lower: T.Group, s: number, drop: number) {
    pole.set(s * (keeper ? 0.16 : 0.47), -1, -0.54 + 0.47 * drop)
    solveJoint(elbow, upper.position, wrist, 0.3, 0.3, pole, line, 0.2998)
    upper.quaternion.setFromUnitVectors(down, line.subVectors(elbow, upper.position).normalize())
    lower.position.set(0, -0.3, 0)
    lower.quaternion.setFromUnitVectors(down, line.subVectors(wrist, elbow).normalize())
    lower.quaternion.premultiply(inverse.copy(upper.quaternion).invert())
  }
  // The two hands follow separate grips until the collision. The free
  // arm tries to ward off the jaws, then goes slack before the gun lands.
  function save(clip: SaveClip | 'thrown' | 'trampled', t: number, phase?: number) {
    const side = clip === 'trampled', front = clip === 'thrown', impact = front || side
    const beat = saveBeats[impact ? 'saveApex' : clip]
    const { meet, down, again } = beat
    const { sink, push, arm, lock } = resistance(impact ? 0 : phase, t - meet)
    const plant = side ? 1.39 : front ? 1.21 : beat.plant
    const block = clip === 'saveShoulder', stand = clip === 'saveAhead', big = clip === 'saveApex'
    const run = 1 - ease((t - plant + 0.21) / 0.21)
    const stride = (t - plant) / (stand || block ? 0.5 : 0.59)
    const stepIn = ease((t - plant + 0.12) / 0.21)
    const bob = Math.sin(stride * tau) * run
    const recoil = (at: number) => ease((t - at) / 0.055) * (1 - ease((t - at - 0.055) / 0.16))
    const kick = recoil(0) + (again === null ? 0 : recoil(again))
    const shove = ease((t - meet) / 0.1) * (1 - ease((t - meet - 0.12) / 0.3))
    // Front hit rolls him over his heels. A sweep takes the legs first,
    // whips the shoulder around and puts him face down in a shorter arc.
    const fold = impact ? ease((t - meet) / (front ? 0.74 : 0.57)) :
      ease((t - meet - 0.08) / (down - meet - 0.36))
    const settle = ease((t - down + 0.38) / 0.38)
    const buckle = Math.sin(PI * fold)
    const release = ease((t - meet - 0.07) / (side ? 0.42 : front ? 0.62 : 0.53))
    const guard = ease((t - meet + 0.13) / 0.22)
    const high = stand || big || impact ? ease((t - 0.48) / 0.44) : block ? 0.57 : 0
    const height = 0.855 - 0.048 * bob * bob - 0.065 * stepIn - 0.17 * buckle - .212 * sink + .064 * push
    figure.position.x = figure.rotation.y = 0
    pelvis.position.set(0, height, 0)
    const prone = block || side
    pelvis.rotation.x = (prone ? 1 : -1) * fold * (PI / 2 - (prone ? 0.015 : 0.116))
    body.rotation.set(
      (0.13 + 0.18 * run - 0.17 * high) * (1 - fold) - (front ? 0.64 : 0.36) * shove + 0.23 * buckle + (prone ? 0.07 : -0.11) * fold,
      (-0.22 + 0.11 * bob) * (1 - fold) + (stand ? 0.72 : side ? -0.28 : 0.08) * fold,
      0.074 * bob + (side ? 0.88 : block ? 0.41 : -0.23) * shove - 0.18 * buckle,
    )
    body.rotation.x += .11 * push - .17 * sink
    body.rotation.y += .25 * arm - .19 * sink
    body.rotation.z += (block ? 1 : -1) * (.18 * push - .14 * sink)
    head.position.z = 0.039 - (prone ? 0.092 : 0) * fold
    head.rotation.set(-body.rotation.x - (big ? 0.46 : 0.15) * (1 - fold) - 0.35 * shove,
      -body.rotation.y + (prone ? -1.25 : 1.04) * fold, 0.05 * bob + 0.29 * shove - 0.23 * settle)
    head.rotation.z += .33 * sink - .21 * push
    head.rotation.x -= .29 * sink
    legs((s, chain) => {
      const [hip, knot, ankle] = chain as [T.Group, T.Group, T.Group]
      const { forward, lift, swing } = step(stride + (s > 0 ? 0.5 : 0), 0.32)
      hip.position.set(s * 0.108, 0, 0)
      knee(hip, knot, ankle, 0.446, 0.405, 0.36 * forward * run + s * 0.28 * (1 - run),
        height - 0.09 - 0.27 * lift * run, lift * run * (0.84 - swing))
      hip.rotation.x = hip.rotation.x * (1 - fold) - (s > 0 ? 0.41 : 0.1) * fold
      knot.rotation.x = knot.rotation.x * (1 - fold) + (s > 0 ? 0.89 : 0.23) * fold
      hip.rotation.z = s * (0.07 + 0.12 * stepIn + (impact ? 0.48 : stand ? 0.27 : 0.1) * buckle)
      ankle.rotation.x = ankle.rotation.x * (1 - fold) - (prone ? 1.24 : 0.33) * fold
    })
    if (rifle) {
      rifle.visible = true
      rifle.position.set(0.043, 0.155 + 0.205 * high + 0.026 * bob, 0.265 - 0.074 * kick)
      rifle.rotation.set(-body.rotation.x - (big ? 0.4 : impact ? 0.19 : 0.11) - 0.28 * kick - 0.18 * shove, 0.22, 0.05, 'YXZ')
      rifle.position.x += (block || big ? .39 : .27) * lock
      rifle.position.y += .12 * push - .09 * sink
      rifle.rotation.x += .63 * sink - .58 * push
      rifle.rotation.y += (block || big ? .92 : .62) * lock
      rifle.updateMatrix()
    }
    arms((s, chain) => {
      const [upper, lower] = chain as [T.Group, T.Group]
      upper.position.set(s * 0.211, 0.392, 0)
      if (rifle) wrist.set(0, -0.061, s > 0 ? 0 : 0.19).applyMatrix4(rifle.matrix)
      else wrist.set(s * 0.22, 0.12, 0.28)
      if (s < 0) wrist.lerp(target.set(-0.38, 0.54, 0.44), guard)
      if (s < 0) wrist.lerp(target.set(block ? -.63 : -.49, block ? .74 : .89, block ? .12 : .1), arm)
      wrist.lerp(target.set(s * 0.69, 0.41 + s * 0.25, 0.16), Math.sin(PI * release))
      wrist.lerp(target.set(s > 0 ? 0.65 : -0.6, s > 0 ? 0.13 : 0.78, stand ? s * 0.39 : prone ? 0.04 : -0.08), fold)
      bendArm(upper, lower, s, fold)
    })
    // Measure the body without letting the barrel prop up a shoulder.
    restOnFloor(pelvis, rifle)
    if (rifle && release) {
      pelvis.updateMatrix()
      body.updateMatrix()
      gunFrame.copy(pelvis.matrix).multiply(body.matrix).invert()
      target.set(side ? 0.19 : front ? -0.77 : block ? 0.56 : -0.73,
        0.044 + 0.7 * (1 - release), side ? -1.22 : front ? 0.66 : stand ? 0.14 : block ? -0.27 : 0.22)
      rifle.position.lerp(target.applyMatrix4(gunFrame), release)
      inverse.copy(pelvis.quaternion).multiply(body.quaternion).invert()
      inverse.multiply(groundAim.setFromEuler(angles.set(0, side ? -0.03 : front ? -0.78 : block ? -0.28 : 0.47, PI / 2, 'YXZ')))
      rifle.quaternion.slerp(inverse, release)
    }
  }
  const gunFrame = new T.Matrix4(), angles = new T.Euler(), groundAim = new T.Quaternion()
  let floorAtRest: number | undefined
  const prone = press.night && !keeper ? proneInk(figure, kit.release) : null
  const model = instance(root, lengths, (clip, t) => {
    const staged = isSave(clip) || clip === 'thrown' || clip === 'trampled'
    prone?.(staged && t >= lengths[clip]! - 0.28)
    const loop = struggleOf(clip)
    if (!keeper && loop) return save(loop, saveBeats[loop].meet, t)
    if (!keeper && staged) return save(clip, Math.max(0, Math.min(t, lengths[clip]!)) - windUp, root.userData.struggleSeconds)
    const u = t / (lengths[clip] ?? 1)
    const running = clip === 'run',
      moving = running || clip === 'walk',
      waiting = clip === 'wait'
    const fell = clip === 'death',
      p = fell ? clamp(u) : 0
    const drop = ease((p - 0.16) / 0.77),
      brace = Math.sin(PI * p) ** 2
    const a = tau * (fell ? p : u)
    // The guard faces back towards the witness before stepping across
    // their view. Keep the last transform stable, including on a seek.
    const intercept = !keeper && press.night && fell
    const panic = clip === 'panic'
    const stepIn = intercept ? ease(p / 0.265) : 0
    const blow = intercept ? ease((p - 0.25) / 0.09) * (1 - ease((p - 0.35) / 0.2)) : 0
    const struggle = panic ? ease((t - 1.38) / 0.26) : 0
    figure.position.x = intercept ? -1.05 * (1 - stepIn) - 0.22 * drop : 0
    figure.rotation.y = intercept ? 1.12 + 1.45 * stepIn - 1.04 * drop : 0
    const lean = clip === 'tackle' ? Math.sin(PI * clamp(u)) ** 2 : 0
    const wave = clip === 'wave' ? Math.sin(a / 2) ** 2 : 0
    const reach = clip === 'interact' ? Math.sin(a / 2) ** 2 : 0
    const aim = clip === 'aim' || clip === 'fire' ? 1 : intercept ? stepIn * (1 - drop) : 0
    const kick = clip === 'fire' ? Math.sin(PI * clamp(u)) ** 2 * Math.exp(-6 * u) * 10 : 0
    const feet = moving ? Math.sin(a) : 0
    const bob = moving ? -(running ? 0.042 : 0.023) * (1 + Math.cos(a * 2 - 1.7)) : 0.009 * Math.sin(a)
    const height = 0.885 + bob - 0.166 * lean - 0.037 * aim - 0.24 * brace - 0.04 * reach
    // Collapse over the knees, then settle prone, one arm stretched ahead.
    pelvis.position.set(0, height * Math.cos((PI * drop) / 2) + 0.16 * drop, 0.21 * lean)
    pelvis.rotation.x = (drop * PI) / 2
    body.rotation.set(
      (running ? 0.199 : press.night ? 0.083 : 0.018) +
        0.19 * reach +
        0.44 * lean -
        0.12 * kick +
        0.25 * brace -
        (press.night ? 0.097 : 0.032) * drop,
      0.114 * feet - 0.265 * aim - 0.25 * wave + 0.17 * reach - 0.31 * lean,
      0.028 * Math.sin(a) - 0.19 * brace - 0.096 * wave,
    )
    head.position.z = 0.039 - 0.082 * drop
    head.rotation.set(
      -body.rotation.x * 0.71 + 0.279 * reach + 0.045 * Math.cos(a) - 0.067 * drop,
      0.269 * aim +
        (waiting ? 0.76 : clip === 'idle' ? 0.43 : 0.081) * Math.sin(a + 0.52) +
        (kit.release ? -1.17 : 0.61) * drop -
        0.16 * lean,
      0.043 * Math.sin(2 * a) + 0.18 * lean,
    )
    const seated = kit.dispatch && waiting
    if (seated) {
      pelvis.position.y = .16
      body.rotation.x = -.12
      head.rotation.x = .13
    }
    // By day (R417): on a stool or a bench, knees bent, hands in his lap.
    const own = kit.poses?.[clip]?.at(a), kneels = own?.legs === 'kneels'
    const sits = keeper && (clip === 'sit' || own?.legs === 'sits')
    if (sits) {
      pelvis.position.y = .53 + .004 * Math.sin(a)
      body.rotation.x = .1
      head.rotation.x = .16
    }
    // R432: a slow dance from foot to foot, a brush at work, a kite looked up to.
    const dances = clip === 'dance', paints = clip === 'paint', flies = clip === 'fly', lead = kit.evening === 'follows' ? -1 : 1
    if (dances) {
      pelvis.position.y = 0.872 + 0.014 * Math.cos(2 * a)
      body.rotation.set(0.03, 0.05 * lead, 0.075 * lead * Math.sin(a))
      head.rotation.set(lead > 0 ? 0.12 : -0.1, 0.3 * lead, -0.05 * lead * Math.sin(a))
    }
    if (own) { body.rotation.set(...own.body); head.rotation.set(...own.head) }
    if (kneels) pelvis.position.y = 0.5
    if (paints) { body.rotation.set(0.07, -0.12, 0.03 * Math.sin(a)); head.rotation.set(0.02 + 0.07 * Math.sin(a), 0.1, 0.09) }
    if (flies) { body.rotation.set(-0.09, 0, 0.04 * Math.sin(a)); head.rotation.set(-0.5, 0.12 * Math.sin(a), 0) }
    if (intercept) {
      body.rotation.z += 0.34 * Math.sin(stepIn * PI) + 0.56 * blow
      body.rotation.x -= 0.66 * blow
      head.rotation.y -= 0.98 * (1 - stepIn)
    } else if (panic) {
      body.rotation.z = 0.13 * Math.cos(a * 3) - 0.29 * struggle
      head.rotation.x = -0.56 * ease(t / 1.29) + struggle * (0.69 + 0.29 * Math.sin(8 * a))
      head.rotation.y = 0.48 * Math.sin(a * 1.5)
    }
    legs((s, chain) => {
      const [hip, knot, ankle] = chain as [T.Group, T.Group, T.Group]
      hip.position.set(s * 0.108, 0, 0)
      const { forward, lift, swing } = step(u + (s > 0 ? 0.5 : 0), running ? 0.343 : 0.586)
      // Keep the trailing boot in place through the tackle. The lead
      // boot steps out, catches the weight, then pushes back off.
      const lunge = s > 0 ? ease(lean * 1.59) : 0
      const sway = Math.sin(a + (s * lead > 0 ? 0 : PI))
      const leg = dances ? 0.1 * lead * sway : moving
        ? forward * (running ? 0.409 : 0.307)
        : s * (0.102 + 0.096 * aim) + 0.364 * lunge - 0.21 * lean
      const rise = dances ? 0.05 * Math.max(0, sway) : moving ? lift * (running ? 0.248 : 0.12) : 0.117 * Math.sin(PI * lunge)
      knee(
        hip,
        knot,
        ankle,
        0.446,
        0.405,
        leg * (1 - drop),
        height - 0.09 - rise,
        lift * Number(moving) * (0.762 - 0.87 * swing),
      )
      ankle.rotation.x = ankle.rotation.x * (1 - drop) - drop * 1.18
      hip.rotation.x *= 1 - drop
      knot.rotation.x *= 1 - drop
      hip.rotation.z = s * (0.058 + lunge * 0.14 + 0.068 * drop)
      if (seated) {
        hip.rotation.x = -1.58
        knot.rotation.x = .19
        ankle.rotation.x = 1.29
      }
      if (sits) {
        hip.rotation.x = -1.48
        knot.rotation.x = 1.5
        ankle.rotation.x = -.02
      }
      // On one knee, the other foot before him.
      if (kneels) { hip.rotation.x = s > 0 ? -1.5 : 0.05; knot.rotation.x = s > 0 ? 1.55 : 1.5; ankle.rotation.x = s > 0 ? -0.05 : 0.5 }
      if (panic) {
        const flail = struggle * (0.5 + s * 0.5 * Math.sin(7 * a))
        hip.rotation.x -= flail * 1.29
        knot.rotation.x += flail * 0.76
        hip.rotation.z += s * 0.27 * struggle
      } else if (intercept) {
        hip.rotation.x += s * 0.48 * Math.sin(stepIn * PI)
        hip.rotation.z += s * (0.19 * stepIn + 0.22 * blow)
      }
    })
    if (rifle) {
      rifle.visible = !kit.release || p < 1
      rifle.position.set(
        0.081 - 0.049 * aim,
        0.167 + 0.19 * aim + 0.034 * Number(waiting) - 0.018 * feet,
        0.246 - 0.086 * kick + 0.024 * aim,
      )
      rifle.rotation.set(
        0.44 - 0.534 * aim - 0.27 * kick - 0.91 * Number(waiting) + 0.162 * feet,
        -1.021 + 1.286 * aim - 0.163 * wave,
        0.16 - 0.164 * aim,
        'YXZ',
      )
      if (drop) {
        // Let the stock fall away from the chest onto the paving.
        rifle.position.lerp(target.set(kit.release ? -0.633 : 0.633, 0.154, 0.093), drop)
        rifle.rotation.set(0.44 - 2.011 * drop, -1.021 * (1 - drop), 0.16 * (1 - drop), 'YXZ')
      }
      if (panic) {
        rifle.position.set(0.32, 0.11, 0.17)
        rifle.rotation.set(1.27 + 0.17 * Math.sin(5 * a), 0.81, 0)
      } else if (intercept) {
        rifle.position.x += 0.23 * blow
        rifle.rotation.x -= 0.95 * blow
      }
      rifle.updateMatrix()
    }
    arms((s, chain) => {
      const upper = chain[0]!,
        lower = chain[1]!
      upper.position.set(s * (keeper ? 0.19 : 0.211), 0.392, 0)
      if (rifle) wrist.set(0, -0.061, s > 0 ? 0 : 0.241 - aim * 0.074).applyMatrix4(rifle.matrix)
      else wrist.set(s * 0.211, 0.392 - Math.sqrt(0.576 ** 2 - (feet * 0.298) ** 2), -s * feet * 0.298 + 0.058)
      if (seated) wrist.set(-s*.11,.27,.27)
      if (sits) wrist.set(s * .1, .13, .33)
      // A hand held out low before him: on somebody's hood, or on the bow of a bucket.
      if (s > 0 && keeper && clip === 'hold') wrist.set(.14, .16 + .008 * Math.sin(a), .46)
      // One hand of each in the other's, out to the side; his other at her back, hers on his shoulder.
      if (dances) { if (s === -lead) wrist.set(s * .46, .42, .3); else wrist.set(s * .1, lead > 0 ? .24 : .45, .47) }
      if (own) wrist.set(...(s > 0 ? own.right : own.left))
      if (paints) { if (s > 0) wrist.set(.17 + .08 * Math.sin(3 * a), .44 + .1 * Math.sin(2 * a), .47); else wrist.set(-.17, .19, .33) }
      if (flies) wrist.set(s * .05, .34 + s * .05 + .035 * Math.sin(a * 2 + s), .34)
      if (s < 0 && wave) wrist.lerp(target.set(-0.408 + 0.16 * Math.sin(a * 3), 0.921, 0.193), wave)
      if (s > 0 && reach) wrist.lerp(target.set(0.139 + 0.072 * Math.sin(a * 3), 0.291, 0.552), reach)
      if (s < 0 && lean) wrist.lerp(target.set(-0.253, 0.438, 0.572), lean)
      if (panic && s < 0)
        wrist.set(
          -0.55 - 0.14 * Math.sin(a * 5),
          0.77 - struggle * (0.62 + 0.24 * Math.cos(a * 9)),
          0.19 + 0.23 * struggle,
        )
      if (intercept && s < 0) wrist.lerp(target.set(-0.68, 0.49, 0.36), Math.max(1 - stepIn, blow))
      if (fell) wrist.lerp(target.set(s > 0 ? 0.416 : -0.56, s > 0 ? 0.864 : 0.106, 0.092), drop)
      bendArm(upper, lower, s, drop)
    })
    if (fell || panic) {
      if (p === 1 && floorAtRest !== undefined) pelvis.position.y = floorAtRest
      else {
        restOnFloor(pelvis)
        if (p === 1) floorAtRest = pelvis.position.y
      }
    }
    if (released && finalAim && rifle && p > 0.66 && p < 1) {
      const t = ease((p - 0.66) / 0.34)
      figure.updateMatrix()
      pelvis.updateMatrix()
      body.updateMatrix()
      released.copy(figure.matrix).multiply(pelvis.matrix).multiply(body.matrix).invert()
      target.set(0, 0, -landing.centre).applyQuaternion(finalAim)
      target.x += landing.x
      target.z += landing.z
      target.y += landing.y + 0.16 * (1 - t)
      rifle.position.lerp(target.applyMatrix4(released), t)
      inverse.copy(figure.quaternion).multiply(pelvis.quaternion).multiply(body.quaternion).invert().multiply(finalAim)
      rifle.quaternion.slerp(inverse, t)
    }
  })
  model.setPose('idle', 0)
  return model
}

/** Preserve the first intercept transform. With a raptor, keep its muzzle
 * over the shoulder through the blow. Release it to the game after 0.81 s. */
export function stageHit(
  member: AssetInstance,
  at: Vec3,
  facing: number,
  seconds: number,
  raptor?: AssetInstance,
) {
  const t = Math.max(0, seconds)
  member.root.position.copy(at)
  member.root.rotation.set(0, facing, 0)
  member.setPose('death', t)
  if (raptor && t <= 0.81) {
    raptor.root.position
      .set(1.64 - 0.54 * Math.sin((PI * t) / 0.81), 0, -Math.max(0.31, 3.4 - t * 9.5))
      .applyAxisAngle(new T.Vector3(0, 1, 0), facing)
      .add(member.root.position)
    raptor.root.rotation.set(0, facing - 0.93, 0)
    raptor.setPose('leap', Math.max(0, 0.5 - t))
  }
}
