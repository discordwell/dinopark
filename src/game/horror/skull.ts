import { Cut, loft, ring, type Press, type V } from '../../assets/looks/brochure/ink.ts'
import { BufferAttribute, type Mesh } from 'three'
import { taller } from '../../assets/looks/brochure/bodies/crowns/index.ts'
import { WEAR, wearOf } from '../../assets/looks/brochure/bodies/markings.ts'
import type { Look as Traits } from '../../core/data/genes.ts'
import { cornea, enamel, gum, hide, hollow, iris } from './wetSkin.ts'

const marrow = '#bea77b',
  shale = '#394343',
  ridge = '#68746e'

function band(m: Cut, a: V[], b: V[], ink: (i: number) => string) {
  for (let i = 0; i < a.length; i++) {
    const k = (i + 1) % a.length
    m.quad(ink(i), a[i]!, b[i]!, b[k]!, a[k]!)
  }
}

function fan(m: Cut, edge: V[], centre: V, ink: string) {
  for (let i = 0; i < edge.length; i++) m.tri(ink, edge[i]!, edge[(i + 1) % edge.length]!, centre)
}

// Half sections, from the spine down over the lip and back into the mouth.
// The gum rolls round the tooth roots, then recedes towards the midline.
type Slice = [z: number, half: number, lip: number, roof: number]
function maxilla(m: Cut, sections: Slice[], lower: boolean, bull: boolean) {
  const flank = lower ? '#726655' : bull ? '#685345' : '#465458'
  const inward = lower ? -1 : 1
  for (const s of [-1, 1]) {
    const rows = sections.map(([z, w, y, h]) => {
      const p = (x: number, t: number): V => [s * x * w, y + (h - y) * t, z]
      const inside = (x: number, d: number): V => [s * x * w, y + inward * d, z]
      if (z < 0) {
        return [
          p(0, 1), p(0.61, 0.93), p(0.94, 0.69), p(1, 0.4),
          p(0.86, 0.19), p(0.61, 0.06), p(0.32, 0.012), p(0, z > -0.06 ? 0.12 : 0),
        ]
      }
      const arch = z < 0.2 ? 0.087 : z > 0.54 ? -0.006 : 0.029
      return [
        p(0, 1), p(0.61, 0.93), p(0.94, 0.69), p(1, 0.23),
        p(0.95, 0), inside(0.73, -0.009), inside(0.54, 0.004), inside(0, arch),
      ]
    })
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1]!, b = rows[j]!
      const z = b[0]![2]
      for (let i = 0; i < a.length - 1; i++) {
        m.surface = hide
        let col = i === 0 ? shale : i < 3 ? flank : z < 0 ? '#62544a' : '#50362f'
        if (i >= 4 && z > 0 && z < 0.61) {
          m.surface = gum
          col = z < 0.2 ? '#240c11' : i === 4 ? '#68272a' : i === 5 ? '#9e4341' : z > 0.56 ? '#853237' : '#4e171e'
        }
        m.quad(col, a[i]!, b[i]!, b[i + 1]!, a[i + 1]!)
      }
    }
    m.surface = hide
    const base = rows[0]!, end = rows[rows.length - 1]!
    const nape: V = [0, (base[0]![1] + base[7]![1]) / 2, base[0]![2] - 0.034]
    for (let i = 0; i < base.length - 1; i++) {
      m.tri(i >= 4 ? '#62544a' : shale, base[i]!, base[i + 1]!, nape)
      if (i > 0 && i < 4) m.tri(shale, end[0]!, end[i]!, end[i + 1]!)
      if (i > 4) m.tri('#422b28', end[4]!, end[i]!, end[i + 1]!)
    }
    m.tri('#454341', end[0]!, end[4]!, end[7]!)
  }
}

