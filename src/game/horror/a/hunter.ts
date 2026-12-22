import * as T from 'three'
import { Cut, loft, type Press } from '../../../assets/looks/brochure/ink.ts'
import { ease } from '../../../assets/looks/brochure/motion.ts'
import type { EntityView } from '../../../contract/view.ts'
import { hide, wound } from './hide.ts'
import { jaws } from './skull.ts'

function carcass(press: Press, frill: boolean) {
  const m = new Cut(press),
    t = new Cut(press),
    n = new Cut(press)
  t.surface = n.surface = m.surface = hide
  const back = '#29363d',
    belly = '#594f41',
    flank = frill ? '#623f2a' : '#294b58'
  const stripe = frill ? '#764030' : '#8b815c'
  loft(
    m,
    [
      [-0.5, 0.06, 0.123, 0.143],
      [-0.26, 0.047, 0.22, 0.231],
      [0, 0.016, 0.277, 0.286],
      [0.167, 0.003, 0.292, 0.274],
      [0.335, -0.03, 0.277, 0.298],
      [0.48, -0.036, 0.256, 0.309],
      [0.573, 0.008, 0.238, 0.255],
      [0.665, 0.043, 0.147, 0.19],
    ],
    (j, i) =>
      i === 0 || i === 11
        ? back
        : i === 4 || i === 7
          ? '#35383a'
          : i === 5 || i === 6
            ? belly
            : (i === 2 || i === 9) && j !== 2
              ? stripe
              : flank,
    12,
  )
  // Elbows are tucked behind the breast. The weight of the wrist
  // folds the three flexors back under it.
  for (const s of [-1, 1]) {
    m.lathe(
      flank,
      [
        [-0.247, 0.047, 0.067, 0.314 * s, 0.29],
        [-0.156, 0.07, 0.105, 0.295 * s, 0.349],
        [-0.01, 0.084, 0.122, 0.246 * s, 0.444],
        [0.091, 0.054, 0.084, 0.184 * s, 0.465],
      ],
      7,
    )
    loft(
      m,
      [
        [0.235, -0.223, 0.036, 0.035, 0.3 * s],
        [0.338, -0.228, 0.064, 0.071, 0.316 * s],
        [0.53, -0.204, 0.052, 0.051, 0.291 * s],
        [0.601, -0.232, 0.039, 0.049, 0.263 * s],
      ],
      '#404446',
      7,
    )
    for (let i = -1; i <= 1; i++) {
      const x = (0.261 + 0.031 * i) * s,
        y = -0.39 + 0.037 * i
      m.lathe(
        (_, b) => (b === 0 ? '#121418' : back),
        [
          [y, 0.003, 0.004, x * 0.94, 0.51 + i * 0.03],
          [y + 0.014, 0.012, 0.027, x, 0.581 + i * 0.021],
          [-0.296, 0.018, 0.032, x, 0.603],
          [-0.203, 0.014, 0.03, 0.263 * s, 0.565],
        ],
        5,
      )
    }
  }
  loft(
    t,
    [
      [-1.91, -0.094, 0.008, 0.016, 0.185],
      [-1.63, -0.087, 0.034, 0.033, 0.116],
      [-1.16, -0.044, 0.052, 0.061, 0.012],
      [-0.803, -0.018, 0.081, 0.083],
      [-0.389, -0.009, 0.127, 0.141],
      [-0.124, 0, 0.172, 0.186],
      [0.137, 0, 0.209, 0.214],
    ],
    (j, i) => (i === 1 || i === 6 ? (j > 2 ? stripe : flank) : i === 0 || i === 7 ? back : flank),
  )
  // Neck is aimed from the breast to a stabilised occiput.
  loft(
    n,
    [
      [-0.101, 0, 0.204, 0.211],
      [0.066, -0.013, 0.198, 0.224],
      [0.24, -0.013, 0.167, 0.194],
      [0.443, 0.011, 0.159, 0.188],
      [0.605, 0.003, 0.14, 0.157],
    ],
    (_, i) => (i === 0 || i === 9 ? back : i === 2 || i === 7 ? stripe : i === 4 || i === 5 ? belly : flank),
    10,
  )
  for (let i = 0; i < 5; i++) {
    const z = 0.41 - i * 0.074
    loft(
      n,
      [
        [z - 0.215, 0.222, 0.003, 0.003],
        [z - 0.101, 0.191, 0.055, 0.045],
        [z + 0.036, 0.128, 0.043, 0.024],
      ],
      i < 2 ? '#632e28' : back,
      5,
    )
  }
  const cut = new Cut(press)
  cut.surface = wound
  cut.lathe(
    '#64171a',
    [
      [-0.241, 0.005, 0.004, 0.338, 0.398],
      [-0.133, 0.036, 0.03, 0.348, 0.411],
      [-0.014, 0.051, 0.085, 0.293, 0.46],
      [0.062, 0.018, 0.034, 0.253, 0.467],
    ],
    6,
  )
  cut.tri('#541015', [0.305, 0.002, 0.519], [0.28, 0.064, 0.5], [0.199, 0.105, 0.63])
  cut.tri('#381319', [0.34, -0.068, 0.457], [0.31, 0.021, 0.506], [0.266, -0.17, 0.55])
  return { rib: m.finish(), neck: n.finish(), tail: t.finish(), tear: cut.finish() }
}

