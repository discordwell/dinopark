import { carryDart, dartLengths, supportDart } from '../darts.ts'
import { holsterAt, issue, pistolGrip, wield } from '../pistol.ts'
import { hurtVariant, smear } from '../hurt.ts'
import { carryHeavy, supportHeavy } from '../heavy.ts'
import {
  define,
  Cut,
  type Press,
  ink,
  sea,
  paper,
  gold,
  red,
  blue,
  tile,
  PI,
  type Section,
  carry,
  equipment,
  leverHand,
  flareGrip,
  flesh,
  skinLight,
  joint,
  nail,
  loft,
  thumb,
} from '../kit.ts'
import { Euler, Group, MathUtils, Matrix4, Mesh, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { fpLengths, leftAction, releaseTime, throwHand } from '../../../firstperson/pose.ts'
import { JOB } from '../../../../core/data/breach.ts'

/** How far the fist goes round from the middle of a wheel as it stands in the frame, 0.6 m before the eye, and how low the all-clear's hub stands there; ROOM_ART.grip says which wheel is which. */
const WHEEL_REACH = 0.12
const LOW_HUB = -0.24
const HIGH_WHEEL = 8

const coal = '#060b10',
  amber = '#ffc653'

/**
 * Look round eighteen (round seventeen's own finding: a pull is made from any side, often facing away from the lever, and
 * the fist then "grips at the centre with no lever in view, which reads as holding nothing"): what the fist holds through
 * a pull, the lever's own handle in small, a coal bar faced with its amber glass, on a cable running down out of the
 * frame. The bar runs out of the fist to the right, and its glass there reads the pull's seconds (JOB.pullSeconds): dim
 * at the grip, lit from the fist outward, coal ticks between the seconds. So the hand says what it holds and how far it
 * has gone whichever way you face. The handle is cut into the left fist itself, one mesh per `PULL_STEPS`th of the pull,
 * so the hands keep their four draws (opening.test.ts); in the handle's frame the fist is at the origin.
 */
const PULL_STEPS = 2 * JOB.pullSeconds
function pullHandle(press: Press, lit: number) {
  const seconds = JOB.pullSeconds,
    [from, to] = [0.045, 0.19],
    step = (to - from) / seconds,
    mid = from + (to - from) * lit
  const m = new Cut(press)
  m.surface = tile.leaflet
  m.box(coal, (to - 0.05) / 2, 0, 0, to + 0.06, 0.036, 0.03)
  // The cable, from under the fist down and away out of the frame.
  m.beam(coal, [0.01, -0.01, -0.005], [0.06, -0.5, -0.25], 0.014)
  // Ticks between the seconds, flat and proud of the glass, so nothing lies flat on anything else.
  for (let k = 1; k < seconds; k++) m.panel(coal, from + step * k, 0, 0.021, 0.006, 0.03)
  // The glass in two pieces that meet where the pull has got to: lit from the fist, dim beyond.
  m.surface = tile.lens
  if (mid > from) m.panel(amber, (from + mid) / 2, 0, 0.019, mid - from, 0.024)
  if (mid < to) m.panel('#4a3512', (mid + to) / 2, 0, 0.019, to - mid, 0.024)
  return m.finish(false).geometry
}

/** Where the handle lies in the left fist's own frame through a pull: across the fist, its cable down and away. */
const HANDLE_IN_FIST = new Matrix4()
  .makeRotationFromEuler(new Euler(1.7, -0.2, 1.4))
  .invert()
  .multiply(new Matrix4().makeRotationFromEuler(new Euler(0.5, 0, 0.3)).setPosition(-0.01, 0.022, -0.012))

function sleeve(press: Press) {
  const m = new Cut(press)
  // The forearm runs from elbow to wrist in local +Y. Stack two
  // interrupted bands of uniform piping over a wide turned-back cuff.
  m.surface = tile.leaflet
  m.lathe(
    (i, j) => [ink, sea, i % 3 === 1 ? sea : blue, ink, sea, gold, ink, paper, red, flesh, skinLight][j]!,
    [
      [0, 0.068, 0.066],
      [0.04, 0.072, 0.069],
      [0.119, 0.065, 0.065],
      [0.165, 0.063, 0.064],
      [0.18, 0.054, 0.055],
      [0.192, 0.06, 0.06],
      [0.201, 0.059, 0.058],
      [0.208, 0.058, 0.058],
      [0.236, 0.054, 0.054],
      [0.244, 0.052, 0.051],
      [0.255, 0.037, 0.039],
      [0.298, 0.034, 0.038],
    ],
    10,
  )
  return m.finish(false)
}

function hand(press: Press, s: number, open: boolean) {
  const m = new Cut(press)
  m.surface = tile.leaflet
  loft(
    m,
    [
      [-0.044, 0.024, 0.029, 0.021, s * 0.019],
      [-0.024, 0.02, 0.044, 0.038, s * 0.017],
      [0.008, 0.014, 0.042, 0.051, s * 0.014],
      [0.037, 0.001, 0.036, 0.046],
      [0.051, -0.012, 0.033, 0.034],
    ],
    (_, i) => (i === 0 || i === 7 ? skinLight : i === 3 || i === 4 ? joint : flesh),
    10,
  )
  for (let i = 0; i < 4; i++) {
    const y = 0.06 - 0.026 * i,
      length = [0.079, 0.091, 0.084, 0.067][i]!
    const x = 0.032 - (i === 3 ? 0.012 : 0)
    // Taper from the broad second phalanx. Even at rest, leave a gap
    // between index and thumb and let the little finger fold in first.
    const profile: Section[] = open
      ? [
          [-length, y + 0.017 * (1 - i), 0.008, 0.009, s * (x + 0.003)],
          [-length + 0.015, y + 0.015 * (1 - i), 0.011, 0.011, s * x],
          [-length * 0.53, y + 0.009 * (1 - i), 0.012, 0.012, s * (x + 0.003)],
          [-0.022, y, 0.013, 0.013, s * x],
          [0.002, y, 0.013, 0.014, s * 0.028],
        ]
      : [
          [-0.014, y - 0.006, 0.007, 0.009, -s * 0.037],
          [-0.022, y - 0.005, 0.011, 0.011, -s * 0.038],
          [-0.052, y - 0.002, 0.012, 0.012, -s * 0.027],
          [-0.062, y + 0.002, 0.014, 0.013, s * 0.002],
          [-0.046, y + 0.004, 0.014, 0.013, s * x],
          [-0.026, y, 0.014, 0.014, s * (x + 0.008)],
          [0.003, y - 0.003, 0.013, 0.014, s * (x + 0.006)],
        ]
    loft(m, profile, (row, i) => (i === 4 || i === 5 ? joint : row === 2 || i === 0 ? skinLight : flesh), 7)
    if (open)
      m.at([s * x, y + 0.014 * (1 - i), -length + 0.01], (-s * PI) / 2, () =>
        m.panel(nail, 0, 0, 0, 0.015, 0.012),
      )
    if (!open) {
      m.at([s * -0.041, y - 0.002, -0.022], -s * 0.81, () => {
        m.panel(nail, 0, 0, 0.005, 0.012, 0.012)
        m.panel(joint, 0.002, -0.011, 0.003, 0.012, 0.002)
      })
    }
    if (!open && i < 3)
      m.tri(joint, [s * 0.03, y - 0.002, 0.026], [s * 0.031, y - 0.005, 0.026], [s * 0.013, y - 0.03, 0.044])
  }
  m.at([s * -0.028, 0.034, 0.035], s * 0.17, () => thumb(m, s), 1, s * (open ? 0.73 : 0.57), -0.51)
  return m.finish(false)
}

export default define('fp.hands', (press,variant) => {
  const dart = variant === 8 || variant === 9
  const last = variant === 9
  const pistol = variant === 4 || variant === 4 + hurtVariant
  const heavy = press.night && (variant === 1 || variant === hurtVariant + 1)
  const rig = new Group(),
    gun = new Group(),
    up = new Vector3(0, 1, 0),
    delta = new Vector3(),
    release = new Vector3(),
    grip = new Group()
  const arms = [-1, 1].map((s) => {
    const arm = sleeve(press),
      palm = new Group()
    const curled = hand(press, s, false),
      extended = s === -1 || pistol ? hand(press, s, true) : null
    if (press.night && (variant === hurtVariant || variant === hurtVariant + 1 || variant === 4 + hurtVariant)) {
      smear(arm, 'sleeve', s)
      smear(curled, 'hand', s)
      if (extended) smear(extended, 'hand', s)
    }
    palm.add(curled)
    if (extended) palm.add(extended)
    // The left fist through a pull, the handle in it (pullHandle), one per step of the pull.
    curled.updateMatrix()
    const holding = !dart && s < 0
      ? Array.from({ length: PULL_STEPS + 1 }, (_, i) => {
          const mesh = new Mesh(mergeGeometries([curled.geometry.clone().applyMatrix4(curled.matrix), pullHandle(press, i / PULL_STEPS).applyMatrix4(HANDLE_IN_FIST)]), curled.material)
          palm.add(mesh)
          return mesh
        })
      : []
    rig.add(arm, palm)
    return { s, arm, palm, curled, extended, holding }
  })
  return equipment(rig, { ...fpLengths, ...issue, approach: 2, raise: dartLengths.raise, ...(dart ? dartLengths : {}), turn: 1 }, (clip, t) => {
    // Branch home/room-art: the left fist on a wheel, `t` the turns it has made, clockwise from its lowest; from
    // HIGH_WHEEL turns up the same on a wheel that stands higher in the frame. The gun keeps its carry.
    const turning = clip === 'turn' ? t : null
    if (turning !== null) {
      clip = 'hold'
      t = 0
    }
    // Work backwards from the actual first pickup pose. The left cuff
    // disappears below the print before its hidden pose is restored.
    const walking = clip === 'approach'
    const step = walking ? MathUtils.clamp(t, 0, 2) : 2
    if (walking) {
      clip = 'takePistol'
      t = 0
    }
    if (dart) carryDart(gun,clip,t,last)
    else if (pistol) wield(gun, clip, t)
    else if (heavy) carryHeavy(gun,clip,t)
    else carry(gun, clip, t)
    const action = leftAction(clip, t)
    for (const { s, arm, palm, curled, extended, holding } of arms) {
      if (pistol) {
        const down = (clip === 'takeMap' && t >= holsterAt + issue.lower) || (clip === 'lower' && t >= issue.lower)
        arm.visible = palm.visible = s === 1 ? !down : clip === 'hold' || clip === 'throw' || clip === 'interact'
      }
      if (pistol && s === 1) {
        const reach = clip === 'takePistol' ? MathUtils.smoothstep(t, 0, pistolGrip) : 1
        palm.position.set(0.006, -0.054, 0.012).applyQuaternion(gun.quaternion).add(gun.position)
        palm.position.lerp(release.set(0.247, -0.203, -0.34), 1 - reach)
        palm.quaternion.copy(gun.quaternion)
        palm.rotateY(-0.81 * (1 - reach))
        palm.rotateZ(-0.18)
        extended!.visible = reach < 1
        curled.visible = !extended!.visible
      } else if (s === 1) {
        palm.position.set(0.013, -0.017, 0.023).applyQuaternion(gun.quaternion).add(gun.position)
        palm.quaternion.copy(gun.quaternion)
        palm.rotateY(0.09)
        palm.rotateZ(-0.34)
        if (clip === 'armAtDoor') {
          const drop = MathUtils.smoothstep(t, 0, .28)
          palm.position.lerp(release.set(.17, -.078, -.58), 1-drop)
          palm.rotateX(.71 * (1-drop))
        }
        if (clip === 'interact') palm.position.y -= 0.117 * action
      } else {
        flareGrip(palm, clip === 'armAtDoor' ? 0 : t)
        palm.rotation.set(-0.18, -0.36, 0.34)
        if (clip === 'armAtDoor') {
          const touch = MathUtils.smoothstep(t, .12, .49)
          const free = MathUtils.smoothstep(t, .98, 1.36)
          grip.position.set(-.035, .018, -.345).applyQuaternion(gun.quaternion).add(gun.position)
          grip.position.lerp(release.set(-.16, -.09, -.59), 1-touch)
          grip.quaternion.copy(gun.quaternion)
          grip.rotateZ(.92)
          grip.rotateX(.8 * (1-touch))
          palm.position.lerp(grip.position, 1-free)
          palm.position.y -= .084 * Math.sin(Math.PI*free)
          palm.quaternion.slerp(grip.quaternion, 1-free)
        } else if (clip === 'hold') {
          // Round sixteen (look): closed on the lever's handle and down with it, a fist and a sleeve, not open fingers.
          leverHand(palm.position, t)
          palm.rotation.set(1.7, -0.2, 1.4)
          if (turning !== null) {
            const high = turning >= HIGH_WHEEL
            const angle = -PI / 2 - 2 * PI * (high ? turning - HIGH_WHEEL : turning)
            palm.position.set(WHEEL_REACH * Math.cos(angle), WHEEL_REACH * Math.sin(angle) + (high ? 0 : LOW_HUB), -0.6)
          }
        } else if (clip === 'interact') {
          palm.position.lerp(new Vector3(0.191, -0.175, -0.68), action)
          palm.rotation.set(0.12 + action * 1.02, -0.41, 0.31 - action * 1.56)
        } else if (clip === 'throw') {
          const u = MathUtils.clamp(t / fpLengths.throw, 0, 1)
          throwHand(palm.position, u)
          palm.rotation.set(-0.12 + 0.46 * action, -0.21, 0.22 + 0.7 * action)
        } else if (dart) {
          const reach = supportDart(palm.position,clip,t,last)
          palm.position.applyQuaternion(gun.quaternion).add(gun.position)
          palm.quaternion.copy(gun.quaternion)
          palm.rotateZ(.52-reach*.93)
        } else if (heavy) {
          supportHeavy(palm.position,t,clip === 'reload').applyQuaternion(gun.quaternion).add(gun.position)
          palm.quaternion.copy(gun.quaternion)
          palm.rotateZ(.25)
        } else if (clip === 'reload') {
          const target = new Vector3(-0.054, -0.142, -0.146).applyQuaternion(gun.quaternion).add(gun.position)
          palm.position.lerp(target, action)
        }
        extended!.visible =
          (clip === 'armAtDoor' && t < .43) || (clip === 'interact' && action > 0.16) || (clip === 'throw' && t > fpLengths.throw * releaseTime)
        curled.visible = !extended!.visible
        // Round eighteen (look): through a pull the fist holds the handle, its glass lit as far as the pull has gone.
        // Out of one each is folded to a point in the fist, so it does not reach past the hands' bounds (the display
        // stand measures hidden parts too).
        const shown = clip === 'hold' && turning === null ? Math.min(PULL_STEPS, Math.floor(MathUtils.clamp(t, 0, 1) * PULL_STEPS)) : -1
        holding.forEach((mesh, i) => {
          mesh.visible = i === shown
          mesh.scale.setScalar(i === shown ? 1 : 1e-4)
        })
        if (shown >= 0) curled.visible = false
      }
      arm.position.set(s * 0.321, -0.316, -0.212)
      if (pistol && step < 2) {
        const swing = s * Math.cos(2 * PI * (step - .12) / .94)
        const walk = 1 - MathUtils.smoothstep(step, 1.29, 1.75)
        const reach = MathUtils.smoothstep(step, 1.51, 2)
        const stride = swing * walk
        arm.visible = palm.visible = s > 0 || step < 1.75
        release.set(s * (.295 - .052 * stride), -.303 + .075 * stride, -.38 - .13 * stride)
        grip.rotation.set(-.57 + .27 * stride, s * .45, -s * 1.05)
        palm.position.lerp(release, s < 0 ? 1 : 1 - reach)
        palm.quaternion.slerp(grip.quaternion, s < 0 ? 1 : 1 - reach)
        arm.position.z -= .055 * stride
        // Relax the fist below the frame before reaching into the shelf.
        extended!.visible = step >= 1.52
        curled.visible = !extended!.visible
      }
      if (s < 0 && clip === 'interact') arm.position.y -= action * 0.118
      if (s < 0 && clip === 'throw') arm.position.y += action * 0.163
      delta.set(0, -0.017, 0.045).applyQuaternion(palm.quaternion).add(palm.position).sub(arm.position)
      arm.scale.y = delta.length() / 0.29
      arm.quaternion.setFromUnitVectors(up, delta.normalize())
    }
  }, true)
})