// A few crowns have broken off obliquely at the bend. The others hook
// inward and back towards the throat.
function tooth(m: Cut, x: number, y: number, z: number, h: number, w: number, hook: number, worn: boolean) {
  m.surface = enamel
  const root = ring(4, (u, v) => [x + w * u, y - 0.012 * Math.sign(h), z + w * 1.32 * v])
  const bend = ring(4, (u, v) => [
    x * (1 - 0.15 * hook) + w * 0.69 * u, y + h * (worn ? 0.4 + 0.14 * v : 0.43), z + w * 0.83 * v - 0.003,
  ])
  const tip: V = [x * (1 - hook), y + h, z - (0.13 + hook) * Math.abs(h)]
  for (let i = 0; i < 4; i++) {
    const k = (i + 1) % 4
    m.wash('#806043', marrow, root[i]!, root[k]!, bend[k]!, bend[i]!)
    if (!worn) m.tri(i < 2 ? '#e3cd9d' : '#c0a37a', bend[i]!, bend[k]!, tip)
  }
  if (worn) m.quad('#dbc08a', bend[0]!, bend[1]!, bend[2]!, bend[3]!)

  // The gum turns across the nose in scallops over the incisor roots.
  if (h < 0 && z > 0.54) {
    m.surface = gum
    const socket = ring(4, (u, v) => [x + 1.6 * w * u, y + 0.012, z + 2 * w * v])
    const cuff = ring(4, (u, v) => [x + 0.81 * w * u, y - 0.013 - 0.003 * v, z + 1.06 * w * v - 0.002])
    band(m, socket, cuff, i => i === 0 || i === 3 ? '#a64345' : '#62232a')
  }
}

function teeth(m: Cut, sections: Slice[], lower: boolean, bull: boolean) {
  const lengths = lower ? [43, 58, 36, 52, 49, 37, 68, 44] : [41, 57, 65, 48, 69, 45, 73, 46, 60]
  const hooks = [0.17, 0.29, 0.13, 0.19, 0.32, 0.16, 0.27, 0.2, 0.34]
  const size = bull ? 1.23 : 1
  for (const s of [-1, 1]) {
    lengths.forEach((length, i) => {
      const z = (lower ? 0.243 : 0.215) + i * 0.04 + 0.002 * s * (i % 3)
      const k = sections.findIndex(section => section[0] >= z)
      const a = sections[k - 1]!, b = sections[k]!, t = (z - a[0]) / (b[0] - a[0])
      const x = s * (lower ? 0.77 : 0.68) * (a[1] + (b[1] - a[1]) * t), y = a[2] + (b[2] - a[2]) * t
      const worn = i === (s > 0 ? 4 : 1) + Number(lower)
      tooth(m, x, y, z, (lower ? 1 : -1) * 0.001 * length * size, size * (0.005 + length * 0.00014), hooks[i]!, worn)
    })
    if (lower) {
      tooth(m, s * 0.041, -0.104, 0.546, 0.055 * size, 0.014, 0.21, false)
      tooth(m, s * 0.016, -0.096, 0.554, 0.038 * size, 0.011, 0.1, s > 0)
    } else {
      tooth(m, s * 0.049 * size, -0.102, 0.545, (s > 0 ? -0.055 : -0.062) * size, 0.014, 0.24, false)
      tooth(m, s * 0.018, -0.096, 0.557, (s > 0 ? -0.048 : -0.041) * size, 0.014, 0.13, false)
    }
  }
}

// Pairs of transverse folds sweep forward to the midline of the vault.
// Each has a narrow light-catching edge and a steep dark face behind it.
function palate(m: Cut, bull: boolean) {
  m.surface = gum
  const folds: [z: number, half: number, edge: number, centre: number, sweep: number][] = [
    [0.178, 0.104, -0.107, -0.061, 0.04],
    [0.236, 0.091, -0.112, -0.086, 0.029],
    [0.301, 0.083, -0.109, -0.097, 0.038],
    [0.366, 0.075, -0.114, -0.094, 0.031],
    [0.422, 0.072, -0.119, -0.108, 0.024],
    [0.476, 0.068, -0.123, -0.109, 0.018],
    [0.514, 0.064, -0.117, -0.116, 0.015],
  ]
  for (const s of [-1, 1]) {
    folds.forEach(([z, w, y, h, sweep], i) => {
      const x = s * w * (bull ? 1.1 : 1)
      const end: V = [x, y + 0.022, z]
      const rise: V = [x * 0.68, y, z + sweep * 0.58]
      const peak: V = [x * 0.24, h - 0.008, z + sweep + s * 0.004]
      const notch: V = [0, h, z + sweep]
      for (const front of [false, true]) {
        const d = front ? 0.026 : -0.021
        const outer: V = [rise[0], y + 0.03, rise[2] + d]
        const inner: V = [peak[0], h + 0.023, peak[2] + d]
        const mid: V = [0, h + 0.026, notch[2] + d]
        const red = !front ? '#3a0e1a' : i < 2 ? '#551927' : i < 5 ? '#772331' : '#8c3038'
        m.tri(red, end, rise, outer)
        m.quad(red, rise, peak, inner, outer)
        m.quad(front ? '#551822' : red, peak, notch, mid, inner)
      }
    })
  }
}

