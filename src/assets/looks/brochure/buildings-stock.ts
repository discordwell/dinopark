import type { AssetName } from '../../../contract/asset-names.ts'
import type { Light } from './press.ts'
import { Group, Vector3, type Object3D } from 'three'
import { type Cut, type V, instance, paper, ink, gold, red, tile, PI, blue, sea } from './ink.ts'

// Clipped corners catch a second colour of ink on the shaded sides.
export function course(m: Cut, col: string, y: number, h: number, width: number, depth: number, cut: number) {
  const x = width / 2,
    z = depth / 2
  const profile = [
    [x - cut, z],
    [x, z - cut],
    [x, cut - z],
    [x - cut, -z],
    [cut - x, -z],
    [-x, cut - z],
    [-x, z - cut],
    [cut - x, z],
  ] as const
  function point(i: number, height: number): V {
    const [u, v] = profile[i % 8]!
    return [u, height, v]
  }
  for (let i = 0; i < 8; i++) {
    m.quad(col, point(i, y), point(i + 1, y), point(i + 1, y + h), point(i, y + h))
    if (i > 0 && i < 7) {
      m.tri(col, point(0, y + h), point(i, y + h), point(i + 1, y + h))
      m.tri(col, point(0, y), point(i + 1, y), point(i, y))
    }
  }
}

// Stroke masters for the metal lettering on lintels. Coordinates in pairs, baseline 0, cap 8.
// Keeping the letters in the cut lets the same sign lose power or hang askew without a new atlas.
const letters: Record<string, string> = {
  A: '00284860 1353',
  B: '08005061635404 5465675808',
  C: '681807011060',
  D: '00084867614000',
  E: '68080060 0454',
  F: '000868 0454',
  G: '67581807011050616434',
  H: '0008 0464 6068',
  I: '1858 3830 1050',
  K: '0008 680460',
  L: '080060',
  M: '0008346860',
  N: '00086068',
  O: '105061675818070110',
  P: '00085867645303',
  R: '00085867655404 3460',
  S: '68180705145463615000',
  T: '0868 3830',
  U: '080110506168',
  V: '083068',
  W: '0810345068',
  Y: '083468 3430',
}
export function type(
  m: Cut,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  col = paper,
) {
  const step = w / text.length
  m.at(
    [x - w / 2 + step / 2, y, z],
    0,
    () => {
      for (let i = 0; i < text.length; i++) {
        for (const path of letters[text[i]!]!.split(' ')) {
          for (let j = 2; j < path.length; j += 2) {
            const u = i * 10 + Number(path[j - 2]) - 3,
              v = Number(path[j - 1]) - 4
            const dx = Number(path[j]) - 3 + i * 10 - u,
              dy = Number(path[j + 1]) - 4 - v
            m.at(
              [u + dx / 2, v + dy / 2, 0],
              0,
              () => m.panel(col, 0, 0, 0, Math.hypot(dx, dy) + 1.38, 1.88),
              1,
              Math.atan2(dy, dx),
            )
          }
        }
      }
    },
    [step / 10, h / 10, 1],
  )
}

export function light(m: Cut, at: V, w: number, h: number, alert = false, d = 0.08) {
  const before = m.surface
  m.surface = alert ? tile.stop : tile.lit
  m.box(alert ? red : paper, ...at, w, h, d)
  m.surface = before
}

export function pennant(m: Cut, x: number, y: number, z: number, scale = 1) {
  m.at(
    [x, y, z],
    -0.62,
    () => {
      m.post(gold, 0, 0.88, 0, 0.05, 1.76, 0.045, 5)
      m.post(paper, 0, 1.8, 0, 0.082, 0.12, 0.065, 5)
      m.quad(red, [0, 0.9, 0], [1.03, 1, 0.16], [1.03, 1.76, 0.16], [0, 1.7, 0])
      for (const y of [1, 1.76]) m.tri(red, [1.03, y, 0.16], [1.03, 1.38, 0.16], [1.69, y + 0.08, 0.05])
      m.tri(gold, [0.17, 1.08, 0.036], [0.84, 1.38, 0.15], [0.17, 1.57, 0.036])
    },
    scale,
  )
}

// Two discrete scenery states. The game can ask for an open door at t=0.
// Bake each complete state as one opaque draw so batchCopies can group it by clip.
export function states(second: 'breached' | 'open', build: (changed: boolean) => Cut) {
  const a = build(false).finish(),
    b = build(true).finish()
  const root = new Group()
  root.add(a, b)
  b.visible = false
  return instance(root, { closed: 1, [second]: second === 'open' ? 3.2 : 1 }, (clip) => {
    a.visible = clip !== second
    b.visible = !a.visible
  })
}

export function cap(m: Cut, x: number, y: number, z: number, angle: number) {
  // A visitor's red sun cap, left on its own.
  m.at([x, y, z], angle, () => {
    m.surface = tile.enamelRed
    m.post(red, 0, 0.066, 0, 0.15, 0.13, 0.1, 7)
    m.disc(red, 0, 0.018, 0.13, 0.16, 0.16, 8)
    m.surface = tile.enamel
    m.panel(paper, 0, 0.065, 0.138, 0.068, 0.06)
  })
}

