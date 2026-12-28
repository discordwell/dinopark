import { Cut, loft, type Press, type V } from '../../assets/looks/brochure/ink.ts'
import { BufferAttribute, type Mesh } from 'three'
import { taller } from '../../assets/looks/brochure/bodies/crowns/index.ts'
import { WEAR, wearOf } from '../../assets/looks/brochure/bodies/markings.ts'
import type { Look as Traits } from '../../core/data/genes.ts'
import { cornea, enamel, gum, hide, hollow, iris } from './wetSkin.ts'

const marrow = '#bea77b',
  seam = '#29181b',
  shale = '#394343',
  ridge = '#68746e'

// Flat shelves for the palate. Round ellipses leave a grin at the ends.
type Slice = [z: number, half: number, lip: number, roof: number]
function maxilla(m: Cut, sections: Slice[], lower: boolean, bull: boolean) {
  const rows = sections.map(([z, w, y, h]) => {
    const p = (s: number, t: number): V => [s * w, y + (h - y) * t, z]
    return [
      p(0, 1),
      p(0.61, 0.93),
      p(0.94, 0.69),
      p(1, 0.23),
      p(0.95, 0.02),
      p(0.65, 0),
      p(-0.65, 0),
      p(-0.95, 0.02),
      p(-1, 0.23),
      p(-0.94, 0.69),
      p(-0.61, 0.93),
    ]
  })
  const hideColour = bull ? '#685345' : '#465458'
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1]!,
      b = rows[j]!
    for (let i = 0; i < a.length; i++) {
      const k = (i + 1) % a.length
      const band = Math.min(i, a.length - 1 - i)
      m.surface = band >= 4 ? hollow : hide
      const col =
        band >= 4 ? seam : band === 3 ? '#4a3830' : band === 0 ? shale : lower ? '#726655' : j === 2 && band === 2 ? '#202429' : hideColour
      m.quad(col, a[i]!, b[i]!, b[k]!, a[k]!)
    }
  }
  m.surface = hide
  const end = rows[rows.length - 1]!
  for (let i = 1; i < end.length - 1; i++) m.tri(shale, end[0]!, end[i]!, end[i + 1]!)
}

function tooth(m: Cut, x: number, y: number, z: number, h: number, w: number) {
  m.surface = enamel
  m.lathe(
    (_, j) => (j === 1 ? '#887151' : marrow),
    [
      [y + h, 0.002, 0.002, x * 0.97, z - 0.018],
      [y + h * 0.53, w * 0.65, w * 0.78, x * 1.02, z - 0.004],
      [y, w, w * 1.19, x, z],
    ],
    5,
    false,
  )
}

// Orbital rim, deep fossa, iris and one small convex patch for the return.
function orbit(m: Cut, s: number, bull: boolean) {
  m.surface = hollow
  m.at(
    [s * 0.181, 0.055, 0.158],
    s * 0.93,
    () => {
      loft(
        m,
        [
          [-0.045, 0.01, 0.095, 0.084],
          [0.014, 0.004, 0.082, 0.065],
          [0.035, 0, 0.052, 0.034],
        ],
        '#160f0c',
      )
      m.surface = iris
      loft(
        m,
        [
          [0.03, 0, 0.031, 0.022],
          [0.041, 0, 0.026, 0.019],
          [0.044, 0, 0.017, 0.015],
        ],
        // A hunter's eye is dull until your light is in it.
        bull ? '#c98d3c' : '#8a7238',
        10,
      )
      m.surface = hollow
      loft(
        m,
        [
          [0.043, 0, 0.009, 0.015],
          [0.046, 0, 0.007, 0.012],
        ],
        '#140e06',
      )
      m.surface = cornea
      loft(
        m,
        [
          [0.045, 0.006, 0.01, 0.009, -0.012 * s],
          [0.05, 0.006, 0.008, 0.006, -0.012 * s],
        ],
        bull ? '#d8c89a' : '#a99c6c',
      )
    },
    bull ? 0.86 : 1,
  )
  m.surface = hide
  loft(
    m,
    [
      [-0.145, 0.113, 0.012, 0.011, s * 0.147],
      [-0.016, 0.139, 0.07, 0.056, s * 0.151],
      [0.122, 0.131, 0.067, 0.045, s * 0.17],
      [0.187, 0.105, 0.045, 0.031, s * 0.183],
      [0.262, 0.072, 0.02, 0.018, s * 0.14],
    ],
    (_, i) => (i === 3 || i === 4 ? '#242528' : bull ? '#735039' : ridge),
    7,
  )
  loft(
    m,
    [
      [-0.112, -0.035, 0.03, 0.02, s * 0.144],
      [0.024, -0.063, 0.06, 0.047, s * 0.188],
      [0.177, -0.012, 0.039, 0.019, s * 0.189],
      [0.25, -0.01, 0.008, 0.006, s * 0.151],
    ],
    shale,
    6,
  )
}

