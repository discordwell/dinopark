import { portrait } from '../wildlife.ts'
import { digit } from '../plates.ts'
import {
  Cut,
  PI,
  arrow,
  define,
  ink,
  instance,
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
    m.box(ink, 0, 0, 0, 1.56, 0.84, 0.035)
    m.surface = tile.number
    if (id >= 10) {
      m.label(digit(Math.floor(id / 10)), -0.27, 0.17, 0.02, 0.48, 0.62, false, true)
      m.label(digit(id % 10), 0.27, 0.17, 0.02, 0.48, 0.62, false, true)
    } else m.label(digit(id), 0, 0.17, 0.02, 0.58, 0.62, false, true)
    m.surface = tile.interlock
    m.label(portrait(200 + animal, true), -0.42, -0.27, 0.021, 0.34, 0.34, false, true)
    m.label(arrow, 0.38, -0.27, 0.021, 0.62, 0.24, false, true)
    m.surface = tile.enamel
  })
}

function valve(m: Cut, x: number, z: number, sign: number) {
  m.at([x, 1.03, z], 0, () => {
    m.surface = tile.armour
    m.post(ochre, 0, 0, 0, 0.16, 0.12, 0.14, 8)
    m.beam(steel, [-0.25, 0, 0], [0.25, 0, 0], 0.055, 0.045)
    m.beam(steel, [0, -0.25, 0], [0, 0.25, 0], 0.055, 0.045)
    m.surface = tile.enamel
    m.box(darkSteel, 0, -0.25, 0, 0.34, 0.08, 0.12)
  }, 1, sign * PI / 2)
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
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) m.box('#6b756a', x, 0.095, 0, 0.055, 0.008, 2.36)
  for (const z of [-1.5, 1.5]) {
    m.surface = tile.cladding
    m.box('#4d615f', 0, 1.5, z * 1.02, 4, 3, 0.14)
    m.surface = tile.armour
    m.box(darkSteel, 0, 0.48, z * 1.02 + (z > 0 ? -0.045 : 0.045), 4, 0.12, 0.05)
    m.box(steel, 0, 2.42, z * 1.02 + (z > 0 ? -0.045 : 0.045), 4, 0.09, 0.05)
  }
  m.surface = tile.cladding
  m.box('#263b3d', 0, 2.94, 0, 4, 0.12, 3.04)

  // Folded ribs and the two old cable trays make this a submarine passage,
  // while leaving the 2.4-metre walking lane clear from floor to head height.
  for (const x of [-1.5, 0, 1.5]) {
    m.surface = tile.armour
    for (const z of [-1.5, 1.5]) m.box(bone, x, 1.48, z, 0.08, 2.92, 0.08)
    m.box(bone, x, 2.84, 0, 0.1, 0.1, 2.92)
  }
  for (const z of [-1.31, 1.31]) {
    m.surface = tile.conduit
    m.beam(darkSteel, [-1.95, 2.52, z], [1.95, 2.52, z], 0.12, 0.08)
  }
  // A paired pipe run, with old collars that catch a lamp from the wet floor.
  for (const z of [-1.36, 1.36]) {
    m.surface = tile.enamel
    m.beam('#304a4a', [-1.9, 1.94, z], [1.9, 1.94, z], 0.075, 0.075)
    for (const x of [-1.5, 1.5]) m.box(ochre, x, 1.94, z + (z > 0 ? -0.075 : 0.075), 0.07, 0.17, 0.08)
  }

  if (kind === 2) {
    signBay(m, variant, 1.48)
    signBay(m, variant, -1.48)
  } else if (kind === 1) {
    valve(m, 0.92, 1.385, 1)
    m.surface = tile.enamel
    m.box(darkSteel, -0.78, 1.52, -1.385, 0.56, 0.72, 0.06)
    m.box(ochre, -0.78, 1.93, -1.421, 0.34, 0.08, 0.025)
    for (const y of [1.28, 1.43, 1.58]) m.box(steel, -0.78, y, -1.421, 0.4, 0.035, 0.025)
  } else if (kind === 3) {
    // A shallow service alcove and a leak give one bay a different rhythm.
    m.surface = tile.armour
    m.box('#182c30', -0.68, 1.22, 1.39, 0.72, 1.8, 0.08)
    m.box(steel, -0.68, 2.14, 1.32, 0.86, 0.09, 0.1)
    for (let i = 0; i < 3; i++) {
      const x = -0.9 + rand() * 0.44
      const y = 1.8 - rand() * 0.78
      m.beam(rust, [x, y, 1.32], [x + (rand() - 0.5) * 0.06, y - 0.2 - rand() * 0.25, 1.32], 0.025)
    }
    valve(m, 0.78, -1.385, -1)
  }
  return instance(m.finish(false))
})
