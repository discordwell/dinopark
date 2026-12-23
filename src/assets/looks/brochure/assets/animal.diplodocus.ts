import { breakdown, recoil } from '../answers.ts'
import { define, animal, loft, ease, eyes, hide, sides, cream, gold, ink, mint, paper, plain, tile, type Cut } from '../kit.ts'
import * as T from 'three'

const lagoonOf = (night: boolean) => night ? '#369ed5' : '#258cf6'
const deep = '#29428a',
  surf = '#64ebed'

// Each ring travels with a vertebra, at constant spacing. Re-solve from
// the base on each sample so even a seek straight to the rail is repeatable.
function spine(cut: Cut, spacing: number, radii: number[]) {
  const lagoon = lagoonOf(cut.night)
  loft(
    cut,
    radii.map((r, i) => [spacing * i, 0, r, r * 1.07]),
    (j, i) =>
      i === 3 || i === 4
        ? cream
        : i === 0 || i === 7
          ? plain(cut.press, spacing < 0 ? 'tail' : 'all', j % 3 === 0 ? gold : deep, surf)
          : i === 2 || i === 5
            ? lagoon
            : j % 3 === 0
              ? plain(cut.press, spacing < 0 ? 'tail' : 'all', deep, lagoon)
              : plain(cut.press, spacing < 0 ? 'tail' : 'all', surf, lagoon),
    8,
  )
  const bones = radii.map(() => new T.Matrix4())
  const origin = new T.Vector3(),
    p = new T.Vector3(),
    angles = new T.Euler(0, 0, 0, 'YXZ')
  let rest: T.BufferAttribute
  return (mesh: T.Mesh, pitch: (i: number) => number, yaw: (i: number) => number) => {
    const geo = mesh.geometry
    const pos = geo.getAttribute('position') as T.BufferAttribute
    rest ??= pos.clone()
    origin.set(0, 0, 0)
    bones.forEach((m, i) => {
      m.makeRotationFromEuler(angles.set(-pitch(i), yaw(i), 0, 'YXZ')).setPosition(origin)
      if (i < bones.length - 1) origin.set(0, 0, spacing).applyMatrix4(m)
    })
    for (let j = 0; j < pos.count; j++) {
      p.fromBufferAttribute(rest, j)
      // What stands between two rings, a plate or a feather, goes with the nearer.
      const i = Math.min(bones.length - 1, Math.max(0, Math.round(p.z / spacing)))
      p.z -= spacing * i
      p.applyMatrix4(bones[i]!)
      pos.setXYZ(j, p.x, p.y, p.z)
    }
    // The night's own body goes by the same joints (src/game/horror/beast.ts).
    mesh.userData.joints = bones
    pos.needsUpdate = true
    geo.computeVertexNormals()
    geo.boundingBox = null
    geo.computeBoundingSphere()
    return origin
  }
}