// A pair of raised lobes falling away into a narrow channel. Keep the
// root dark, and turn the free end up behind the front teeth.
function tongue(j: Cut, bull: boolean) {
  j.surface = gum
  const sections: [z: number, half: number, top: number, groove: number][] = [
    [0.029, 0.106, -0.107, 0.006],
    [0.129, 0.087, -0.078, 0.009],
    [0.205, 0.074, -0.064, 0.01],
    [0.288, 0.061, -0.072, 0.009],
    [0.382, 0.053, -0.087, 0.007],
    [0.441, 0.048, -0.07, 0.005],
    [0.481, 0.031, -0.079, 0.004],
    [0.498, 0.013, -0.106, 0.003],
  ]
  for (const s of [-1, 1]) {
    const rows = sections.map(([z, w, h, groove]) => {
      const centre = 0.006 * Math.sin(16 * z)
      const p = (x: number, y: number): V => [centre + s * w * x * (bull ? 1.15 : 1), h - y, z]
      return [p(0, groove), p(0.14, 0), p(0.61, 0.005), p(1, 0.023), p(0.88, 0.065)]
    })
    const colours = ['#230911', '#4e1723', '#872835', '#a03940', '#ab3e46', '#bb4e4e', '#a33e42']
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1]!, b = rows[i]!, red = colours[i - 1]!
      for (let k = 0; k < 4; k++) {
        const ink = k === 0 || k === 3 ? (i < 3 ? '#330e18' : '#65222b') : red
        j.quad(ink, a[k]!, b[k]!, b[k + 1]!, a[k + 1]!)
      }
    }
    const end = rows.at(-1)!
    for (let k = 0; k < 4; k++) j.tri('#8c3036', end[k]!, end[k + 1]!, [0.006, -0.137, 0.499])
  }
}

// The two folds sweep concentric arcs about the hinge. At full gape the
// lower fold still slips behind the upper one. The turned edge is skin.
function cheek(m: Cut, s: number, lower: boolean, bull: boolean) {
  const angles = lower ? [0.61, 0.39, 0.18, -0.04, -0.22] : [0.28, 0.51, 0.73, 0.93, 1.12]
  const width = (lower ? 0.108 : 0.126) + (bull ? 0.015 : 0)
  const colours = ['#2d0a11', '#601824', '#812634', '#b64d51', '#865341', '#653532', '#53423d']
  const rows = [0.265, 0.257, 0.235, 0.214, 0.206].map((reach, i) => {
    const a = angles[i]!
    const p = (x: number, r: number): V => [s * (width + x), -r * Math.sin(a), r * Math.cos(a)]
    return [
      p(-0.032, 0.066), p(-0.016, 0.137), p(0.007, reach - 0.046),
      p(-0.004, reach - 0.018), p(0.003, reach), p(0.018, reach - 0.008), p(0.014, reach - 0.036), p(0.037, 0.109),
    ]
  })
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1]!, b = rows[i]!
    for (let k = 0; k < colours.length; k++) {
      m.surface = k < 4 ? gum : hide
      m.quad(colours[k]!, a[k]!, b[k]!, b[k + 1]!, a[k + 1]!)
    }
  }
}

// Looking in past the folds there is an arch of soft palate, then a
// narrowing, blind passage slanting down behind the tongue.
function throat(m: Cut, bull: boolean) {
  const arch = (w: number, h: number, y: number, z: number) => ring(12, (u, v) => [
    (bull ? 1.1 : 1) * w * u, y + h * v * (1 - 0.52 * u * u) + 0.004 * u, z + h * v * 0.67 - 0.011 * v * v,
  ])
  const base = arch(0.146, 0.074, -0.114, 0.105)
  const edge = arch(0.113, 0.059, -0.119, 0.141)
  const inner = arch(0.072, 0.033, -0.115, 0.127)
  const dark = arch(0.048, 0.016, -0.116, 0.086)
  m.surface = gum
  band(m, base, edge, i => i === 0 || i === 11 ? '#5d1922' : '#46151b')
  band(m, edge, inner, i => i === 2 || i === 9 ? '#782332' : '#511420')
  band(m, inner, dark, () => '#18060b')
  fan(m, dark, [0, -0.113, 0.041], '#040103')
}

// Looking out along local Z. Positive X runs back to the temple on either side.
function atEye(m: Cut, side: number, draw: () => void) {
  m.at([side * 0.181, 0.055, 0.158], side * 1.06, draw, [side, 1, 1])
}

