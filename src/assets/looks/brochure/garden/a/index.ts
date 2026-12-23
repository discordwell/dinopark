import { broadleaf, shrub, spray } from '../../foliage.ts'
import { arc, blue, cream, Cut, gold, ink, lime, orange, paper, random, red, sea, tile } from '../../ink.ts'
import type { GardenHand, Joins } from '../seam.ts'

const darkLeaf = '#0b5947'
const leaf = '#198050'
const lightLeaf = '#62b943'
const wood = '#8c4c2d'
const warmWood = '#b86d3d'
const stone = '#d8c98d'
const stoneShade = '#a68b61'

const inkSeed = (colour: string, salt: number): number => {
  let n = salt + 17
  for (let i = 0; i < colour.length; i++) n = Math.imul(n ^ colour.charCodeAt(i), 16777619)
  return n >>> 0
}

const side = (j: Joins, k: keyof Joins): boolean => j[k]

function segment(m: Cut, axis: 'x' | 'z', centre: number, depth: number, height: number, accent?: string) {
  const dims = axis === 'x' ? [3, depth] : [depth, 3]
  const upper = axis === 'x' ? [2.96, depth - 0.12] : [depth - 0.12, 2.96]
  const x = axis === 'x' ? centre : 0
  const z = axis === 'x' ? 0 : centre
  m.box(darkLeaf, x, height * 0.38, z, dims[0]!, height * 0.76, dims[1]!)
  m.box(leaf, x, height * 0.78, z, upper[0]!, height * 0.55, upper[1]!)
  m.box(lightLeaf, x, height * 0.98, z, upper[0]! * 0.87, height * 0.12, upper[1]! * 0.82)
  if (accent) {
    const y = height + 0.03
    for (const p of [-1.15, -0.35, 0.58, 1.25]) {
      const px = axis === 'x' ? centre + p : 0
      const pz = axis === 'x' ? 0 : centre + p
      m.tri(accent, [px - 0.16, y, pz], [px + 0.16, y, pz], [px, y + 0.17, pz + 0.02])
      m.tri(accent, [px, y, pz - 0.04], [px + 0.03, y, pz + 0.2], [px + 0.09, y + 0.15, pz])
    }
  }
}

function joinRun(m: Cut, joins: Joins, height: number, accent?: string) {
  m.box(darkLeaf, 0, height * 0.38, 0, 2.42, height * 0.76, 2.42)
  m.box(leaf, 0, height * 0.78, 0, 2.38, height * 0.55, 2.38)
  m.box(lightLeaf, 0, height * 0.98, 0, 2.18, height * 0.12, 2.18)
  if (side(joins, 'east')) segment(m, 'x', 1.5, 2.4, height, accent)
  if (side(joins, 'west')) segment(m, 'x', -1.5, 2.4, height, accent)
  if (side(joins, 'north')) segment(m, 'z', -1.5, 2.4, height, accent)
  if (side(joins, 'south')) segment(m, 'z', 1.5, 2.4, height, accent)
}

function wallPanel(m: Cut, length: number, look: number, colour: string) {
  m.box(look === 1 ? '#166b57' : look === 2 ? '#17705a' : colour, 0, 2.3, 0, length, 4.6, 0.8)
  m.box(stoneShade, 0, 0.12, 0, length, 0.24, 0.9)
  if (look === 0) {
    for (let x = -length / 2 + 0.5; x < length / 2; x += 1) {
      m.box(warmWood, x, 2.32, 0.411, 0.055, 4.15, 0.018)
      m.box(warmWood, x, 2.32, -0.411, 0.055, 4.15, 0.018)
    }
    for (const y of [1.05, 2.32, 3.55]) {
      m.box(gold, 0, y, 0.416, length - 0.15, 0.06, 0.02)
      m.box(gold, 0, y, -0.416, length - 0.15, 0.06, 0.02)
    }
  } else if (look === 1) {
    for (const z of [-0.42, 0.42]) {
      m.tri(darkLeaf, [-length / 2 + 0.1, 0.55, z], [-length / 2 + 0.9, 3.25, z], [-length / 2 + 1.8, 0.55, z])
      m.tri(lightLeaf, [-length / 2 + 0.55, 0.55, z + (z > 0 ? 0.02 : -0.02)], [0.18, 3.9, z], [0.95, 0.55, z])
      m.tri(leaf, [0.5, 0.55, z], [1.35, 3.45, z], [2.3, 0.55, z])
    }
    for (const z of [-0.423, 0.423]) for (const x of [-1.1, 1.1]) shrub(m, x, 0.25, z * 0.9, 0.38, 1.05, lime)
  } else {
    for (const z of [-0.423, 0.423]) {
      m.tri(gold, [-1.15, 1.15, z], [0.2, 1.05, z], [-0.05, 2.1, z])
      m.tri(orange, [-0.05, 2.1, z], [0.7, 1.12, z], [1.7, 1.3, z])
      m.tri(red, [0.7, 1.12, z], [1.7, 1.3, z], [2.1, 0.75, z])
      m.tri(paper, [-0.14, 2.08, z + 0.01], [0.14, 2.18, z + 0.01], [0.02, 2.35, z + 0.01])
      m.tri(cream, [1.55, 1.28, z + 0.01], [1.85, 1.34, z + 0.01], [1.73, 1.52, z + 0.01])
    }
  }
}

