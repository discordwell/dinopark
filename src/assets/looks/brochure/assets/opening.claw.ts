import { define, Cut, type V, type Press, paper, cream, gold, tile, instance, red, loft } from '../kit.ts'
import { Group, MathUtils, Vector3 } from 'three'

const rust = '#f27929',
  umber = '#98353b',
  bar = '#3f293d',
  throat = '#ffe399'
const horn = '#191a21',
  edge = '#766f67'

// Body stock fades to black below the apex's belly. Carry the same bars
// through the tear in the reflected-light stock so they reach the guard.
function wrist(m: Cut) {
  m.surface = m.night ? tile.leaflet : tile.hide
  loft(
    m,
    [
      [-4.49, 1.88, 0.45, 0.44],
      [-3.76, 1.77, 0.48, 0.48],
      [-3.38, 1.61, 0.46, 0.46],
      [-2.74, 1.29, 0.44, 0.39],
      [-2.51, 1.14, 0.4, 0.38],
      [-1.96, 0.97, 0.32, 0.33],
      [-1.74, 0.92, 0.31, 0.32],
      [-1.29, 0.74, 0.3, 0.29],
      [-0.98, 0.72, 0.34, 0.32],
      [-0.69, 0.689, 0.47, 0.33],
      [-0.35, 0.728, 0.55, 0.25],
      [-0.14, 0.693, 0.42, 0.19],
    ],
    (j, i) =>
      i === 4 || i === 5
        ? throat
        : j % 2
          ? bar
          : i === 3 || i === 6
            ? umber
            : i === 0 || i === 9
              ? gold
              : rust,
    10,
  )
  for (let j = 0; j < 6; j++) {
    const z = -1.12 - j * 0.56,
      y = 0.98 + j * 0.219
    m.lathe(
      (i) => (i > 1 ? bar : umber),
      [
        [y, 0.126, 0.24, 0, z],
        [y + 0.27, 0.036, 0.08, 0, z - 0.14],
      ],
      5,
      false,
    )
  }
  // Opposed pad. The man's back rests against this, behind the three hooks.
  m.surface = m.night ? tile.leaflet : tile.hide
  m.lathe(
    (i, j) => (j === 0 ? horn : i < 2 ? cream : bar),
    [
      [0.003, 0.046, 0.039, -0.02, -0.19],
      [0.075, 0.119, 0.14, -0.07, -0.43],
      [0.24, 0.25, 0.19, -0.08, -0.54],
      [0.49, 0.32, 0.28, 0, -0.64],
    ],
  )
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = s * (0.31 + 0.043 * Math.abs(i - 3)),
        z = -0.5 - i * 0.26,
        y = 0.51 + i * 0.067
      m.tri(
        i % 2 ? umber : rust,
        [x, y + 0.17, z - 0.15],
        [x * 1.08, y, z + 0.14],
        [x * 0.9, y - 0.14, z - 0.06],
      )
    }
}

// Each flexor carries a row of broad shields. Wider at the base, with a
// dark hinge-line between shields to retain the bend at 180 rows.
function digit(m: Cut) {
  m.surface = tile.leaflet
  loft(
    m,
    [
      [0, 0, 0.171, 0.167],
      [0.13, 0.018, 0.202, 0.185],
      [0.27, 0.014, 0.18, 0.16],
      [0.42, 0.023, 0.142, 0.145],
      [0.54, 0.04, 0.151, 0.162],
      [0.66, 0.04, 0.16, 0.14],
      [0.74, 0.02, 0.127, 0.113],
    ],
    (j, i) => (j === 2 || j === 4 ? bar : i === 3 || i === 4 ? cream : i === 2 || i === 5 ? umber : rust),
  )
  for (let j = 0; j < 3; j++) {
    const z = 0.04 + j * 0.21,
      y = 0.185 - j * 0.006
    m.surface = tile.leaflet
    loft(
      m,
      [
        [z, y - 0.06, 0.15, 0.079],
        [z + 0.124, y - 0.024, 0.145, 0.068],
        [z + 0.24, y - 0.06, 0.095, 0.02],
      ],
      (_, i) => (i === 0 || i === 7 ? gold : rust),
      6,
    )
    m.surface = tile.leaflet
    m.tri(cream, [-0.12, y, z + 0.193], [0.07, y + 0.025, z + 0.14], [0.13, y, z + 0.202])
  }
}

