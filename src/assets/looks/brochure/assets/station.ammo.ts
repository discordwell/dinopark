import type { Press } from '../ink.ts'
import type { Light } from '../press.ts'
import { define, Cut, PI, ring, cream, glass, gold, ink, paper, red, sea, tile, lettering, stripe, switchPose } from '../kit.ts'

// Look r27 step 4, gameplay round twenty's ask: an open rack shows the rounds it holds, `variant` of its fourteen,
// filled from the bottom row's left, so a take on E is seen as the rack emptying. Variant 0 on an open rack (a view
// from before the rules carried the count) draws it full. The night with hands of your own has a tray of its own (TRAY).
// The open crate keeps its count independently of the carbine. ROBBED has its insert torn up.
export const TRAY = 100
export const ROBBED = 120
export const CARBINE = 140

const plate = '#97a49d', iron = '#243235', steel = '#819591', black = '#10191e'
const brass = ['#c87711', '#ed9f1c', '#ffd248', '#c47112', '#ffdb59'] as const

// A shoulder, a short straight neck, then the copper point. The heel and the primer
// only show on the rounds that have rolled out of the clips. All take the hut's light.
function cartridge(m: Cut, loose = false) {
  const copper = (i: number) => i === 4 || i === 2 ? '#aa4e2d' : '#5c281a'
  m.lathe((i, j) => j === 3 ? copper(i) : j === 1 ? '#ffcd53' : brass[i]!, [
    [0, 0.041, 0.041], [0.167, 0.04, 0.04], [0.19, 0.024, 0.024],
    [0.22, 0.024, 0.024], [0.264, 0.019, 0.019],
  ], 5, false)
  const nose = ring(5, (s, c) => [0.019 * s, 0.264, 0.019 * c])
  for (let i = 0; i < 5; i++) {
    m.tri(copper(i), nose[i]!, nose[(i + 1) % 5]!, [0, 0.312, 0])
  }
  if (loose) {
    m.lathe((_, j) => j ? '#542718' : '#ffd96a', [[-0.026, 0.044, 0.044], [-0.011, 0.044, 0.044], [0, 0.041, 0.041]], 5, false)
    m.disc('#db993d', 0, -0.026, 0, 0.044, 0.044, 5)
    m.disc('#674024', 0, -0.028, 0, 0.015, 0.015, 5)
  }
}

// The order in which each place fills. The third and fifth have come loose.
const clips = [
  [0, -0.056, [4, 1, 2, 6]],
  [-0.357, -0.144, [9, 7, 8, 10]],
  [0.357, -0.144, [13, 11, 12, 14]],
] as const

function load(m: Cut, rounds: number, rifle: boolean) {
  for (const [x, seat, slots] of clips) {
    if (rounds < Math.min(...slots)) continue
    const z = rifle ? 0.12 : seat
    m.box(iron, x, 0.032, z, 0.351, 0.062, 0.13)
    m.panel(steel, x, 0.052, z + 0.066, 0.351, 0.014)
    for (const [i, slot] of slots.entries()) {
      if (rounds < slot) continue
      m.at([x + (i - 1.5) * 0.088, 0.021, z], 0, () => cartridge(m), 1, -0.355, rifle ? -0.92 : -0.38)
    }
  }
  if (rounds >= 3) m.at([-0.47, 0.042, rifle ? 0.281 : 0.203], rifle ? 0.21 : 0.32, () => cartridge(m, true), 1, -PI / 2)
  if (rounds >= 5) m.at([0.096, 0.042, rifle ? 0.28 : 0.19], rifle ? 0.2 : 0.64, () => cartridge(m, true), 1, -PI / 2)
}