function runWall(m: Cut, joins: Joins, look: number, colour: string) {
  const draw = (centre: number) => m.at([centre, 0, 0], 0, () => wallPanel(m, 3.1, look, colour))
  m.box(look === 1 ? '#166b57' : look === 2 ? '#17705a' : colour, 0, 2.3, 0, 0.8, 4.6, 0.8)
  if (side(joins, 'east')) draw(1.5)
  if (side(joins, 'west')) draw(-1.5)
  if (side(joins, 'north')) m.at([0, 0, -1.5], Math.PI / 2, () => wallPanel(m, 3.1, look, colour))
  if (side(joins, 'south')) m.at([0, 0, 1.5], Math.PI / 2, () => wallPanel(m, 3.1, look, colour))
}

function flower(m: Cut, x: number, z: number, y: number, colour: string, turn: number) {
  m.tri(leaf, [x - 0.03, 0.48, z], [x + 0.03, 0.48, z], [x, y, z])
  m.tri(darkLeaf, [x, 0.48, z], [x + 0.02, 0.48, z], [x + 0.04, y, z + 0.02])
  // A shallow graphic head gives a whole bed a readable colour block at map scale.
  m.disc(colour, x, y + 0.04, z, 0.2, 0.16, 5)
  for (let i = 0; i < 3; i++) {
    const [s, c] = arc(i * 1.7 + turn, 5)
    m.tri(colour, [x, y + 0.05, z], [x + s * 0.24, y + 0.06, z + c * 0.24], [x + s * 0.1, y + 0.2, z + c * 0.1])
  }
  m.disc(gold, x, y + 0.2, z, 0.065, 0.065, 3)
}

function plank(m: Cut, x: number, y: number, z: number, w: number, d: number, colour: string) {
  m.box(colour, x, y, z, w, 0.09, d)
  m.box(ink, x, y + 0.06, z + d / 2 + 0.006, w, 0.025, 0.012)
}

function blossom(m: Cut, x: number, y: number, z: number, colour: string, r = 0.18) {
  for (let i = 0; i < 5; i++) {
    const [s, c] = arc(i, 5)
    m.tri(colour, [x, y, z], [x + s * r, y + 0.02, z + c * r], [x + s * r * 0.55, y + r * 0.72, z + c * r * 0.55])
  }
  m.disc(gold, x, y + r * 0.72, z, r * 0.26, r * 0.26, 5)
}

function rock(m: Cut, x: number, y: number, z: number, r: number, h: number, colour = stoneShade) {
  m.lathe((_, j) => j === 0 ? colour : j % 2 ? stone : paper, [[y, r, r, x, z], [y + h * 0.72, r * 0.78, r * 0.72, x, z], [y + h, r * 0.34, r * 0.3, x, z]], 6)
}