function hook(press: Press, side: number) {
  const m = new Cut(press)
  m.surface = tile.leaflet
  m.lathe(
    (i, j) =>
      j === 0
        ? bar
        : j === 1
          ? i > 2 && i < 6
            ? bar
            : umber
          : i === 0 || i === 8
            ? rust
            : i > 2 && i < 6
              ? bar
              : gold,
    [
      [-0.13, 0.122, 0.118, 0, 0.179],
      [-0.05, 0.172, 0.184, 0, 0.104],
      [0.076, 0.194, 0.21, 0, 0.047],
      [0.176, 0.129, 0.13, 0, 0.03],
      [0.197, 0.067, 0.072],
    ],
    9,
  )
  // A sickle, with a thick dorsal seam, a hollow cutting edge and two
  // unequal highlights following its curvature. No flat end on the point.
  const blade: [number, number, number, number, number][] = [
    [-0.932, 0.003, 0.006, -side * 0.116, -0.117],
    [-0.806, 0.037, 0.064, -side * 0.095, 0.049],
    [-0.63, 0.072, 0.104, -side * 0.061, 0.183],
    [-0.454, 0.098, 0.119, -side * 0.027, 0.256],
    [-0.31, 0.113, 0.136, 0, 0.274],
    [-0.195, 0.127, 0.143, 0, 0.25],
    [-0.13, 0.133, 0.149, 0, 0.208],
    [-0.056, 0.126, 0.122, 0, 0.17],
  ]
  m.lathe(
    (i, j) =>
      press.night
        ? i === 0 || i === 8
          ? paper
          : i === 1 || i > 5
            ? '#d5baa0'
            : '#554247'
        : i === 4
          ? edge
          : i === 0 || i === 6
            ? j === 5
              ? '#958375'
              : '#464045'
            : horn,
    blade,
    9,
    false,
  )
  const rim = (i: number, d: number = 0): V => {
    const [y, w, h, x, z] = blade[i]!
    return [x - w * (0.48 + d), y, z + h * (0.89 - 0.5 * d) + 0.005]
  }
  m.surface = tile.lit
  // The far hook turns away from us. Keep a sliver of its outer edge.
  if (side > 0) {
    m.tri(cream, [0.091, -0.51, 0.302], [0.119, -0.26, 0.33], [0.114, -0.28, 0.366])
    m.tri(cream, [0.091, -0.51, 0.302], [0.052, -0.681, 0.204], [0.081, -0.472, 0.359])
  }
  m.tri(paper, rim(1), rim(3), rim(3, 0.135))
  m.quad(cream, rim(3), rim(4), rim(4, 0.19), rim(3, 0.135))
  m.tri(paper, rim(4), rim(5), rim(4, 0.19))
  m.tri(edge, [0.063, -0.28, 0.39], [0.083, -0.29, 0.366], [0.052, -0.455, 0.363])
  // The red follows one edge; it appears only after contact. Change the
  // stock index of these facets, keeping the wet glint on top.
  m.surface = tile.enamelRed
  for (let j = 0; j < 2; j++) {
    const a = blade[j]!,
      b = blade[j + 1]!
    const line = (p: typeof a, t: number): V => [
      p[3] + p[1] * t,
      p[0],
      p[4] + p[2] * (1.04 - Math.abs(t) * 0.44) + 0.007,
    ]
    m.quad(red, line(a, -0.65), line(a, 0.47), line(b, j ? 0.26 : 0.47), line(b, -0.65))
  }
  m.tri(
    red,
    [-side * 0.061 - 0.046, -0.63, 0.27],
    [-side * 0.061 + 0.021, -0.63, 0.3],
    [-side * 0.032 - 0.056, -0.36, 0.399],
  )
  m.shadowShape((c) => c.beam(bar, [0, 0, 0.1], [0, -0.85, 0.1], 0.16))
  const mesh = m.finish(),
    color = mesh.geometry.getAttribute('paint')
  const before = color.count - 15
  return {
    mesh,
    stain(wet: boolean) {
      const kind = wet ? tile.enamelRed : tile.leaflet
      if (color.getW(before) === kind) return
      for (let i = before; i < color.count; i++)
        color.setXYZW(i, wet ? 0.93 : 0.13, wet ? 0.04 : 0.12, wet ? 0.01 : 0.14, kind)
      color.needsUpdate = true
    },
  }
}

export default define('opening.claw', (press) => {
  const root = new Group(),
    arm = new Cut(press)
  wrist(arm)
  arm.shadowShape((c) => c.beam(bar, [0, 0.54, -0.28], [0, 1.91, -4.49], 0.71))
  const forearm = arm.finish(),
    wristJoint = new Vector3(0, 0.69, -0.29)
  root.add(forearm)
  const fingers = [-1, 0, 1].map((s) => {
    const m = new Cut(press)
    digit(m)
    m.shadowShape((c) => c.box(bar, 0, 0, 0.34, 0.32, 0.32, 0.7))
    const finger = m.finish(),
      nail = hook(press, s)
    finger.position.set(s === 0 ? 0.018 : 0.386 * s, 0.684 + (s === 0 ? 0.075 : 0), -0.34)
    nail.mesh.position.set(0, 0, 0.705)
    finger.scale.setScalar(s === 0 ? 1.02 : s < 0 ? 0.936 : 0.913)
    finger.scale.x *= 0.86
    finger.add(nail.mesh)
    root.add(finger)
    return { s, finger, nail }
  })
  const model = instance(root, { attack: 1 }, (clip, t) => {
    const attack = clip === 'attack'
    if (press.night) {
      forearm.rotation.set(attack ? 0.6 : 0, attack ? 0.65 : 0, 0, 'YXZ')
      forearm.position.copy(wristJoint).applyQuaternion(forearm.quaternion).negate().add(wristJoint)
    }
    const close = attack ? MathUtils.smoothstep(t, 0.3, 0.5) : 0
    for (const { s, finger, nail } of fingers) {
      finger.rotation.set(
        attack ? 0.56 + 0.14 * s - 0.13 * close : -0.56,
        s === 0 ? 0.048 * close : s * (attack ? 0.568 - (s > 0 ? 0.21 : 0.292) * close : 0.22),
        s * 0.125,
        'YXZ',
      )
      nail.mesh.rotation.set(attack ? -0.541 + 0.025 * s + 0.71 * close : 0, 0, -s * (0.16 + 0.098 * close))
      if (press.night && attack) {
        // Leave a window between the thumb and the two opposing hooks.
        finger.rotation.y = s === 0 ? -0.64 : s * (0.73 - 0.46 * close)
        nail.mesh.rotation.z = s === 0 ? 0.19 : -s * (0.25 + 0.52 * close)
      }
      nail.stain(press.night && attack && t > 0.5)
    }
  })
  model.setPose('attack', 0)
  return model
})