// Rest the stock on the raised back rim and tip the sights away from the walk
// so the broad side shows both from above and from the approach.
function carbine(m: Cut) {
  const wood = '#ba6432'
  // Both ends of the metre-long gun overhang the 66 cm raised lip.
  m.box(iron, -0.12, 0.749, -0.302, 0.66, 0.12, 0.182)
  m.at([-0.086, 0.899, -0.261], 0.105, () => {
    m.surface = tile.enamelRed
    // Heel, comb and wrist of the wooden stock.
    const stock = [[-0.494, -0.117, 0.032], [-0.304, -0.071, 0.026], [-0.245, -0.04, 0.003], [-0.176, -0.053, 0.036]] as const
    for (let i = 1; i < stock.length; i++) {
      const [a, l, t] = stock[i - 1]!, [b, u, v] = stock[i]!
      for (const z of [-0.037, 0.037])
        m.quad(wood, [a, l, z], [b, u, z], [b, v, z], [a, t, z])
      m.quad('#ae5126', [a, l, -0.037], [b, u, -0.037], [b, u, 0.037], [a, l, 0.037])
      m.quad('#bf9955', [a, t, 0.037], [b, v, 0.037], [b, v, -0.037], [a, t, -0.037])
    }
    m.quad('#bf9341', [-0.488, -0.016, 0.038], [-0.317, 0.013, 0.038], [-0.305, 0.026, 0.038], [-0.488, 0.031, 0.038])
    m.box(black, -0.494, -0.043, 0, 0.023, 0.155, 0.084)
    m.beam(wood, [-0.159, -0.028, 0], [-0.198, -0.158, 0], 0.054, 0.058)
    m.box('#324751', -0.038, 0, 0, 0.281, 0.107, 0.095)
    m.box('#445454', 0.164, -0.008, 0, 0.148, 0.082, 0.076)
    m.box('#b9c6bb', 0.019, 0.031, 0, 0.399, 0.032, 0.099)
    m.panel(black, -0.04, 0, 0.051, 0.108, 0.03)
    for (let i = 0; i < 4; i++) m.panel(black, 0.116 + 0.029 * i, -0.008, 0.04, 0.013, 0.046)
    m.box(black, -0.117, 0.069, 0, 0.046, 0.044, 0.045)
    m.box(steel, 0.018, -0.131, 0, 0.094, 0.167, 0.068)
    m.box(black, 0.018, -0.211, 0, 0.11, 0.023, 0.075)
    for (const x of [0.001, 0.034]) m.panel(iron, x, -0.134, 0.035, 0.012, 0.108)
    m.panel(steel, -0.09, -0.093, 0, 0.143, 0.013)
    m.panel(steel, -0.122, -0.069, 0, 0.012, 0.04)
    // Blued barrel, foresight and the widened muzzle of fp.rifle.
    m.box('#16232b', 0.356, 0.009, 0, 0.267, 0.056, 0.045)
    m.box(black, 0.469, 0.009, 0, 0.079, 0.073, 0.064)
    m.panel('#acbbb6', 0.334, 0.023, 0.024, 0.194, 0.024)
    m.panel(steel, 0.469, 0.025, 0.034, 0.079, 0.027)
    m.box(steel, 0.293, 0.051, 0, 0.023, 0.089, 0.029)
    m.surface = tile.enamel
  }, 1, 0, -0.31)
}

function tray(press: Press, rounds: number, robbed: boolean, rifle: boolean): Cut {
  const m = new Cut(press)
  m.shadowShape(c => c.box(ink, 0, 0.35, 0, 1.2, 0.7, 0.8))
  m.box(iron, 0, 0.05, 0, 1.2, 0.1, 0.8)
  for (const s of [-1, 1]) {
    m.at([0, 0, 0], s > 0 ? 0 : PI, () => {
      m.panel('#344e4c', 0, 0.38, 0.38, 1.16, 0.6)
      for (const x of [-0.46, 0.46]) {
        m.panel(black, x, 0.38, 0.384, 0.092, 0.6)
        m.panel(steel, x, 0.574, 0.389, 0.104, 0.118)
        m.panel(iron, x, 0.56, 0.392, 0.063, 0.035)
      }
      m.surface = tile.leaflet
      lettering(m, 'AMMO', 0, 0.383, 0.389, 0.72, 0.16, '#cdd4c6')
      m.surface = tile.enamel
    })
  }
  // Folded steel lip, low enough to see across the whole empty insert.
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
    const w = i % 2 ? 0.4 : 0.6, d = 1 - w
    if (i % 2) {
      m.panel('#334644', 0, 0.38, 0.58, 0.76, 0.6)
      m.panel(black, 0, 0.44, 0.584, 0.4, 0.12)
      m.panel(steel, 0, 0.486, 0.587, 0.355, 0.032)
    }
    m.panel(iron, 0, 0.67, d, 2 * w, 0.1)
    m.panel(black, 0, 0.67, d - 0.05, 2 * w - 0.1, 0.1)
    m.quad('#404e4a', [-w, 0.72, d], [w, 0.72, d], [w - 0.05, 0.72, d - 0.05], [0.05 - w, 0.72, d - 0.05])
  })
  const insert = () => {
    m.box(plate, 0, -0.013, 0, 1.099, 0.026, 0.699)
    for (const [x, z] of clips)
      m.at([x, 0.002, rifle ? 0.12 : z], 0, () => m.panel(black, 0, 0, 0, 0.351, 0.13), 1, 0, -PI / 2)
  }
  if (robbed) {
    m.at([0, 0.755, 0], 0, insert, 1, 0.06, 0.41)
    // R377: what whoever was here left behind, on the bare bottom before the wrenched plate.
    if (rounds > 0) { m.box('#151d1c', 0, 0.677, 0, 1.1, 0.026, 0.7); for (let i = 0; i < Math.min(3, rounds); i++) m.at([-0.37 + i * 0.16, 0.735, 0.27 - i * 0.03], 0.32 - i * 0.4, () => cartridge(m, true), 1, -PI / 2) }
    return m
  }
  // The clips lie lower in their packing under the gun. Lifting the last clip
  // takes the packing with it, baring the steel insert.
  if (rounds > 0) {
    m.box('#151d1c', 0, 0.677, 0, 1.1, 0.026, 0.7)
    m.at([0, 0.69, 0], 0, () => load(m, rounds, rifle))
  } else m.at([0, 0.69, 0], 0, insert)
  if (rifle) carbine(m)
  return m
}