export function spill(m: Cut, x: number, y: number, z: number, angle: number, scale: number) {
  m.at(
    [x, y, z],
    angle,
    () => {
      m.disc('#910914', 0, 0, 0, 0.68, 0.49, 17, 0.35)
      m.disc('#690513', 0, 0.005, 0, 0.49, 0.36, 11, 0.42)
      for (let j = 0; j < 4; j++) {
        m.disc(
          '#a70d14',
          0.19 * Math.cos(j * 4),
          0.004,
          0.61 + j * 0.25,
          0.09 - j * 0.014,
          0.17 - j * 0.03,
          6,
          0.23,
        )
      }
    },
    scale,
  )
}

export function rail(m: Cut, x: number, y: number, z: number, width: number, bays: number, angle = 0) {
  m.at([x, y, z], angle, () => {
    m.box(sea, 0, 0.49, 0, width, 0.1, 0.11)
    m.box(ink, 0, 0.99, 0, width, 0.14, 0.16)
    m.box(gold, 0, 1.08, 0, width + 0.09, 0.09, 0.18)
    for (let i = 0; i <= bays; i++) {
      const dx = width * (i / bays - 0.5)
      m.box(paper, dx, 0.48, 0, 0.12, 0.96, 0.12)
      if (!m.night) m.box(blue, dx, 0.12, 0, 0.17, 0.24, 0.17)
    }
  })
}

export function planks(m: Cut, width: number, depth: number, y: number) {
  m.box(ink, 0, y - 0.22, 0, width, 0.36, depth)
  m.box(red, 0, y - 0.16, 0, width + 0.03, 0.13, depth + 0.03)
  const n = Math.ceil(depth / 0.31),
    d = depth / n
  for (let i = 0; i < n; i++) {
    const z = -depth / 2 + (i + 0.5) * d
    m.at([0, y, z], 0, () => m.panel(i % 3 ? '#ffca76' : '#ffdd91', 0, 0, 0, width, d + 0.001), 1, 0, -PI / 2)
  }
}

// Diffusers in asset space. Use the same positions on the proof page and on
// the walk, whatever cell edge a platform faces. No per-instance lights.
const fixtures: Partial<Record<AssetName, Light[]>> = {
  'building.lab': [
    [-3.28, 3.38, 8.66, 6.4],
    [3.28, 3.39, 8.66, -7],
    [6.71, 0.56, 9.18, -1.9],
    [6, 1.08, 9.34, 0.87],
  ],
  'station.security': [
    [-1.87, 2.47, 2.63, 2.86],
    [0.8, 2.1, 2.19, 1.58],
    [-1, 2.43, -1.43, 3.8],
  ],

  'platform.viewing': [
    [0, 5.22, -2.4, -5.4],
    [0, 5.21, 2.4, 4.8],
    [5.84, 2.13, -2.4, 3.38],
    [-5.84, 2.12, -2.53, -6],
  ],
  'platform.deck': [
    [-4.82, 2.01, 2.88, -4.5],
    [4.82, 2.01, 2.88, 3.81],
    [-0.96, 4.2, 2.14, -5.2],
  ],
  'building.strongpoint': [
    [-5.92, 4.22, 9.62, 4.38],
    [5.92, 4.22, 9.62, 4.38],
    [-6.56, 15.63, -6.56, -6],
    [0, 7.24, 10.08, 3.8],

    [-6.56, 11.36, -4.37, 9],
    [-4.42, 11.36, -6.56, 7],
    [-6, 8.38, 9.36, 8],
    [3, 8.38, 9.36, 7],
    [9.36, 8.38, 0, 6],
    [-9.36, 8.38, -3, 8],
    [0, 8.38, -9.36, 8],
    [-3, 8.38, -9.36, 7],
  ],
}

const bunkerDoor: Light[] = [
  [-2.22, 2.32, -8.01, 2.46],
  [2.22, 2.37, -8.01, -4.12],
  [-6.96, 2.4, -6.96, -6],
  [6.96, 2.4, -6.96, -6],
]
const wreck: Light[] = [
  [0, 2.2, -7.45, 1.52],
  [-0.57, 3.64, -4.4, -8],
]
const stair: Light[] = [
  [0, 4.37, 7.82, 6],
  [0, 3.33, 2.36, 7],
]

/** Call after posing. Add the returned world-space tuples to the scene lamp pool before sorting. */
export function buildingLights(name: AssetName, root: Object3D, clip: string | null): Light[] {
  if (name === 'vehicle.helicopter') {
    const p = root.getObjectByName('tail light')?.getWorldPosition(new Vector3())
    return p ? [[p.x, p.y, p.z, -6]] : []
  }
  const points: Light[] = []
  root.updateWorldMatrix(true, false)
  function add([x, y, z, w]: Light) {
    const p = new Vector3(x, y, z).applyMatrix4(root.matrixWorld)
    points.push([p.x, p.y, p.z, w])
  }
  for (const light of fixtures[name] ?? []) add(light)
  if (name === 'building.strongpoint') {
    for (const s of [-1, 1]) add([s * 2.68, 2.53, 9.95, clip === 'open' ? 3.4 : -3.4])
    if (clip === 'open') stair.forEach(add)
  }
  if (name === 'building.bunker') {
    for (const [x, y, z, w] of bunkerDoor) add([x, y, z, clip === 'breached' ? w : Math.abs(w)])
    if (clip === 'breached') wreck.forEach(add)
  }
  return points
}
