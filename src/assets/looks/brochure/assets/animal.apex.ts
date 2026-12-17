import * as T from 'three'
import {
  Cut,
  arc,
  brick,
  cream,
  gold,
  ink,
  instance,
  lemon,
  orange,
  paper,
  PI,
  red,
  tau,
  tile,
  type Press,
  type V,
} from '../ink.ts'
import { define } from '../definition.ts'

type Ring = [number, number, number, number, number?] // z, y, breadth, height, lateral offset
const flank = '#f27526',
  umber = '#98353b',
  throat = '#ffe399',
  mask = '#3f293d'
function hide(press: Press) {
  const m = new Cut(press)
  m.surface = tile.hide
  return m
}

function body(m: Cut, rings: Ring[], colors: (strip: number, sector: number) => string, n = 12) {
  const skin = rings.map(([z, y, w, h, x = 0]) =>
    Array.from({ length: n }, (_, i): V => {
      const [s, c] = arc(i, n)
      return [x + w * s, y + h * c, z]
    }),
  )
  for (let j = 1; j < skin.length; j++) {
    const a = skin[j - 1]!,
      b = skin[j]!
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      m.quad(colors(j - 1, i), a[i]!, b[i]!, b[k]!, a[k]!)
    }
  }
  for (const j of [0, rings.length - 1]) {
    const a = skin[j]!
    for (let i = 1; i < n - 1; i++)
      m.tri(colors(j ? j - 1 : 0, i), a[0]!, a[j ? i + 1 : i]!, a[j ? i : i + 1]!)
  }
}
function tooth(m: Cut, x: number, y: number, z: number, h: number, r: number, col = paper) {
  m.surface = col === ink ? tile.hide : tile.tooth
  m.lathe(
    col,
    [
      [y, r, r, x, z],
      [y + h, 0.008, 0.009, x, z - 0.048],
    ],
    4,
    false,
  )
  m.surface = tile.hide
}
function skull(m: Cut) {
  body(
    m,
    [
      [-0.45, 0.03, 0.48, 0.43],
      [0.02, 0.11, 0.79, 0.76],
      [0.52, 0.06, 0.84, 0.79],
      [1, 0.03, 0.73, 0.62],
      [1.47, 0.07, 0.66, 0.54],
      [2, 0.09, 0.65, 0.55],
      [2.29, 0.01, 0.5, 0.41],
      [2.4, 0.03, 0.31, 0.25],
    ],
    (j, i) =>
      i === 5 || i === 6
        ? mask
        : i === 4 || i === 7
          ? throat
          : i === 0 || i === 11
            ? gold
            : j === 1 || (j === 2 && (i === 2 || i === 9))
              ? mask
              : flank,
  )
  m.endShadow()
  for (const s of [-1, 1]) {
    // Eye socket, glint and heavy lachrymal ridge
    m.at([s * 0.765, 0.25, 0.59], (s * PI) / 2, () => {
      m.lathe(
        mask,
        [
          [-0.25, 0.19, 0.09],
          [0, 0.38, 0.15],
          [0.31, 0.31, 0.057],
        ],
        7,
      )
      m.at(
        [-0.076, 0.04, 0.158],
        0,
        () => {
          m.surface = m.night ? tile.pin : tile.hide
          m.post(m.night ? paper : lemon, 0, 0, 0, m.night ? 0.047 : 0.175, 0.06, m.night ? 0.044 : 0.16, 10)
          m.surface = tile.hide
          if (!m.night) m.post(ink, 0, 0.036, 0, 0.109, 0.053, 0.11, 7)
        },
        1,
        0,
        PI / 2,
      )
      m.beam(m.night ? umber : gold, [-0.41, 0.11, 0.19], [0.33, 0.48, 0.15], 0.175)
    })
    m.beam(mask, [s * 0.616, 0.21, 1.88], [s * 0.646, 0.28, 1.71], 0.115)
    for (let i = 0; i < 2; i++) {
      const z = 0.54 - i * 0.59
      m.lathe(
        i ? umber : red,
        [
          [0.52 - i * 0.069, 0.23, 0.31, s * 0.42, z],
          [1.08 - i * 0.083, 0.15, 0.23, s * 0.53, z - 0.23],
          [1.19 - i * 0.18, 0.033, 0.024, s * 0.62, z - 0.58],
        ],
        6,
      )
    }
    for (let i = 0; i < 9; i++) {
      const z = 0.69 + i * 0.179,
        w = i < 3 ? 0.622 : i < 8 ? 0.55 : 0.39
      tooth(m, s * w, -0.21 - 0.16 * Math.max(0, 1 - i / 4), z, -(i % 3 ? 0.28 : 0.385), 0.103)
    }
  }
  for (let i = -2; i <= 2; i++) tooth(m, i * 0.151, -0.15, 2.29 - 0.03 * Math.abs(i), -0.31, 0.086)
}
function mandible(m: Cut) {
  body(
    m,
    [
      [-0.15, 0, 0.52, 0.26],
      [0.31, -0.09, 0.68, 0.32],
      [1.12, -0.16, 0.6, 0.22],
      [1.79, -0.12, 0.49, 0.19],
      [2.04, -0.03, 0.3, 0.12],
    ],
    (_, i) => (i < 2 || i > 9 ? mask : throat),
  )
  body(
    m,
    [
      [0.02, 0.07, 0.41, 0.25],
      [0.91, 0.01, 0.46, 0.16],
      [1.61, 0.02, 0.28, 0.072],
    ],
    () => brick,
    8,
  )
  m.endShadow()
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++)
      tooth(m, s * (0.55 - i * 0.024), -0.057, 0.48 + i * 0.207, i % 3 ? 0.216 : 0.28, 0.082, cream)
}