export default define('station.ammo', (press, variant) =>
  switchPose('open', 'closed', (closed) => {
    if (!closed && variant >= CARBINE) return tray(press, Math.min(14, variant - CARBINE), false, true)
    if (!closed && variant >= TRAY) return tray(press, Math.min(14, variant >= ROBBED ? variant - ROBBED : variant - TRAY), variant >= ROBBED, false)
    const held = variant > 0 ? Math.min(14, variant) : 14
    const m = new Cut(press)
    m.box(ink, 0, 0.501, -0.111, 1.14, 0.94, 0.578)
    m.box(sea, 0, 0.077, 0, 1.19, 0.154, 0.791)
    m.box(m.night ? sea : gold, 0, 0.937, 0, 1.2, 0.126, 0.79)
    m.panel(ink, 0, 0.937, 0.397, 0.92, 0.126)
    m.surface = tile.leaflet
    lettering(m, 'AMMO', 0, 0.938, 0.4, 0.46, 0.085)
    // And on its back: come to from behind the hut it was a box with nothing on it (playtest two-3, 1033).
    m.at([0, 0, 0], PI, () => { m.surface = tile.enamel; m.panel(ink, 0, 0.937, 0.397, 0.92, 0.126); m.surface = tile.leaflet; lettering(m, 'AMMO', 0, 0.938, 0.4, 0.46, 0.085) })
    m.surface = tile.enamel
    for (const x of [-0.536, 0.536]) m.box(glass, x, 0.482, 0, 0.125, 0.901, 0.78)
    for (const [row, y] of [0.177, 0.498].entries()) {
      m.box(sea, 0, y, 0.201, 1.04, 0.054, 0.367)
      m.label(stripe, 0, y, 0.389, 0.91, 0.045)
      if (!closed) {
        for (let i = 0; i < Math.min(7, held - row * 7); i++) {
          const x = (i - 3) * 0.125
          m.box(m.night ? '#5c6863' : ink, x, y + 0.108, 0.28, 0.104, 0.162, 0.118)
          m.panel(m.night ? '#8da099' : paper, x, y + 0.115, 0.344, 0.06, 0.055)
          m.post(gold, x, y + 0.215, 0.295, 0.037, 0.072, 0.029, 6)
          m.post(cream, x, y + 0.269, 0.295, 0.026, 0.039, 0.006, 6)
        }
      }
    }
    if (closed) {
      m.box(glass, 0, 0.518, 0.324, 0.951, 0.707, 0.112)
      for (let i = 0; i < 8; i++) m.panel(sea, 0, 0.246 + i * 0.082, 0.386, 0.94, 0.012)
      m.box(ink, 0, 0.434, 0.383, 0.658, 0.247, 0.028)
      for (const x of [-0.126, 0, 0.126]) {
        m.panel(gold, x, 0.421, 0.4, 0.065, 0.106)
        m.tri(paper, [x - 0.033, 0.48, 0.4], [x + 0.033, 0.48, 0.4], [x, 0.538, 0.4])
      }
    } else {
      m.box(ink, 0, 0.833, 0.29, 0.96, 0.07, 0.17)
      m.surface = tile.lit
      m.panel(paper, 0, 0.839, 0.379, 0.64, 0.026)
    }
    m.surface = tile.enamel
    m.box(ink, 0.539, 0.723, 0.374, 0.089, 0.214, 0.051)
    m.surface = closed ? tile.stop : tile.lit
    m.panel(closed ? red : paper, 0.538, 0.768, 0.4, 0.051, 0.053)
    m.shadowShape((c) => c.box(ink, 0, 0.5, 0, 1.2, 1, 0.8))
    return m
  }),
  (clip, _t, variant): Light[] => {
    if (clip === 'closed') return [[0.538, 0.768, 0.4, -0.05]]
    if (variant >= TRAY) {
      const loaded = variant >= CARBINE ? variant > CARBINE : variant > TRAY && variant !== ROBBED
      return loaded ? [[0.14, 1.07, 0.58, 0.57]] : []
    }
    return [[0, 0.839, 0.379, 0.28], [0.538, 0.768, 0.4, 0.05]]
  },
)
