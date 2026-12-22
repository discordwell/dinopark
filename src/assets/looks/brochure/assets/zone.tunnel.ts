import { portrait } from '../wildlife.ts'
import {
  Cut,
  arrow,
  define,
  ink,
  instance,
  lettering,
  random,
  tile,
} from '../kit.ts'

const steel = '#536764'
const darkSteel = '#24383a'
const bone = '#b2b7a3'
const ochre = '#b27b32'
const rust = '#713f31'

function signBay(m: Cut, variant: number, z: number) {
  const pen = Math.floor(Math.abs(variant) / 100) || 7
  const animal = Math.floor(Math.abs(variant) / 10) % 10
  const id = Math.abs(pen) % 100
  m.at([0, 1.55, z], 0, () => {
    m.box(ink, 0, 0, 0, 1.92, 1.06, 0.035)
    m.surface = tile.interlock
    lettering(m, String(id).padStart(2, '0'), 0, 0.25, 0.021, 1.05, 0.62, '#fff0bd', 0.09)
    m.quad('#ffffff', [-0.82, -0.48, 0.022], [-0.38, -0.48, 0.022], [-0.38, -0.04, 0.022], [-0.82, -0.04, 0.022], portrait(200 + animal, true))
    m.quad('#ffffff', [0.08, -0.41, 0.022], [0.8, -0.41, 0.022], [0.8, -0.13, 0.022], [0.08, -0.13, 0.022], arrow)
    m.surface = tile.enamel
  })
}

export default define('zone.tunnel', (press, variant) => {
  const m = new Cut(press)
  const kind = Math.abs(variant) % 10
  const rand = random(700 + Math.abs(variant))

  // The floor has a dark wet pour under a removable service grille. Both ends
  // stay open so the four-metre bays join without a visible bulkhead.
  m.surface = tile.tunnelFloor
  m.box('#425557', 0, 0.045, 0, 4, 0.09, 3.04)
  m.surface = tile.enamel
  m.box('#1d2f34', 0, 0.075, 0, 3.72, 0.03, 2.28)
  m.box('#6b756a', 0, 0.096, 0, 0.055, 0.006, 2.36)
  for (const z of [-1.5, 1.5]) {
    m.surface = tile.cladding
    m.box('#4d615f', 0, 1.5, z * 1.02, 4, 3, 0.14)
    m.surface = tile.pond
    m.box('#315c5b', 0, 0.58, z * 1.02 + (z > 0 ? -0.045 : 0.045), 4, 0.24, 0.05)
    m.surface = tile.armour
    m.box(steel, 0, 2.42, z * 1.02 + (z > 0 ? -0.045 : 0.045), 4, 0.09, 0.05)
    m.surface = tile.enamel
    for (const y of [0.78, 0.9]) {
      const face = z * 1.02 + (z > 0 ? -0.071 : 0.071)
      m.quad('#82775d', [-1.95, y, face], [1.95, y, face], [1.95, y + 0.025, face], [-1.95, y + 0.025, face])
    }
  }
  m.surface = tile.cladding
  m.box('#263b3d', 0, 2.94, 0, 4, 0.12, 3.04)

  // Folded ribs and the two old cable trays make this a submarine passage,
  // while leaving the 2.4-metre walking lane clear from floor to head height.
  for (const x of [-1.5, 0, 1.5]) {
    m.surface = tile.armour
    for (const z of [-1.5, 1.5]) {
      m.box(bone, x, 1.48, z, 0.08, 2.92, 0.08)
      m.beam(bone, [x, 2.2, z], [x, 2.86, z * 0.84], 0.08, 0.08)
    }
  }
  for (const z of [-1.31, 1.31]) {
    m.surface = tile.conduit
    m.beam(darkSteel, [-1.95, 2.52, z], [1.95, 2.52, z], 0.12, 0.08)
  }
  // A paired round pipe run, with old collars that catch a lamp from the wet floor.
  for (const z of [-1.36, 1.36]) {
    m.surface = tile.enamel
    m.at([0, 1.94, z], 0, () => m.lathe('#304a4a', [[-1.9, 0.075, 0.075], [1.9, 0.075, 0.075]], 8, false), 1, Math.PI / 2)
    for (const x of [-1.5, 1.5]) m.box(ochre, x, 1.94, z + (z > 0 ? -0.075 : 0.075), 0.07, 0.17, 0.08)
  }
  m.surface = tile.pond
  m.box('#2d625f', 0, 0.094, 0, 3.6, 0.008, 1.8)

  if (kind === 2) {
    signBay(m, variant, 1.48)
    signBay(m, variant, -1.48)
  } else if (kind === 1) {
    m.surface = tile.armour
    m.box(darkSteel, 0.92, 1.48, 1.37, 0.58, 0.96, 0.08)
    m.box(ochre, 0.92, 1.94, 1.32, 0.38, 0.06, 0.04)
    m.box(steel, 0.92, 1.12, 1.32, 0.38, 0.06, 0.04)
  } else if (kind === 3) {
    // A shallow service alcove and a leak give one bay a different rhythm.
    m.surface = tile.armour
    m.box('#182c30', -0.68, 1.22, 1.39, 0.72, 1.8, 0.08)
    m.box(steel, -0.68, 2.14, 1.32, 0.86, 0.09, 0.1)
    for (let i = 0; i < 2; i++) {
      const x = -0.9 + rand() * 0.44
      const y = 1.8 - rand() * 0.78
      m.beam(rust, [x, y, 1.32], [x + (rand() - 0.5) * 0.06, y - 0.2 - rand() * 0.25, 1.32], 0.025)
    }
    m.box(darkSteel, 0.78, 1.45, -1.37, 0.52, 0.82, 0.08)
  }
  return instance(m.finish(false))
})