export const garden: GardenHand = {
  leaves: [darkLeaf, leaf, lightLeaf, '#b0de45'],

  hedge(m, joins, colour) {
    joinRun(m, joins, 2.8, colour)
    m.box(warmWood, 0, 0.08, 0, 2.55, 0.16, 2.55)
    m.shadowShape((c) => {
      c.box(ink, 0, 1.25, 0, 2.5, 2.5, 2.5)
      if (joins.east || joins.west) c.box(ink, 0, 1.25, 0, 6, 2.5, 2.4)
      if (joins.north || joins.south) c.box(ink, 0, 1.25, 0, 2.4, 2.5, 6)
    })
  },

  wall(m, joins, look, colour) {
    runWall(m, joins, look % 3, colour)
    m.shadowShape((c) => {
      c.box(ink, 0, 2.3, 0, 0.82, 4.6, 0.82)
      if (joins.east || joins.west) c.box(ink, 0, 2.3, 0, 6, 4.6, 0.82)
      if (joins.north || joins.south) c.box(ink, 0, 2.3, 0, 0.82, 4.6, 6)
    })
  },

  roof(m, joins) {
    m.box('#4b9656', 0, 6.1, 0, 24, 1, 24)
    m.box('#86c767', 0, 6.64, 0, 23.6, 0.08, 23.6)
    for (let i = -10; i <= 10; i += 2) m.box(i % 4 ? '#6ab35a' : '#a1d66c', i, 6.71, 0, 0.08, 0.06, 23.4)
    for (const x of [-6, 0, 6]) for (const z of [-6, 0, 6]) spray(m, x, 6.72, z, 0.6, 0.45, 5)
    for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) shrub(m, x, 6.72, z, 0.72, 0.58, lightLeaf)
    const edge = (x: number, z: number) => {
      const alongZ = x !== 0
      m.box(warmWood, x, 6.76, z, alongZ ? 0.34 : 23.7, 0.23, alongZ ? 23.7 : 0.34)
      for (const q of [-8, 0, 8]) m.box(leaf, alongZ ? x : q, 7.08, alongZ ? q : z, 0.5, 0.56, 0.32)
    }
    if (!joins.north) edge(0, -11.85)
    if (!joins.south) edge(0, 11.85)
    if (!joins.west) edge(-11.85, 0)
    if (!joins.east) edge(11.85, 0)
    for (const x of [-9.6, 9.6]) for (const z of [-9.6, 9.6]) {
      m.post(wood, x, 3.15, z, 0.3, 6.3, 0.23)
      m.box(gold, x, 6.27, z, 0.54, 0.15, 0.54)
    }
    m.shadowShape((c) => c.box(ink, 0, 6.1, 0, 24, 1, 24))
  },

  flowers(m, colour) {
    m.box('#a8663e', 0, 0.12, 0, 5.56, 0.24, 5.56)
    m.box('#3c9a4a', 0, 0.38, 0, 5.3, 0.38, 5.3)
    m.box(gold, 0, 0.56, -2.66, 5.45, 0.12, 0.16)
    m.box(gold, 0, 0.56, 2.66, 5.45, 0.12, 0.16)
    m.box(gold, -2.66, 0.56, 0, 0.16, 0.12, 5.45)
    m.box(gold, 2.66, 0.56, 0, 0.16, 0.12, 5.45)
    const r = random(inkSeed(colour, 419))
    for (let i = 0; i < 24; i++) {
      const x = -2.15 + r() * 4.3, z = -2.15 + r() * 4.3
      flower(m, x, z, 0.7 + r() * 0.18, colour, r() * 2)
      if (i % 4 === 0) spray(m, x + 0.1, 0.48, z - 0.04, 0.2, 0.24, 4)
    }
    m.shadowShape((c) => c.box(ink, 0, 0.34, 0, 5.5, 0.68, 5.5))
  },

  trees(m, look) {
    if (look === 1) {
      m.lathe((_, j) => j ? warmWood : wood, [[0, 0.42, 0.42], [5.4, 0.2, 0.2, 0.14, 0]], 6, false)
      m.disc(darkLeaf, 0, 7.98, 0, 1.65, 1.65, 8, 0.2)
      m.disc(lightLeaf, 0, 8.14, 0, 1.12, 1.12, 8, 0.16)
      for (let i = 0; i < 6; i++) {
        const [s, c] = arc(i, 6)
        m.beam(leaf, [0.12, 4.8, 0], [s * 2.65, 7.95, c * 2.65], 0.23, 0.18)
        m.tri(darkLeaf, [0.12, 7.75, 0], [s * 2.9, 8.08, c * 2.9], [s * 2.28 - c * 0.62, 8.95, c * 2.28 + s * 0.62])
        m.tri(lightLeaf, [s * 2.65, 7.95, c * 2.65], [s * 2.2 - c * 0.5, 8.86, c * 2.2 + s * 0.5], [s * 1.82, 8.15, c * 1.82])
        m.tri(leaf, [s * 2.4, 8.02, c * 2.4], [s * 1.35 - c * 0.7, 8.72, c * 1.35 + s * 0.7], [s * 1.05, 8.1, c * 1.05])
      }
      for (let i = 0; i < 4; i++) shrub(m, Math.sin(i * 2.2) * 1.4, 0, Math.cos(i * 2.2) * 1.4, 0.52, 0.72, leaf)
    } else {
      const form = look === 2 ? 2 : look === 3 ? 2 : 0
      m.at([0, 0, 0], 0, () => broadleaf(m, form, false), [0.68, 1.2, 0.68])
      if (look === 2) {
        for (const [x, y, z] of [[-1.2, 5.4, 0.1], [1.3, 6.2, -0.3], [0.2, 7.4, -0.65]] as const) blossom(m, x, y, z, paper, 0.36)
      }
      for (let i = 0; i < 4; i++) shrub(m, Math.sin(i * 1.7) * 1.35, 0, Math.cos(i * 1.7) * 1.35, 0.43, 0.62, i % 2 ? lightLeaf : leaf)
    }
    m.shadowShape((c) => {
      c.disc(ink, 0, 0.03, 0, 2.55, 2.55, 8)
      c.box(ink, 0, 3.2, 0, 0.45, 6.4, 0.45)
    })
  },

  bench(m, colour) {
    for (const x of [-1.3, 1.3]) {
      m.box(ink, x, 0.42, 0, 0.2, 0.84, 0.82)
      m.box(wood, x, 0.85, 0, 0.3, 0.16, 0.92)
      m.beam(wood, [x, 0.92, -0.38], [x, 1.72, -0.38], 0.14, 0.14)
    }
    for (const z of [-0.36, -0.08, 0.2]) plank(m, 0, 0.92, z, 3.1, 0.22, colour)
    for (const z of [-0.43, -0.22]) m.box(colour, 0, 1.69, z, 3.1, 0.18, 0.16)
    m.box(ink, 0, 0.97, 0.24, 3.08, 0.08, 0.08)
    m.shadowShape((c) => { c.box(ink, 0, 0.78, 0, 3.35, 0.22, 1); c.box(ink, 0, 1.45, -0.36, 3.35, 1.7, 0.16) })
  },

  lamp(m, colour) {
    m.post(ink, 0, 0.18, 0, 0.55, 0.36, 0.44)
    m.post(sea, 0, 2.65, 0, 0.2, 4.9, 0.17)
    m.post(gold, 0, 5.05, 0, 0.38, 0.24, 0.28)
    for (const x of [-0.82, 0, 0.82]) {
      m.beam(ink, [0, 5.2, 0], [x, 5.82, 0], 0.1, 0.1)
      m.box(colour, x, 5.94, 0, 0.5, 0.14, 0.5)
      m.post(ink, x, 6.22, 0, 0.09, 0.55, 0.08)
      m.post(ink, x, 6.55, 0, 0.42, 0.1, 0.35)
    }
    m.shadowShape((c) => { c.box(ink, 0, 2.6, 0, 0.34, 5.2, 0.34); c.disc(ink, 0, 0.04, 0, 1, 0.55, 8) })
  },

  lampGlass(m, colour) {
    for (const x of [-0.82, 0, 0.82]) {
      m.post(paper, x, 6.2, 0, 0.32, 0.5, 0.26, 8)
      m.disc(colour, x, 6.46, 0, 0.15, 0.15, 8)
    }
  },

  stall(m, look, colour) {
    m.box('#e7c77b', 0, 1.45, 0, 4.7, 2.9, 3.72)
    m.box(ink, 0, 0.18, 0, 4.9, 0.36, 3.92)
    m.box(paper, 0, 2.35, 1.91, 4.82, 0.18, 0.16)
    m.box(warmWood, 0, 2.1, 1.56, 4.76, 0.5, 0.5)
    m.box(paper, 0, 4.25, 0, 5.02, 0.18, 4.02)
    const trade = look === 0 ? blue : look === 1 ? red : gold
    for (let i = -2; i < 2; i++) {
      m.box(i % 2 ? trade : paper, i + 0.5, 4.12, 0, 1.18, 0.32, 4.08)
      m.box(i % 2 ? trade : paper, i + 0.5, 4.36, 0, 1.18, 0.05, 4.08)
    }
    for (const x of [-2.18, 2.18]) m.post(ink, x, 2.3, 1.5, 0.12, 4.1, 0.1)
    if (look === 0) {
      for (const x of [-1.35, 0, 1.35]) {
        m.box(blue, x, 2.65, 1.66, 0.9, 0.48, 0.52)
        m.disc(paper, x, 2.93, 1.66, 0.25, 0.25, 7)
        m.tri(colour, [x - 0.24, 2.94, 1.66], [x + 0.24, 2.94, 1.66], [x, 3.37, 1.66])
      }
    } else if (look === 1) {
      for (const [x, y, c] of [[-1.4, 3.25, red], [-0.45, 3.52, blue], [0.58, 3.2, gold], [1.45, 3.55, '#ff6fa3']] as const) {
        m.post(ink, x, 3.12, 1.66, 0.045, 1.65, 0.04)
        m.disc(c, x, y, 1.66, 0.3, 0.3, 8)
        m.tri(c, [x - 0.16, y, 1.66], [x + 0.16, y, 1.66], [x, y - 0.45, 1.66])
      }
    } else {
      for (const [x, c] of [[-1.25, red], [0, lime], [1.25, blue]] as const) {
        m.box(c, x, 2.95, 1.66, 0.5, 0.85, 0.5)
        m.disc(paper, x, 3.4, 1.66, 0.18, 0.18, 8)
      }
    }
    m.shadowShape((c) => c.box(ink, 0, 2.25, 0, 5.1, 4.5, 4.1))
  },

  fountain(m, look, colour) {
    m.lathe((_, j) => j ? stone : stoneShade, [[0, 5.5, 5.5], [0.35, 5.35, 5.35], [0.7, 4.75, 4.75], [0.95, 4.2, 4.2]], 16, false)
    m.surface = tile.pond
    m.disc(blue, 0, 0.98, 0, 4.05, 4.05, 20, 0.08)
    m.surface = tile.enamel
    m.post(stone, 0, 2.1, 0, 0.55, 2.4, 0.42, 8)
    m.lathe((_, j) => j ? paper : stoneShade, [[2.95, 1.75, 1.75], [3.2, 1.55, 1.55], [3.45, 1.05, 1.05]], 10)
    if (look === 0) {
      m.post(stone, 0, 4.55, 0, 0.28, 2.3, 0.2, 8)
      m.lathe((_, j) => j ? paper : stoneShade, [[5.5, 1.3, 1.3], [5.75, 1.05, 1.05], [5.95, 0.6, 0.6]], 8)
      m.surface = tile.pond
      m.disc(blue, 0, 5.94, 0, 0.6, 0.6, 8)
      m.surface = tile.enamel
      m.post(paper, 0, 6.45, 0, 0.2, 0.8, 0.13, 8)
    } else {
      for (let i = 0; i < 3; i++) {
        const [s, c] = arc(i, 3)
        const x = s * 3.15, z = c * 3.15
        m.beam(darkLeaf, [x * 0.82, 1.1, z * 0.82], [x, 2.6, z], 0.26, 0.22)
        m.tri(leaf, [x - c * 0.42, 2.4, z + s * 0.42], [x + c * 0.42, 2.4, z - s * 0.42], [x, 3.3, z])
        m.tri(lightLeaf, [x, 3.3, z], [x - c * 0.22, 2.62, z + s * 0.22], [x + c * 0.22, 2.62, z - s * 0.22])
        m.surface = tile.pond
        m.beam(blue, [x, 3.28, z], [x, 4.5, z], 0.08, 0.08)
        m.surface = tile.enamel
      }
      m.post(paper, 0, 4.75, 0, 0.25, 1.1, 0.18, 8)
      m.surface = tile.pond
      m.disc(blue, 0, 5.33, 0, 0.5, 0.5, 8)
      m.surface = tile.enamel
    }
    m.box(colour, 0, 0.2, 0, 9.9, 0.12, 9.9)
    m.shadowShape((c) => c.disc(ink, 0, 0.3, 0, 5.35, 5.35, 16))
  },

  arch(m, look, colour) {
    for (const x of [-5.2, 5.2]) {
      m.post(look === 0 ? stone : leaf, x, 3.2, 0, 0.7, 6.4, 0.52, 8)
      m.box(gold, x, 0.32, 0, 1.05, 0.18, 1.05)
    }
    if (look === 0) {
      m.beam(stoneShade, [-5.2, 6.05, 0], [0, 8.05, 0], 0.54, 0.44)
      m.beam(stone, [0, 8.05, 0], [5.2, 6.05, 0], 0.54, 0.44)
      for (const x of [-3.7, 0, 3.7]) m.post(paper, x, 7.0, 0, 0.23, 1.2, 0.17, 6)
    } else {
      for (let i = 0; i < 11; i++) {
        const t = i / 10, x = -4.8 + t * 9.6, y = 6.25 + Math.sin(t * Math.PI) * 1.95
        m.beam(leaf, [x, y - 0.2, 0], [x + 0.9, 6.25 + Math.sin(Math.min(1, t + 0.1) * Math.PI) * 1.95, 0], 0.34, 0.28)
        if (i % 2 === 0) blossom(m, x, y + 0.16, 0, colour, 0.34)
      }
      m.box(leaf, 0, 6.15, 0, 9.7, 0.58, 0.42)
      m.beam(lightLeaf, [-4.8, 6.4, 0.24], [0, 8.0, 0.24], 0.16, 0.12)
      m.beam(lightLeaf, [0, 8.0, 0.24], [4.8, 6.4, 0.24], 0.16, 0.12)
    }
    m.shadowShape((c) => { c.box(ink, -5.2, 3.2, 0, 1.1, 6.4, 1.1); c.box(ink, 5.2, 3.2, 0, 1.1, 6.4, 1.1); c.box(ink, 0, 7.1, 0, 10.6, 0.6, 0.5) })
  },

  tub(m) {
    m.lathe((_, j) => j ? warmWood : stoneShade, [[0, 2.5, 2.5], [0.25, 2.45, 2.45], [0.72, 2.2, 2.2], [0.8, 1.95, 1.95]], 8)
    m.surface = tile.garden
    m.disc(darkLeaf, 0, 0.79, 0, 1.9, 1.9, 10)
    m.surface = tile.enamel
    for (const [x, z] of [[-1.75, -1.75], [1.75, -1.75], [-1.75, 1.75], [1.75, 1.75]] as const) m.post(gold, x, 0.43, z, 0.13, 0.86, 0.11, 6)
    m.shadowShape((c) => c.disc(ink, 0, 0.4, 0, 2.45, 2.45, 8))
  },

  plinth(m, look) {
    const body = look === 0 ? stoneShade : look === 1 ? gold : colourForPlinth(look)
    const cap = look === 0 ? paper : look === 1 ? cream : red
    m.box(body, 0, 0.55, 0, 5, 1.1, 5)
    m.box(cap, 0, 1.22, 0, 5.2, 0.24, 5.2)
    m.box(body, 0, 1.85, 0, 4.65, 1.02, 4.65)
    m.box(cap, 0, 2.36, 0, 5.15, 0.16, 5.15)
    for (const z of [-2.54, 2.54]) m.panel(paper, 0, 1.25, z, 3.9, 0.78)
    for (const x of [-2.54, 2.54]) m.at([x, 0, 0], Math.PI / 2, () => m.panel(paper, 0, 1.25, 2.54, 3.9, 0.78))
    m.shadowShape((c) => c.box(ink, 0, 1.2, 0, 5.3, 2.4, 5.3))
  },

  rack(m, colour) {
    m.box(warmWood, 0, 0.18, 0, 4.9, 0.36, 1.86)
    m.box(ink, 0, 0.42, 0, 4.5, 0.15, 1.55)
    for (const x of [-2.1, 2.1]) {
      m.post(wood, x, 1.05, 0, 0.18, 2.1, 0.14, 6)
      m.post(wood, x, 1.15, -0.72, 0.16, 2.3, 0.13, 6)
    }
    for (const y of [0.84, 1.45, 2.05]) m.beam(colour, [-2.2, y, 0.12], [2.2, y, 0.12], 0.14, 0.14)
    for (let i = -2; i <= 2; i++) m.box(lime, i * 0.8, 0.62, -0.02, 0.38, 0.25, 1.2)
    m.shadowShape((c) => c.box(ink, 0, 1.06, 0, 4.9, 2.12, 1.9))
  },

  pool(m, look) {
    if (look === 0) {
      m.lathe((_, j) => j ? stone : stoneShade, [[0, 5.5, 5.5], [0.28, 5.4, 5.4], [0.62, 4.8, 4.8], [0.85, 4.35, 4.35]], 14)
      m.surface = tile.pond
      m.disc(blue, 0, 0.94, 0, 4.12, 4.12, 20, 0.1)
      m.surface = tile.enamel
      for (let i = 0; i < 6; i++) { const [s, c] = arc(i, 6); spray(m, s * 4.8, 0.66, c * 4.8, 0.34, 0.5, 4) }
    } else {
      m.lathe((_, j) => j ? blue : gold, [[0, 5.5, 5.5], [0.3, 5.45, 5.45], [0.7, 4.7, 4.7]], 16, false)
      m.surface = tile.pond
      m.disc(blue, 0, 0.88, 0, 4.35, 4.35, 20, 0.04)
      m.surface = tile.enamel
      for (const [x, z] of [[-2.2, -1.3], [2.25, 1.4], [-0.8, 2.4]] as const) {
        m.disc(lime, x, 0.76, z, 0.32, 0.22, 6)
        m.tri(gold, [x - 0.3, 0.77, z], [x + 0.3, 0.77, z], [x, 0.98, z])
      }
    }
    m.shadowShape((c) => c.disc(ink, 0, 0.28, 0, 5.4, 5.4, 16))
  },

  shade(m, look) {
    if (look === 1) {
      m.lathe((_, j) => j ? warmWood : wood, [[0, 0.55, 0.55], [8.6, 0.26, 0.26, 0.22, 0]], 6, false)
      for (let i = 0; i < 8; i++) {
        const [s, c] = arc(i + 0.2, 8)
        m.beam(leaf, [0.18, 8.2, 0], [s * 4.35, 10.05 + (i % 2) * 0.4, c * 4.35], 0.25, 0.2)
        m.tri(lightLeaf, [s * 4.35, 10.05, c * 4.35], [s * 3.7 - c * 0.6, 10.85, c * 3.7 + s * 0.6], [s * 3.3, 10.05, c * 3.3])
      }
    } else {
      m.at([0, 0, 0], 0, () => broadleaf(m, look === 2 ? 2 : look === 3 ? 2 : 0, false), [1.12, 1.47, 1.12])
      if (look === 2) for (const [x, y, z] of [[-2.8, 7.8, 0], [2.7, 8.5, -0.6], [0.2, 10.2, -1.4], [-0.4, 9.3, 1.4]] as const) blossom(m, x, y, z, paper, 0.5)
      if (look === 3) for (const [x, y, z] of [[-2.8, 7.9, 0.4], [2.4, 8.8, -0.7], [0.1, 10.4, -1.2]] as const) blossom(m, x, y, z, gold, 0.34)
    }
    m.shadowShape((c) => { c.disc(ink, 0, 0.03, 0, 4.45, 4.45, 10); c.box(ink, 0, 4.2, 0, 0.55, 8.4, 0.55) })
  },

  post(m, look) {
    if (look === 0) {
      m.lathe((_, j) => j ? warmWood : wood, [[0, 0.7, 0.7], [3.25, 0.37, 0.37], [4.0, 0.18, 0.18]], 6)
      m.box(ink, 0, 1.35, 0, 1.1, 0.2, 1.1)
      m.post(gold, 0, 3.92, 0, 0.25, 0.14, 0.17, 6)
    } else {
      rock(m, 0, 0, 0, 1.5, 2.5, stoneShade)
      rock(m, 0.6, 0.08, 0.1, 0.72, 2.1, stone)
      m.tri(ink, [-1.1, 0.1, 0.9], [0, 2.2, 0.9], [1.3, 0.16, 0.9])
    }
    m.shadowShape((c) => c.disc(ink, 0, 0.05, 0, 1.8, 1.8, 8))
  },
}

function colourForPlinth(look: number): string {
  return look === 2 ? '#177b87' : sea
}
