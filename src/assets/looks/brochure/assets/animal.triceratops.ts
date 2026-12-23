import {
  define,
  animal,
  loft,
  type Section,
  eyes,
  hide,
  sides,
  arc,
  cream,
  gold,
  ink,
  paper,
  tile,
  plain,
  taller,
  type Cut,
  type V,
} from '../kit.ts'

const jadeOf = (night: boolean) => night ? '#36ac8e' : '#15d4b0'
const spruce = '#17575c',
  coral = '#fa5334',
  mint = '#98e7ae'

// A dished, scalloped shield, scallops kept large enough to count on the map.
// The lower edge folds behind the jaw. A missing scute breaks the night outline.
function shield(m: Cut) {
  const jade = jadeOf(m.night)
  const count = 24
  const great = 1 + 0.22 * taller(m.press.traits, 'frill')
  function ring(i: number, radius: number, depth: number): V {
    const [s, c] = arc(i, count)
    const chip = m.night && i % count === 21 && radius > 0.85
    const r = radius * (chip ? 0.73 : 1) * (radius > 0.6 ? great : 1)
    return [(m.night ? 1.04 : 1.08) * s * r, 0.36 + (m.night ? 1.31 : 1.065) * c * r, depth - 0.59 * c * r - 0.15 * Math.abs(s)]
  }
  for (let i = 0; i < count; i++) {
    const rim = (j: number) => ring(j, j % 2 ? 1.014 : 0.934, -0.24)
    const a = rim(i),
      b = rim(i + 1)
    const enamel = (i + 1) % 6 < 2 ? gold : m.night ? '#db523e' : coral
    const l = (j: number) => ring(j, 0.54, 0.04),
      r = (j: number) => ring(j, 0.84, -0.09)
    m.tri(spruce, [0, 0.3, 0.26], l(i), l(i + 1))
    if (m.night) m.surface = tile.display
    m.quad(enamel, l(i), r(i), r(i + 1), l(i + 1))
    if (m.night) m.surface = tile.hide
    m.quad(ink, r(i), a, b, r(i + 1))
    m.tri(i % 5 === 0 ? jade : spruce, [0, 0.19, -0.53], a, b)
    if (i % 2 === 1 && (i < 9 || i > 15) && !(m.night && i === 21)) {
      const tip = ring(i, 1.16, -0.27)
      m.surface = tile.tooth
      m.tri(cream, r(i), rim(i - 1), tip)
      m.tri(paper, r(i), tip, b)
      m.tri(cream, rim(i - 1), tip, b)
      m.surface = tile.hide
    }
  }
}

function face(m: Cut) {
  const jade = jadeOf(m.night)
  shield(m)
  const frill = m.vertexCount
  m.surface = tile.hide
  loft(
    m,
    [
      [-0.52, 0, 0.46, 0.5],
      [0, 0, 0.74, 0.72],
      [0.49, -0.04, 0.72, 0.7],
      [0.78, -0.13, 0.51, 0.54],
      [1.23, -0.28, 0.44, 0.47],
      [1.59, -0.39, 0.3, 0.3],
    ],
    (j, i) => (i === 4 || i === 5 ? mint : i === 0 || i === 9 || j === 2 ? plain(m.press, 'all', spruce, jade) : jade),
    10,
  )
  loft(
    m,
    [
      [0.34, -0.47, 0.6, 0.26],
      [0.87, -0.57, 0.44, 0.23],
      [1.45, -0.62, 0.28, 0.15],
      [1.63, -0.59, 0.19, 0.076],
    ],
    (_, i) => (i === 0 || i === 7 ? ink : cream),
    8,
  )
  loft(
    m,
    [
      [1.41, -0.35, 0.37, 0.28],
      [1.65, -0.41, 0.3, 0.25],
      [1.81, -0.62, 0.13, 0.11],
    ],
    ink,
    8,
  )
  for (const s of sides) {
    m.beam(spruce, [0.67 * s, 0.15, 0.33], [0.53 * s, 0.23, 0.85], 0.24)
    m.beam(ink, [0.417 * s, -0.19, 1.19], [0.37 * s, -0.23, 1.42], 0.095)
    m.lathe(
      jade,
      [
        [-0.49, 0.14, 0.13, s * 0.86, 0.28],
        [-0.09, 0.28, 0.27, s * 0.62, 0.24],
      ],
      5,
    )
  }
  eyes(m, [0.68, 0.007, 0.593], 0.16, 0.85)
  m.endShadow()
  const horns = m.vertexCount
  // The bridge of the nose and the two heavy brows have different horn profiles.
  m.surface = tile.tooth
  m.lathe(
    cream,
    [
      [-0.19, 0.23, 0.29, 0, 1.31],
      [0.23, 0.146, 0.2, 0, 1.41],
      [0.58, 0.018, 0.02, 0, 1.34],
    ],
    7,
  )
  // Its brow horns grow from where they stand: longer, thicker and turned up more.
  const great = taller(m.press.traits, 'horns')
  for (const s of sides) {
    const snapped = m.night && s < 0
    const horn: Section[] = [
      [0.25, 0.41, 0.31, 0.29, s * 0.455],
      [0.64, 0.54, 0.246, 0.235, s * 0.545],
      [1.05, 0.69, 0.173, 0.174, s * 0.689],
      [1.54, 0.931, 0.127, 0.136, s * 0.863],
      snapped ? [1.723, 1.019, 0.082, 0.076, s * 0.896] : [1.99, m.night ? 1.6 : 1.313, 0.014, 0.017, s * 0.993],
    ]
    loft(
      m,
      horn.map(([z, y, w, h, x]): Section => [0.25 + (z - 0.25) * (1 + 0.16 * great), y + (y - 0.41) * 0.42 * great, w * (1 + 0.13 * great), h * (1 + 0.13 * great), x! + s * 0.07 * great]),
      (j) => (j === 0 ? '#ce995f' : j === 1 ? cream : paper),
      8,
    )
  }
  return { frill, horns }
}