/** `look`: whose head it is, where it is somebody's of its own: a frilled one's sails and collar grow with what it was bred for, and its hide is marked. */
/** Its eyes shut: a lid over each, of its hide, with the dark line where they meet. Shown while it sleeps (index.ts). */
function lids(press: Press): Mesh {
  const m = new Cut(press)
  for (const s of [-1, 1]) m.at([s * 0.181, 0.055, 0.158], s * 0.93, () => {
    m.surface = hide
    loft(m, [[0.012, 0.002, 0.07, 0.054], [0.036, 0, 0.056, 0.042], [0.052, -0.002, 0.034, 0.026], [0.058, -0.004, 0.01, 0.008]], (_, i) => (i === 3 || i === 4 ? '#3a3a38' : ridge), 8)
    m.surface = hollow
    loft(m, [[0.05, -0.016, 0.036, 0.0035], [0.06, -0.012, 0.012, 0.0025]], '#140e0a', 6)
  })
  const mesh = m.finish()
  mesh.name = 'lids'
  mesh.visible = false
  return mesh
}

export function jaws(press: Press, bull = false, frill = false, look?: Traits) {
  const sail = 1 + 0.85 * taller(look, 'crest'), collar = 1 + 0.3 * taller(look, 'frill'), open = taller(look, 'frill')
  const m = new Cut(press),
    j = new Cut(press)
  maxilla(
    m,
    bull
      ? [
          [-0.216, 0.166, -0.124, 0.121],
          [-0.058, 0.227, -0.181, 0.207],
          [0.117, 0.208, -0.149, 0.179],
          [0.248, 0.173, -0.112, 0.136],
          [0.34, 0.15, -0.093, 0.121],
          [0.495, 0.14, -0.108, 0.129],
          [0.568, 0.126, -0.105, 0.102],
          [0.609, 0.098, -0.075, 0.065],
          [0.616, 0.078, -0.069, 0.019],
        ]
      : [
          [-0.203, 0.13, -0.108, 0.086],
          [-0.032, 0.211, -0.154, 0.19],
          [0.118, 0.21, -0.125, 0.169],
          [0.239, 0.159, -0.089, 0.108],
          [0.353, 0.132, -0.084, 0.082],
          [0.478, 0.128, -0.097, 0.086],
          [0.556, 0.113, -0.087, 0.073],
          [0.602, 0.083, -0.065, 0.039],
          [0.615, 0.047, -0.047, 0.015],
        ],
    false,
    bull,
  )
  maxilla(
    j,
    bull
      ? [
          [-0.108, 0.172, -0.064, -0.214],
          [0.053, 0.204, -0.078, -0.267],
          [0.188, 0.164, -0.111, -0.262],
          [0.282, 0.133, -0.116, -0.222],
          [0.462, 0.123, -0.132, -0.217],
          [0.542, 0.109, -0.119, -0.201],
          [0.582, 0.074, -0.107, -0.183],
        ]
      : [
          [-0.075, 0.16, -0.092, -0.155],
          [0.067, 0.183, -0.109, -0.228],
          [0.196, 0.135, -0.111, -0.213],
          [0.312, 0.117, -0.108, -0.181],
          [0.462, 0.098, -0.126, -0.185],
          [0.538, 0.084, -0.117, -0.172],
          [0.575, 0.047, -0.102, -0.144],
        ],
    true,
    bull,
  )
  // Open at you, a mouth is flesh going back into the dark, not a black box.
  m.surface = j.surface = bull ? hollow : gum
  loft(
    m,
    [
      [0.013, -0.092, 0.15, 0.077],
      [0.211, -0.084, 0.141, 0.044],
      [0.494, -0.099, 0.11, 0.031],
      [0.582, -0.083, 0.064, 0.024],
    ],
    bull ? seam : (back) => (back === 0 ? '#1c0c0d' : back === 1 ? '#43191c' : '#5c2628'),
  )
  loft(
    j,
    [
      [0.02, -0.117, 0.09, 0.032],
      [0.212, -0.1, bull ? 0.103 : 0.074, 0.031],
      [bull ? 0.488 : 0.4, -0.113, bull ? 0.069 : 0.05, 0.024],
      [bull ? 0.529 : 0.47, -0.122, 0.01, 0.005],
    ],
    bull ? '#62292a' : (back) => (back === 0 ? '#1c0c0d' : back === 1 ? '#4a1b1e' : '#642a2c'),
  )
  for (const s of [-1, 1]) {
    orbit(m, s, bull)
    // Raised nasal seam and an inset nostril under its heavy outer edge.
    loft(
      m,
      [
        [0.206, 0.065, 0.036, 0.028, s * 0.115],
        [0.337, 0.045, 0.017, 0.018, s * 0.096],
        [0.509, 0.068, 0.022, 0.019, s * 0.075],
        [0.571, 0.049, 0.013, 0.01, s * 0.079],
      ],
      ridge,
      6,
    )
    m.surface = hollow
    loft(
      m,
      [
        [0.468, 0.031, 0.004, 0.003, s * 0.122],
        [0.526, 0.03, 0.012, 0.021, s * 0.12],
        [0.571, 0.019, 0.01, 0.012, s * 0.103],
      ],
      '#090e11',
      7,
    )
    if (bull) {
      m.surface = j.surface = hide
      loft(
        m,
        [
          [0.137, 0.025, 0.031, 0.032, s * 0.161],
          [0.214, 0.057, 0.041, 0.047, s * 0.166],
          [0.364, 0.089, 0.025, 0.034, s * 0.124],
          [0.538, 0.08, 0.023, 0.03, s * 0.104],
        ],
        '#605448',
        6,
      )
      loft(
        m,
        [
          [0.479, 0.056, 0.022, 0.022, s * 0.123],
          [0.535, 0.053, 0.018, 0.026, s * 0.133],
          [0.579, 0.046, 0.012, 0.017, s * 0.12],
        ],
        '#161820',
        6,
      )
      loft(
        j,
        [
          [-0.145, -0.123, 0.021, 0.052, s * 0.115],
          [0.018, -0.154, 0.047, 0.113, s * 0.173],
          [0.116, -0.182, 0.021, 0.064, s * 0.181],
          [0.321, -0.176, 0.007, 0.012, s * 0.134],
        ],
        '#675444',
        7,
      )
      j.surface = hollow
      j.tri('#391c1a', [s * 0.148, -0.063, -0.108], [s * 0.143, -0.171, 0.241], [s * 0.163, 0.088, 0.071])
    }
    for (let i = 0; i < 9; i++) {
      const z = 0.206 + i * 0.043
      if (i !== 2 || s > 0)
        tooth(
          m,
          // A hunter's teeth close inside its lip: a shut mouth shows none.
          s * (bull ? 0.154 - i * 0.005 : 0.108 - i * 0.004),
          -0.074 - 0.013 * Math.sin(i * 0.41),
          z,
          -[0.052, 0.063, 0.049, 0.074, 0.048, 0.061, 0.086, 0.052, 0.057][i]! * (bull ? 1.29 : 0.92),
          bull ? 0.018 : 0.014,
        )
      if (i < 7) tooth(j, s * ((bull ? 0.137 : 0.1) - 0.006 * i), -0.143, z + 0.017, i % 3 ? 0.052 : 0.071, 0.014)
    }
    tooth(m, 0.064 * s, -0.069, 0.574, -0.055, 0.015)
    tooth(m, 0.023 * s, -0.059, 0.589, -0.035, 0.013)
  }
  m.surface = hide
  if (!bull && !frill) {
    for (let i = -1; i <= 1; i++) {
      const x = 0.063 * i
      loft(
        m,
        [
          [-0.398 + 0.08 * Math.abs(i), 0.069, 0.003, 0.006, x * 1.5],
          [-0.213, 0.192, 0.032, 0.037, x],
          [-0.04, 0.18, 0.037, 0.049, x],
          [0.113, 0.142, 0.023, 0.022, x * 0.68],
        ],
        i === 0 ? '#83352a' : '#412528',
        5,
      )
    }
  }
  if (frill)
    for (const s of [-1, 1]) {
      loft(
        m,
        [
          // Close together and laid back: from in front one low ridge, from the side the two blades it is known by.
          [-0.232 - 0.07 * (sail - 1), 0.176 + 0.09 * (sail - 1), 0.01, 0.012 * sail, (0.062 + 0.035 * (sail - 1)) * s],
          [-0.068, 0.201 + 0.06 * (sail - 1), 0.021, 0.072 * sail, (0.058 + 0.03 * (sail - 1)) * s],
          [0.083, 0.177 + 0.05 * (sail - 1), 0.021, 0.078 * sail, (0.052 + 0.02 * (sail - 1)) * s],
          [0.301, 0.074, 0.011, 0.018, 0.043 * s],
        ],
        '#884127',
        6,
      )
      for (let i = 0; i < 5; i++) {
        // Bred for it, it carries the collar half open.
        const tip: V = [(0.27 - 0.022 * i) * (collar + 0.5 * open) * s, (0.055 - 0.088 * i) * collar + 0.05 * open, (-0.475 - 0.035 * i) * (1 - 0.18 * open)]
        m.tri(i % 2 ? '#512324' : '#823029', [s * 0.19, 0.066 - 0.053 * i, 0.03], tip, [tip[0] - 0.03 * s, tip[1] - 0.122, tip[2] + 0.05])
        m.tri('#461d20', [s * 0.19, 0.066 - 0.053 * i, 0.03], [tip[0] - 0.03 * s, tip[1] - 0.122, tip[2] + 0.05], [s * 0.145, -0.172, -0.23])
      }
    }
  const head = m.finish(),
    jaw = j.finish()
  if (look?.markings.length) mark(head, look)
  head.add(jaw)
  const shut = lids(press)
  head.add(shut)
  return { head, jaw, lids: shut }
}

/** What it wears lies over its head too, where that is all over it; a mask of one copy is round its eyes. */
function mark(head: Mesh, look: Traits): void {
  const paint = head.geometry.getAttribute('paint'), at = head.geometry.getAttribute('position'), out = new Float32Array(paint.count * 4)
  for (let i = 0; i < paint.count; i += 3) {
    if (paint.getW(i) !== hide) continue
    const z = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3
    const worn = look.markings.find((m) => m.n === 2 || (m.what === 'mask' && Math.abs(z - 0.17) < 0.12))
    if (!worn) continue
    for (let j = i; j < i + 3; j++) out.set([at.getX(j) / 0.21, at.getY(j) / 0.2, 6 + at.getZ(j) / 0.24, worn.what === 'mask' ? WEAR.dark : wearOf(worn.what)], 4 * j)
  }
  head.geometry.setAttribute('pelt', new BufferAttribute(out, 4))
}