// The corners of the eye are pinched. Carry the same opening through the
// wet edge, the rolled lips of the lids and the skin beyond the crease.
function eyeRing(w: number, h: number, depth: number, curve: number): V[] {
  return ring(12, (u, v) => [
    w * u,
    h * v * (1 - 0.32 * u * u) + 0.011 * u - 0.004 * v * v,
    depth - curve * u * u,
  ])
}

function orbit(m: Cut, s: number, bull: boolean) {
  atEye(m, s, () => {
    const upper = (i: number) => i < 3 || i >= 9
    const root = eyeRing(0.107, 0.084, -0.007, 0.025)
    const crease = eyeRing(0.082, 0.055, 0.023, 0.02)
    const roll = eyeRing(0.068, 0.042, 0.047, 0.025)
    const lip = eyeRing(0.057, 0.031, 0.044, 0.022)
    const limbus = eyeRing(0.052, 0.027, 0.036, 0.016)
    m.surface = hide
    band(m, root, crease, i => upper(i) ? '#2b3032' : bull ? '#5d4939' : '#414d4e')
    const top = bull ? '#72513e' : '#5f6968', bottom = bull ? '#81674f' : '#6a7469'
    band(m, crease, roll, i => upper(i) ? top : bottom)
    band(m, roll, lip, i => upper(i) ? '#342d28' : '#887960')
    m.surface = hollow
    band(m, lip, limbus, () => '#1c1110')

    // Amber below, in shadow above. The facets run from the slit out to the limbus.
    const gold = ring(12, (u, v) => [0.034 * u, 0.022 * v - 0.003 + 0.003 * u, 0.045 - 0.005 * u * u])
    const slit = ring(12, (u, v) => [0.0076 * u * Math.abs(u), 0.021 * v - 0.003, 0.049 - 0.003 * v * v])
    m.surface = iris
    band(m, limbus, gold, i => upper(i) ? '#52280f' : '#844116')
    const amber = [
      '#794218', '#9b5a1c', '#c88925', '#e6a936', '#ffcd5a', '#ce8022',
      '#f4b139', '#f0a931', '#dea22f', '#b6701c', '#965318', '#6c3710',
    ]
    band(m, gold, slit, i => amber[i]!)
    m.surface = hollow
    fan(m, slit, [0, -0.002, 0.05], '#080603')
    m.surface = cornea
    const glint = ring(5, (u, v) => [-0.008 + 0.006 * u, 0.006 + 0.005 * v - 0.002 * u, 0.05 + 0.001 * u])
    fan(m, glint, [-0.008, 0.006, 0.052], '#fffef3')
  })

  m.surface = hide
  loft(
    m,
    [
      [-0.145, 0.093, 0.017, 0.016, s * 0.147],
      [-0.016, 0.131, 0.07, 0.055, s * 0.151],
      [0.122, 0.13, 0.079, 0.051, s * 0.17],
      [0.187, 0.112, 0.057, 0.034, s * 0.183],
      [0.299, 0.042, 0.014, 0.014, s * 0.111],
    ],
    (_, i) => (i === 3 || i === 4 ? '#242528' : bull ? '#735039' : ridge),
    7,
  )
  loft(
    m,
    [
      [-0.123, -0.019, 0.031, 0.028, s * 0.169],
      [-0.009, -0.044, 0.055, 0.049, s * 0.19],
      [0.102, -0.015, 0.045, 0.032, s * 0.191],
      [0.219, 0.006, 0.021, 0.017, s * 0.164],
      [0.301, 0.006, 0.012, 0.006, s * 0.127],
    ],
    (_, i) => i === 0 || i === 5 ? (bull ? '#79614c' : '#57605f') : bull ? '#5f4a3c' : '#435156',
    6,
  )
}

// Two overlapping masses. The temple sinks in behind the eye while the
// lower muscle runs onto the moving ramus, covering the pivot as it turns.
function hinge(m: Cut, j: Cut, s: number, bull: boolean) {
  m.surface = hide
  m.lathe(
    (i) => i === 0 || i === 5 ? '#364042' : bull ? '#594239' : '#4a5657',
    [
      [-0.098, 0.043, 0.061, s * 0.164, -0.029],
      [-0.012, 0.061, 0.128, s * 0.18, -0.045],
      [0.078, 0.062, 0.11, s * 0.171, -0.018],
      [0.135, 0.039, 0.062, s * 0.151, 0.032],
    ],
    6,
    false,
  )
  if (bull) return
  j.surface = hide
  loft(j, [
    [-0.151, -0.106, 0.023, 0.028, s * 0.117],
    [-0.035, -0.115, 0.067, 0.099, s * 0.157],
    [0.07, -0.129, 0.055, 0.101, s * 0.151],
    [0.254, -0.152, 0.012, 0.019, s * 0.108],
  ], (_, i) => i === 0 || i === 5 ? '#424948' : i === 2 || i === 3 ? '#786856' : '#59554c', 6)
}