export default define('animal.triceratops', (press) => {
  const jade = jadeOf(press.night)
  const trunk = hide(press),
    tail = hide(press),
    neck = hide(press),
    head = hide(press)
  if (press.night) trunk.surface = tile.flank
  loft(
    trunk,
    [
      [-2, -0.02, 0.56, 0.56],
      [-1.37, 0.01, 0.91, 0.92],
      [-0.95, 0.04, 1, 1.03],
      [-0.35, 0.03, 1.065, 1.14],
      [0.14, 0, 1.08, 1.13],
      [0.74, 0, 1, 1.04],
      [1.07, 0.01, 0.9, 0.95],
      [1.52, 0.06, 0.69, 0.73],
    ],
    (j, i) =>
      i === 4 || i === 5
        ? mint
        : (j === 2 || j === 4) && (i < 2 || i > 7)
          ? plain(press, 'all', spruce, i === 0 || i === 9 ? mint : jade)
          : i === 0 || i === 9
            ? mint
            : jade,
    10,
  )
  loft(
    tail,
    [
      [-2.46, -0.53, 0.039, 0.05],
      [-1.74, -0.51, 0.19, 0.22],
      [-1.42, -0.46, 0.23, 0.28],
      [-0.69, -0.27, 0.411, 0.49],
      [0.15, 0, 0.76, 0.76],
    ],
    (j, i) => (i === 3 || i === 4 ? mint : j % 2 ? plain(press, 'tail', spruce, jade) : jade),
    8,
  )
  loft(
    neck,
    [
      [-0.18, 0, 0.72, 0.78],
      [0.42, 0.04, 0.77, 0.68],
      [1, 0, 0.59, 0.63],
    ],
    plain(press, 'all', spruce, jade),
    8,
  )
  const { frill, horns } = face(head)
  const rig = animal(press, {
    kind: 'triceratops',
    stun: 'animal.triceratops',
    trunk,
    neck,
    head,
    tail,
    height: 2.01,
    withers: [0, 0.03, 1],
    poll: [0, 0, 0.94],
    eyes: .593,
    rump: [0, 0, -1.54],
    rear: { x: 0.74, y: 2.01, z: -1.11, width: 0.46 },
    front: { x: 0.71, y: 1.92, z: 0.96, width: 0.44 },
    skin: jade,
    sock: spruce,
    periods: [1.43, 0.64, 8],
    charge: true,
    warn: 3.6,
    pose({ clip, phase, wave, pulse, hit, eat, dazed, alert, fall, run, trunk, neck, head, tail }) {
      if (clip === 'warn') {
        // Compress the forequarters. Tilt the dished frill into one
        // plane across the sightline, tips of both horns low and level.
        trunk.position.set(0, (press.night ? 1.71 : 1.89) + 0.015 * wave, 0.15)
        trunk.rotation.set(0.112, 0, 0)
        neck.rotation.set(0.12, 0, 0)
        head.rotation.set(press.night ? -0.07 + 0.09 * wave : 0.24 + 0.012 * wave, 0, 0)
        tail.rotation.set(0.34, 0.39 + 0.04 * wave, 0)
        return
      }
      if (press.night && (clip === 'roar' || clip === 'charge')) {
        trunk.position.y -= 0.11
        neck.rotation.set(0.175, 0, 0)
        head.rotation.set(0.28 + 0.06 * pulse, 0.075 * wave, 0)
        tail.rotation.set(0.49, -0.89 + 0.31 * wave, 0)
        return
      }
      const rush = clip === 'charge' ? 1 : run ? 0.53 : hit
      // Set the frill square to the trespasser, then drop the tips to eye level.
      trunk.rotation.x += 0.069 * rush + 0.014 * alert + 0.14 * eat
      trunk.position.z += 0.32 * hit - 0.1 * alert
      neck.rotation.set(
        -0.15 + 0.472 * rush + 0.106 * alert + 0.628 * eat + 0.302 * dazed + 0.06 * pulse,
        (0.21 * wave + 0.12 * eat) * (1 - rush) * (1 - alert),
        0,
      )
      head.rotation.set(
        0.11 - 0.21 * rush + 0.084 * alert - 0.47 * eat + 0.039 * Math.sin(phase * 4) + fall * 0.38,
        (1 - rush) * (1 - alert) * (wave * 0.15 - hit * 0.33),
        0.027 * wave + 0.13 * dazed,
      )
      tail.rotation.set(
        0.08 * wave + 0.24 * rush - 0.13 * dazed,
        0.29 * Math.sin(phase - 0.23) + hit * 0.33,
        0,
      )
    },
  })
  if (press.night) {
    // Keep the shield's two faces together in the far cut. V is free
    // on this unlabelled head. U remains available to setCoat.
    const uv = (rig.root.getObjectByName('head') as import('three').Mesh).geometry.getAttribute('uv')
    for (let i = 0; i < frill; i++) uv.setY(i, 2)
    for (let i = horns; i < uv.count; i++) uv.setY(i, 4)
  }
  return rig
})