export default define('animal.diplodocus', (press) => {
  const lagoon = lagoonOf(press.night)
  const trunk = hide(press),
    tail = hide(press),
    neck = hide(press),
    head = hide(press)
  if (press.night) trunk.surface = tile.flank
  loft(
    trunk,
    [
      [-3.68, 0, 0.86, 0.98],
      [-2.96, 0.07, 1.21, 1.38],
      [-2.31, 0.07, 1.48, 1.64],
      [-1.53, 0, 1.62, 1.88],
      [-0.89, -0.063, 1.68, 1.88],
      [-0.14, -0.16, 1.69, 1.79],
      [0.63, -0.23, 1.59, 1.66],
      [1.36, -0.26, 1.42, 1.43],
      [2.07, -0.21, 1.27, 1.19],
      [2.96, 0, 0.8, 0.79],
    ],
    (j, i) =>
      i >= 4 && i <= 7
        ? cream
        : i === 0 || i === 11
          ? plain(press, 'all', deep, surf)
          : i === 3 || i === 8
            ? lagoon
            : j % 3 === 1
              ? plain(press, 'all', deep, i === 1 || i === 10 ? surf : lagoon)
              : i === 1 || i === 10
                ? surf
                : lagoon,
    12,
  )
  trunk.surface = tile.hide
  trunk.endShadow()
  for (const side of sides) {
    for (let i = 0; i < 5; i++) {
      const z = i * 1.1 - 2.29
      const x = side * (1.53 - 0.076 * z * z)
      trunk.lathe(
        i % 2 ? mint : gold,
        [
          [0.11, 0.09, 0.086, x, z],
          [0.46, 0.196, 0.312, x, z - 0.07],
          [0.83, 0.106, 0.099, x * 0.917, z - 0.27],
        ],
        press.night ? 4 : 5,
      )
    }
  }
  const crane = spine(
    neck,
    0.93,
    [0.87, 0.761, 0.663, 0.584, 0.499, 0.442, 0.406, 0.367, 0.334, 0.322, 0.338],
  )
  const whip = spine(tail, -0.88, [1.16, 0.941, 0.79, 0.65, 0.54, 0.429, 0.338, 0.236, 0.167, 0.09, 0.024])
  loft(
    head,
    [
      [-0.31, 0, 0.3, 0.32],
      [0.11, 0.023, 0.542, 0.529],
      [0.47, 0, 0.493, 0.467],
      [0.72, -0.078, 0.371, 0.297],
      [1.09, -0.096, 0.401, 0.279],
      [1.34, -0.142, 0.318, 0.185],
    ],
    (j, i) => (i === 4 || i === 5 ? cream : j >= 3 ? mint : i === 0 || i === 9 ? gold : lagoon),
    10,
  )
  if (press.night) head.surface = tile.display
  loft(
    head,
    [
      [0.37, -0.278, 0.38, 0.213],
      [0.75, -0.296, 0.314, 0.181],
      [1.16, -0.3, 0.344, 0.137],
      [1.29, -0.28, 0.23, 0.088],
    ],
    (_, i) => (i === 0 || i === 7 ? ink : paper),
    8,
  )
  head.surface = tile.hide
  head.endShadow()
  eyes(head, [0.482, 0.067, 0.324], 0.164)
  for (const s of sides) {
    head.beam(deep, [s * 0.479, 0.23, 0.179], [s * 0.413, 0.236, 0.478], 0.073)
    head.beam(ink, [s * 0.285, 0.104, 1.055], [s * 0.25, 0.044, 1.214], 0.082)
    if (press.night) {
      // Wet stalks still trailing from the riverbank.
      head.surface = tile.enamel
      head.beam('#787968', [s * 0.314, -0.243, 1.122], [s * 0.384, -0.89, 1.11 + s * 0.14], 0.038)
      head.tri(
        '#576052',
        [s * 0.38, -0.84, 1.11 + s * 0.14],
        [s * 0.4, -1.36, 1.2],
        [s * 0.472, -0.974, 1.271],
      )
    }
  }
  const browse = [0.28, 0.45, 0.64, 0.83, 1.06, 1.11, 1.03, 0.73, 0.32, -0.09, -0.11]
  const feed = [0.41, 0.47, 0.55, 0.6, 0.62, 0.55, 0.4, 0.25, -0.04, -0.42, -0.42]
  // Fold the neck sideways before dropping the face. A straight reach
  // would put the muzzle behind the camera at the 10 m shadow distance.
  const arch = [0.98, 0.95, 0.78, 0.51, 0.16, -0.26, -0.67, -1.1, -1.15, -0.64, -0.2]
  const stoop = [1.15, 1.08, 0.8, -0.025, -0.59, -1.14, -1.41, -1.4, -1.08, -0.45, -0.1]
  const hook = [0.8, 1.05, 1.06, 0.56, -0.36, -1.14, -1.4, -1.36, -1.04, -0.56, 0]
  const curl = [1.43, 1.68, 1.81, 1.65, 1.22, 0.39, -0.5, -1.2, -1.55, -1.76, -1.75]
  // The upper neck uncoils as it loses weight. At rest its crest is
  // below the back, with the muzzle still braced above the paving.
  const lowArc = [0.15, 0.21, 0.21, 0.04, -0.12, -0.34, -0.34, -0.21, -0.05, 0.13, 0.12]
  const rearHip = -1.95
  return animal(press, {
    kind: 'diplodocus',
    stun: 'animal.diplodocus',
    trunk,
    neck,
    head,
    tail,
    height: 3.67,
    withers: [0, 0, 2.41],
    poll: [0, 0, 0],
    eyes: .324,
    reach: 9.3,
    rump: [0, 0, -3.12],
    rear: { x: 1.08, y: 3.67, z: rearHip, width: 0.759 },
    front: { x: 0.942, y: 3.24, z: 1.88, width: 0.634 },
    skin: lagoon,
    sock: deep,
    periods: [2.35, 1.37, 4.3],
    charge: true,
    warn: 4.2,
    stamp: press.night,
    pose({ stun, clip, time, cycle, trunk, neck, tail, head, wave, phase, hit, alert, dazed, run, fall, eat }) {
      if (clip === 'limp' || clip === 'stumble') {
        // Sag out in front, with the last joints trailing the slump.
        // Keep the long tail low and hooked around the good side.
        const { hitch, buckle } = breakdown(cycle)
        const end = crane(neck,
          i => .41 - .16 * Math.min(i, 6) + .18 * Math.max(i - 6, 0) + .086 * hitch + .075 * buckle,
          i => .24 * Math.sin(.52 * i) + .12 * wave)
        head.position.copy(end)
        head.rotation.set(.14 + .17 * buckle, -.23 + .12 * wave, -.16 * hitch)
        whip(tail, i => -.18 + .052 * i - .19 * buckle,
          i => (.026 + .079 * hitch) * i + .1 * Math.sin(phase - i * .32))
        return
      }
      if (stun) {
        // Take the weight off the near forefoot. Lay the long S out on
        // the far side of the man, keeping the muzzle clear of the eye.
        const { folded, inhale, test, up, wave, snap, startle, turn, limp } = stun
        neck.quaternion.copy(trunk.quaternion).invert()
        const drop = 0.042 + 0.278 * folded + 0.116 * up + 0.052 * startle + 0.026 * inhale + 0.059 * Math.sin(Math.PI * folded)
        // Pull the snout back as the shot turns it, before the guard
        // crosses. His running silhouette must clear the lower jaw.
        const coil = ease(2.65 * turn)
        const end = crane(neck, i => stoop[i]! + drop +
          (lowArc[i]! - stoop[i]! - 0.32) * folded +
          (i > 4 ? 0.18 * test - 0.025 * limp + 0.025 * wave : 0),
        i => hook[i]! * (1 - coil) + curl[i]! * coil + 0.09 * snap + 0.065 * wave)
        head.position.copy(end)
        head.rotation.set(0.03 + 0.12 * up - 0.19 * test - 0.09 * inhale,
          -0.52 * snap - 1.05 * turn + 0.08 * wave, 0.15 * folded)
        tail.quaternion.copy(trunk.quaternion).invert()
        whip(tail, i => 0.26 - 0.046 * i - 0.082 * folded, i => 0.034 * i * (wave + folded + 0.38 * inhale))
        return
      }
      if (clip === 'attack' && press.night) {
        // Rock about the rear axle. Sink into the loaded legs before
        // lifting, then let the neck and tail counter the rising chest.
        const load = Math.sin(Math.PI * Math.min(1, cycle / 0.24)) ** 2
        const pitch = 0.405 * hit
        trunk.rotation.set(-pitch, 0, 0)
        trunk.position.set(
          0,
          3.67 - 0.16 * load - rearHip * Math.sin(pitch),
          rearHip * (1 - Math.cos(pitch)) - 0.47 * hit,
        )
        // Fold the S back beside the raised feet at prey height. Let the
        // skull drop ahead of the feet on the way down.
        const end = crane(
          neck,
          (i) => stoop[i]! - 0.26 * hit,
          (i) => hook[i]! * 1.77 - (i < 4 ? 0.56 : 0.12),
        )
        head.position.copy(end)
        head.rotation.set(pitch + 0.16 * hit, 0.17, 0)
        whip(
          tail,
          (i) => 0.26 - 0.046 * i - 0.58 * pitch,
          (i) => 0.024 * i * hit,
        )
        return
      }
      if (press.night && (clip === 'eat' || eat > 0)) {
        // With the deck behind it, feed from ground level. Preserve
        // the same arc length as the lowered warning, including the turn.
        const end = crane(
          neck,
          (i) => stoop[i]! + .097 + .041 * wave + .34 * (clip === 'eat' ? 0 : 1 - eat),
          (i) => hook[i]! * (clip === 'eat' ? 1 : .95),
        )
        head.position.copy(end)
        head.rotation.set(0.12 - 0.095 * wave, -0.1 * end.x, -0.03 * wave)
        whip(
          tail,
          (i) => 0.26 - 0.046 * i,
          (i) => i * 0.04 * Math.sin(phase - i * 0.3),
        )
        return
      }
      if (clip === 'warn') {
        const down = ease(time / 0.85)
        trunk.rotation.set(0, 0, 0)
        const end = crane(
          neck,
          (i) => arch[i]! * (1 - down) + stoop[i]! * down,
          (i) => hook[i]! + (press.night ? 0.055 * wave * Math.sin(i) : 0),
        )
        head.position.copy(end)
        head.rotation.set(0.19 * (1 - down) + 0.035, -0.1 * end.x, -0.03 * wave)
        whip(
          tail,
          (i) => 0.26 - 0.046 * i,
          (i) => i * 0.04 * Math.sin(phase - i * 0.3),
        )
        return
      }
      // The shock reaches the root of the neck first. Curl the last
      // joints back down as the breast rises to keep the chin in view.
      const shock = clip === 'flinch' ? recoil(time) : null
      const stretch = clip === 'charge' ? 0.95 : run ? 0.53 : hit
      const low = eat + stretch + fall * 0.72 + dazed * 0.66
      const free = 1 - eat
      trunk.rotation.x = trunk.rotation.x * free + 0.053 * stretch
      trunk.rotation.y *= free
      trunk.position.x *= free
      // Tuck under the canopy before reaching forward through the last
      // half metre. Keep the arc length through the turn.
      const tuck = 4 * eat * free
      const end = crane(
        neck,
        (i) =>
          (shock ? (i < 6 ? .085 : -.48) * shock.lash : 0) +
          browse[i]! * (1 - low) +
          feed[i]! * low +
          tuck * (i < 3 ? 0.31 : i >= 7 ? -0.4 : 0) +
          alert * 0.22 +
          free * 0.042 * Math.sin(phase - 0.29 * i) -
          0.19 * stretch,
        (i) => free * ((0.096 * wave * i) / 10 + 0.22 * hit),
      )
      head.position.copy(end)
      head.rotation.set(
        0.12 + eat * (0.18 + 0.048 * Math.sin(phase * 5)) + 0.076 * wave * free + 0.19 * dazed + 0.21 * alert,
        (0.386 * wave + 0.117) * (1 - alert) * free,
        0.067 * wave + 0.12 * dazed,
      )
      whip(
        tail,
        (i) => 0.26 - 0.046 * i + 0.045 * Math.sin(phase - i * 0.53) + 0.1 * hit,
        (i) => i * 0.05 * Math.sin(phase - i * 0.288) + hit * i * 0.144,
      )
    },
  })
})