// The sleeping lids span the same opening. A low line bows across the globe.
function lids(press: Press): Mesh {
  const m = new Cut(press)
  for (const s of [-1, 1]) atEye(m, s, () => {
    const edge = eyeRing(0.068, 0.042, 0.046, 0.025)
    const fold = eyeRing(0.045, 0.028, 0.054, 0.012)
    const seam = eyeRing(0.04, 0.003, 0.057, 0.009)
    m.surface = hide
    band(m, edge, fold, i => i < 3 || i >= 9 ? '#575f58' : '#726857')
    band(m, fold, seam, i => i < 3 || i >= 9 ? ridge : '#4b5048')
    m.surface = hollow
    fan(m, seam, [0, -0.003, 0.059], '#140e0a')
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
  // Behind the jaw the nape wraps the neck end at about (0, -0.03, -0.12)
  // in skull space for both hunters, with radii about 0.125 and 0.13.
  const upper: Slice[] = bull
    ? [
        [-0.271, 0.112, -0.139, 0.082],
        [-0.187, 0.187, -0.184, 0.148],
        [-0.058, 0.227, -0.181, 0.207],
        [0.117, 0.208, -0.149, 0.179],
        [0.248, 0.173, -0.112, 0.136],
        [0.34, 0.15, -0.105, 0.121],
        [0.495, 0.14, -0.108, 0.129],
        [0.568, 0.126, -0.105, 0.102],
        [0.609, 0.098, -0.075, 0.065],
        [0.616, 0.078, -0.069, 0.019],
      ]
    : [
        [-0.264, 0.093, -0.124, 0.051],
        [-0.158, 0.176, -0.178, 0.143],
        [-0.032, 0.211, -0.154, 0.19],
        [0.118, 0.21, -0.125, 0.169],
        [0.239, 0.159, -0.102, 0.108],
        [0.353, 0.132, -0.098, 0.082],
        [0.478, 0.128, -0.114, 0.086],
        [0.556, 0.113, -0.105, 0.073],
        [0.602, 0.083, -0.08, 0.039],
        [0.615, 0.047, -0.047, 0.015],
      ]
  const lower: Slice[] = bull
    ? [
        [-0.108, 0.172, -0.064, -0.214],
        [0.053, 0.204, -0.078, -0.267],
        [0.188, 0.164, -0.111, -0.262],
        [0.282, 0.14, -0.103, -0.222],
        [0.462, 0.126, -0.103, -0.217],
        [0.542, 0.109, -0.106, -0.201],
        [0.582, 0.074, -0.097, -0.183],
      ]
    : [
        [-0.105, 0.149, -0.067, -0.177],
        [0.067, 0.183, -0.109, -0.228],
        [0.196, 0.135, -0.096, -0.213],
        [0.312, 0.124, -0.096, -0.181],
        [0.462, 0.109, -0.111, -0.191],
        [0.538, 0.099, -0.103, -0.177],
        [0.575, 0.063, -0.084, -0.144],
      ]
  maxilla(m, upper, false, bull)
  maxilla(j, lower, true, bull)
  teeth(m, upper, false, bull)
  teeth(j, lower, true, bull)
  throat(m, bull)
  palate(m, bull)
  tongue(j, bull)
  for (const s of [-1, 1]) {
    cheek(m, s, false, bull)
    cheek(j, s, true, bull)
    hinge(m, j, s, bull)
    orbit(m, s, bull)
    // Raised nasal seam and an inset nostril under its heavy outer edge.
    loft(
      m,
      [
        [0.206, 0.065, 0.036, 0.028, s * 0.115],
        [0.337, 0.055, 0.018, 0.021, s * 0.096],
        [0.509, 0.069, 0.022, 0.02, s * 0.075],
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
      6,
    )
    if (bull) {
      m.surface = j.surface = hide
      loft(
        m,
        [
          [0.137, 0.019, 0.031, 0.032, s * 0.14],
          [0.249, 0.063, 0.027, 0.046, s * 0.139],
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
        6,
      )
    }
  }
  m.surface = hide
  if (!bull && !frill) {
    for (let i = -1; i <= 1; i++) {
      const x = 0.063 * i
      loft(
        m,
        [
          [-0.398 + 0.08 * Math.abs(i), 0.069, 0.003, 0.006, x * 1.5],
          [-0.213, 0.196, 0.033, 0.041, x],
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
