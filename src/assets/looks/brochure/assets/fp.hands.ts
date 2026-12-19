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
import { Group, MathUtils, Vector3 } from 'three'
import { fpLengths, leftAction, releaseTime, throwHand } from '../../../firstperson/pose.ts'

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
  const heavy = press.night && (variant === 1 || variant === hurtVariant + 1)
  const rig = new Group(),
    gun = new Group(),
    up = new Vector3(0, 1, 0),
    delta = new Vector3()
  const arms = [-1, 1].map((s) => {
    const arm = sleeve(press),
      palm = new Group()
    const curled = hand(press, s, false),
      extended = s === -1 ? hand(press, s, true) : null
    if (press.night && (variant === hurtVariant || variant === hurtVariant + 1)) {
      smear(arm, 'sleeve', s)
      smear(curled, 'hand', s)
      if (extended) smear(extended, 'hand', s)
    }
    palm.add(curled)
    if (extended) palm.add(extended)
    rig.add(arm, palm)
    return { s, arm, palm, curled, extended }
  })
  return equipment(rig, fpLengths, (clip, t) => {
    if (heavy) carryHeavy(gun,clip,t)
    else carry(gun, clip, t)
    const action = leftAction(clip, t)
    for (const { s, arm, palm, curled, extended } of arms) {
      if (s === 1) {
        palm.position.set(0.013, -0.017, 0.023).applyQuaternion(gun.quaternion).add(gun.position)
        palm.quaternion.copy(gun.quaternion)
        palm.rotateY(0.09)
        palm.rotateZ(-0.34)
        if (clip === 'interact') palm.position.y -= 0.117 * action
      } else {
        flareGrip(palm, t)
        palm.rotation.set(-0.18, -0.36, 0.34)
        if (clip === 'hold') {
          // Round sixteen (look): closed on the lever's handle and down with it, a fist and a sleeve, not open fingers.
          leverHand(palm.position, t)
          palm.rotation.set(1.7, -0.2, 1.4)
        } else if (clip === 'interact') {
          palm.position.lerp(new Vector3(0.191, -0.175, -0.68), action)
          palm.rotation.set(0.12 + action * 1.02, -0.41, 0.31 - action * 1.56)
        } else if (clip === 'throw') {
          const u = MathUtils.clamp(t / fpLengths.throw, 0, 1)
          throwHand(palm.position, u)
          palm.rotation.set(-0.12 + 0.46 * action, -0.21, 0.22 + 0.7 * action)
        } else if (heavy) {
          supportHeavy(palm.position,t,clip === 'reload').applyQuaternion(gun.quaternion).add(gun.position)
          palm.quaternion.copy(gun.quaternion)
          palm.rotateZ(.25)
        } else if (clip === 'reload') {
          const target = new Vector3(-0.054, -0.142, -0.146).applyQuaternion(gun.quaternion).add(gun.position)
          palm.position.lerp(target, action)
        }
        extended!.visible =
          (clip === 'interact' && action > 0.16) || (clip === 'throw' && t > fpLengths.throw * releaseTime)
        curled.visible = !extended!.visible
      }
      arm.position.set(s * 0.321, -0.316, -0.212)
      if (s < 0 && clip === 'interact') arm.position.y -= action * 0.118
      if (s < 0 && clip === 'throw') arm.position.y += action * 0.163
      delta.set(0, -0.017, 0.045).applyQuaternion(palm.quaternion).add(palm.position).sub(arm.position)
      arm.scale.y = delta.length() / 0.29
      arm.quaternion.setFromUnitVectors(up, delta.normalize())
    }
  }, true)
})