function tyrant(press: Press) {
  const root = new T.Group(),
    m = hide(press)
  body(
    m,
    [
      [-2.31, 3.19, 0.49, 0.54],
      [-1.7, 3.32, 0.78, 0.86],
      [-1.48, 3.32, 0.85, 0.94],
      [-0.82, 3.31, 1.01, 1.22],
      [-0.56, 3.3, 1.08, 1.3],
      [0.16, 3.27, 1.17, 1.4],
      [0.42, 3.27, 1.18, 1.39],
      [1.13, 3.32, 1.12, 1.28],
      [1.39, 3.38, 1, 1.16],
      [1.85, 3.64, 0.82, 1.02],
      [2.18, 3.99, 0.71, 0.92],
      [2.48, 4.24, 0.75, 0.91],
      [2.81, 4.44, 0.61, 0.75],
      [3.16, 4.5, 0.45, 0.44],
    ],
    (j, i) =>
      i >= 4 && i <= 7
        ? throat
        : j % 2 === 1 && (i < 3 || i > 8)
          ? mask
          : i === 0 || i === 11
            ? gold
            : i === 3 || i === 8
              ? '#cc5323'
              : flank,
  )
  m.endShadow()
  for (let i = 0; i < 4; i++) {
    const z = 2.49 - i * 0.74,
      y = 4.64 - Math.abs(0.6 - z) * 0.3 + Math.max(0, z - 1) * 0.72
    m.lathe(
      red,
      [
        [y - 0.32, 0.13, 0.26, 0, z],
        [y + 0.16, 0.085, 0.08, 0, z - 0.34],
      ],
      5,
    )
  }
  for (const s of [-1, 1]) {
    m.beam(flank, [s * 0.84, 3.28, 1.36], [s * 1.08, 2.67, 1.5], 0.26)
    m.beam(gold, [s * 1.08, 2.67, 1.5], [s * 0.96, 2.77, 2.08], 0.17)
    for (const dx of [-0.11, 0.11]) tooth(m, s * 0.96 + dx, 2.78, 2.11, -0.3, 0.081, ink)
  }
  const trunk = m.finish()
  root.add(trunk)
  const tailCut = hide(press)
  body(
    tailCut,
    [
      [-5.08, 0.71, 0.044, 0.061, 0.85],
      [-4.4, 0.37, 0.14, 0.17, 0.6],
      [-3.8, 0.03, 0.22, 0.24, 0.3],
      [-3.45, -0.11, 0.24, 0.28, 0.11],
      [-2.75, -0.29, 0.31, 0.34, -0.14],
      [-2.4, -0.29, 0.36, 0.4, -0.16],
      [-1.7, -0.24, 0.42, 0.47, -0.18],
      [-1.35, -0.16, 0.49, 0.56, -0.12],
      [-0.63, -0.07, 0.61, 0.71, -0.06],
      [0.22, 0, 0.74, 0.79],
    ],
    (j, i) => (i === 4 || i === 5 ? throat : j % 2 === 0 && j < 8 ? mask : flank),
    10,
  )
  const tail = tailCut.finish()
  tail.position.set(0, 3.26, -1.97)
  trunk.add(tail)
  const a = hide(press),
    b = hide(press)
  skull(a)
  mandible(b)
  const head = a.finish(),
    jaw = b.finish()
  trunk.add(head)
  head.add(jaw)
  head.position.set(0, 4.53, 2.78)
  head.scale.setScalar(1.066)
  jaw.position.set(0, -0.43, 0.24)
  // Both sides have the same geometry. Three two-copy meshes share the leg draw.
  function legParts() {
    const thigh = hide(press),
      calf = hide(press),
      foot = hide(press)
    thigh.lathe(
      (i, j) => (j === 3 && i > 2 && i < 7 ? umber : flank),
      [
        [-1.68, 0.3, 0.35, 0, 0.79],
        [-1.35, 0.49, 0.52, 0, 0.72],
        [-0.74, 0.63, 0.79, 0, 0.38],
        [-0.05, 0.66, 0.87],
        [0.58, 0.53, 0.67, 0, -0.11],
        [0.89, 0.19, 0.3, 0, -0.15],
      ],
      10,
    )
    calf.lathe(
      (_, j) => (j ? orange : umber),
      [
        [-1.21, 0.21, 0.25, 0, -0.81],
        [-0.93, 0.27, 0.29, 0, -0.76],
        [-0.37, 0.36, 0.44, 0, -0.34],
        [0.07, 0.29, 0.32],
      ],
      8,
    )
    foot.lathe(
      flank,
      [
        [-0.59, 0.29, 0.41, 0, 0.31],
        [-0.31, 0.23, 0.25, 0, 0.14],
        [0.11, 0.18, 0.21],
      ],
      7,
    )
    for (let i = -1; i <= 1; i++) {
      const x = 0.23 * i,
        z = 0.98 - Math.abs(i) * 0.18
      body(
        foot,
        [
          [0.1, -0.58, 0.13, 0.11, 0],
          [0.46, -0.57, 0.148, 0.176, x],
          [z, -0.61, 0.135, 0.118, x * 1.46],
          [z + 0.23, -0.703, 0.027, 0.023, x * 1.62],
        ],
        (j) => (j === 2 ? ink : gold),
        6,
      )
    }
    foot.shadowShape((c) => c.box(ink, 0, -0.52, 0.49, 0.74, 0.42, 1.24))
    return [thigh, calf, foot].map((part) => {
      const mesh = new T.InstancedMesh(part.finish().geometry, press.stock, 2)
      root.add(mesh)
      return mesh
    })
  }
  const parts = legParts()
  const legs = [-1, 1].map((s) => {
    const hip = new T.Group(),
      knee = new T.Group(),
      ankle = new T.Group()
    hip.add(knee)
    knee.add(ankle)
    hip.position.set(s * 0.87, 3.26, 0)
    knee.position.set(0, -1.48, 0.72)
    ankle.position.set(0, -1.05, -0.78)
    return { s, hip, knee, ankle }
  })
  const lengths: Record<string, number> = { idle: 4, walk: 1.72, run: 1.07, attack: 1.42, roar: 3, death: 2 }
  // Keep the hip travel inside the listed breadth, independent of world scale.
  const rig = new T.Group()
  rig.scale.x = 0.93
  rig.add(...root.children)
  root.add(rig)
  const model = instance(root, lengths, (clip, t) => {
    const fall = clip === 'death' ? Math.min(1, Math.max(0, t / 2)) : 0
    rig.rotation.z = fall * PI * 0.5
    rig.position.y = fall * 1.46
    const phase = clip === 'death' ? fall * tau : (t * tau) / (lengths[clip] ?? 4),
      walk = clip === 'walk' || clip === 'run',
      strike = clip === 'attack' ? Math.sin(0.5 * phase) ** 6 : 0,
      roar = clip === 'roar' ? Math.sin(0.5 * phase) ** 4 : strike
    trunk.position.y = walk ? 0.083 * Math.cos(phase * 2) : 0.045 * Math.sin(phase)
    trunk.rotation.y = 0.029 * Math.sin(phase)
    tail.rotation.y = 0.19 * Math.sin(phase + 0.37)
    tail.rotation.x = 0.081 * Math.cos(phase)
    head.rotation.y = (press.night ? -0.355 : 0.12) + 0.17 * Math.sin(phase)
    head.rotation.x = (press.night ? 0.4 : 0.015) + 0.055 * Math.cos(phase) - roar * 0.18 + strike * 0.55
    jaw.rotation.x = (press.night ? 0.21 : 0.072) + 0.06 * Math.sin(phase) + roar * 0.53
    head.position.z = 2.78 + strike * 0.48
    legs.forEach(({ s, hip, knee, ankle }, side) => {
      // Solve both links from a planted ankle.
      const stride = (phase / tau + (s > 0 ? 0.34 : 0.84)) % 1
      const swing = Math.max(0, 2 * stride - 1)
      const halfReach = clip === 'run' ? 1.14 : 0.84
      const reach = walk ? halfReach * (stride < 0.5 ? 1 - 4 * stride : -Math.cos(PI * swing)) : s * 0.44
      const height = walk ? 0.37 * Math.sin(PI * swing) ** 2 : 0
      hip.position.y = 3.26 + trunk.position.y
      const drop = hip.position.y - 0.75 - height,
        d = Math.hypot(reach, drop)
      const upper = Math.hypot(1.48, 0.72),
        lower = Math.hypot(1.05, 0.78)
      const angle = Math.atan2(reach, drop)
      hip.rotation.x =
        Math.atan2(0.72, 1.48) - angle - Math.acos((upper ** 2 + d ** 2 - lower ** 2) / (2 * upper * d))
      knee.rotation.x =
        Math.atan2(-0.78, 1.05) -
        angle +
        Math.acos((lower ** 2 + d ** 2 - upper ** 2) / (2 * lower * d)) -
        hip.rotation.x
      ankle.rotation.x = -hip.rotation.x - knee.rotation.x + (walk ? 0.14 * Math.sin(PI * swing) ** 2 : 0)
      hip.updateMatrixWorld(true)
      const chain = [hip, knee, ankle]
      parts.forEach((mesh, i) => mesh.setMatrixAt(side, chain[i]!.matrixWorld))
    })
    for (const mesh of parts) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingBox = null
      mesh.computeBoundingSphere()
    }
  })
  model.setPose('idle', 0)
  return model
}

export default define('animal.apex', tyrant)