export function hunter(root: T.Object3D, press: Press, frill: boolean) {
  const skull = root.getObjectByName('skull')!
  const trunk = skull.parent!,
    balance = trunk.parent!
  const mandible = root.getObjectByName('mandible')!
  const oldTail = root.getObjectByName('tail')!
  const { head, jaw } = jaws(press, false, frill)
  const { rib, neck, tail, tear } = carcass(press, frill)
  const hips = new T.Group()
  hips.add(rib, neck, tail, head)
  rib.add(tear)
  balance.parent!.add(hips)
  const up = new T.Vector3(0, 0, 1),
    aim = new T.Vector3()
  const rot = new T.Euler()
  const q = new T.Quaternion()
  const clamp = T.MathUtils.clamp
  return (e: EntityView, seconds: number, since: number, phase: number, bite?: number, saving = false) => {
    trunk.visible = false
    hips.position.copy(balance.position)
    hips.quaternion.copy(balance.quaternion)
    const clip = e.clip
    const launch = clip === 'leap'
    const eating = clip === 'eat' || clip === 'mourn'
    const attack = clip === 'attack'
    const hold = e.key === 'opening:raptor' && !launch && clip !== 'run'
    const down = ease(Math.abs(balance.rotation.z) / 1.34)
    // A staged grip needs the exact shoulder, muzzle and tail transforms
    // the kit measured. Follow those same joints as the animal falls.
    const staged =
      saving ||
      bite !== undefined ||
      e.key === 'opening:small' ||
      clip?.startsWith('save') ||
      clip?.startsWith('struggle') ||
      clip?.startsWith('stun') ||
      root.userData.struggleSeconds !== undefined
    const follow = staged ? 1 : down
    const hurt = Math.max(0, 1 - since / 0.49)
    const kick = hurt > 0 ? Math.sin(Math.PI * Math.sqrt(1 - hurt)) : 0
    const jerk = ease((0.113 - since) / 0.091)
    const idle = clip === 'idle' || clip === 'watch' || clip === 'wait'
    const slow = Math.sin(seconds * 2.21 + phase)
    const coil = attack ? ease(1 - e.clipTime / 0.92) : 0
    const walk = clip === 'walk' || clip === 'run' || clip === 'limp' || clip === 'limpRun'
    const turn = rot.setFromQuaternion(q.copy(trunk.quaternion).multiply(skull.quaternion), 'YXZ').y
    const searching = idle || walk || eating || clip === 'lookBack' || clip === 'giveUp'
    const track = searching ? clamp(turn, -1.39, 1.39) : 0
    const wary = !walk && !launch && !eating && down < 1
    // A pair at rest rarely share the same shoulder or height.
    const side = Math.cos(phase) > 0 ? -1 : 1
    const waiting = clip === 'warn' || idle
    const listen = (seconds + phase) % 4.26
    const glance = ease((listen - 1.6) / 0.098) - ease((listen - 2.31) / 0.29)
    // It studies you with one eye. Only line up both jaws on the spring.
    const sight = attack ? 0.59 : waiting ? 0.69 + 0.096 * Math.sin(phase) : 0.46
    const uncoil = launch ? ease((e.clipTime - 0.496) / 0.129) : 0
    const cant = (wary ? (hold ? 0.42 - 0.174 * glance : side * sight) : side * 0.59 * uncoil) * (1 - follow)
    const p = trunk.position
    rib.position.copy(p)
    const lean = (eating ? 0.56 : launch ? -0.12 : 0.04 + 0.081 * coil) * (1 - down)
    rib.rotation.set(lean + 0.056 * kick, 0.4 * trunk.rotation.y + 0.23 * track - cant * 0.64, 0.77 * trunk.rotation.z - 0.251 * kick, 'YXZ')
    rib.quaternion.slerp(trunk.quaternion, follow)
    tear.visible = since < 1.1 || !!root.userData.woundSide
    tear.scale.x = root.userData.woundSide === 1 ? 1 : -1

    const lift = hold
      ? 1.606 - 0.05 * coil
      : attack
        ? 1.456 - 0.256 * coil
        : eating
          ? 0.281 + 0.052 * slow
          : launch
            ? p.y + 0.341 + 0.147 * uncoil
            : walk
              ? 1.24
              : waiting
                ? 1.35 + 0.166 * Math.cos(phase + 0.04)
                : 1.32
    const y = lift + 0.009 * slow + 0.079 * jerk - 0.215 * kick
    const gaze = track + cant + 0.81 * kick
    const reach = hold ? 0.902 : attack ? 1.107 : 1.024
    head.position.set(
      0.42 * Math.sin(track) - (!hold && (waiting || attack) ? 0.098 : 0.305) * cant + 0.126 * kick,
      y,
      p.z + reach - 0.173 * Math.abs(track) - 0.145 * jerk,
    )
    head.position.lerp(aim.copy(skull.position).applyQuaternion(trunk.quaternion).add(p), follow)
    head.rotation.set((eating ? 0.151 : hold ? 0.032 : -0.026) - 0.11 * jerk + 0.119 * kick, gaze, -0.053 - 0.34 * kick + 0.04 * track, 'YXZ')
    head.quaternion.slerp(q, follow)
    head.scale.setScalar(frill ? 1 : 1.08).lerp(skull.scale, follow)
    jaw.rotation.x =
      (launch ? 0.65 * ease((0.64 - e.clipTime) / 0.18) : eating ? 0.17 + 0.12 * slow : 0.004 + 0.009 * (slow + 1)) * (1 - down) +
      0.175 * down +
      0.148 * kick
    if (staged) jaw.rotation.x = clamp(mandible.rotation.x - 0.09, 0.008, 0.68)
    neck.position.set(0, 0.021, 0.505).applyQuaternion(rib.quaternion).add(p)
    aim.subVectors(head.position, neck.position)
    neck.scale.z = aim.length() / 0.574
    neck.quaternion.setFromUnitVectors(up, aim.normalize())
    tail.position.set(0, 0.041, -0.315).applyQuaternion(rib.quaternion).add(p)
    tail.rotation.set(
      -0.013 + 0.064 * oldTail.rotation.x - 0.21 * (attack ? 1 : uncoil) - (waiting ? 0.075 : 0),
      0.51 * oldTail.rotation.y + 0.25 * Math.sin(seconds * 1.52 + phase) * (1 - down) - cant * 1.56 - 0.46 * kick,
      0,
      'YXZ',
    )
    if (follow > 0) {
      q.copy(trunk.quaternion).multiply(oldTail.quaternion)
      tail.quaternion.slerp(q, follow)
    }
  }
}
