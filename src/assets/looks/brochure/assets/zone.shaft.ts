import { Cut, define, instance, tile } from '../kit.ts'
import { portrait } from '../wildlife.ts'
import { lettering } from '../lettering.ts'

const concrete = '#4e625f'
const dark = '#172b30'
const ladderIron = '#b18b4b'

export default define('zone.shaft', (press, variant) => {
  const m = new Cut(press)
  const raw = Math.abs(variant)
  const pen = Math.floor(raw / 100) || raw % 100 || 7
  const animal = Math.floor(raw / 10) % 10

  m.surface = tile.tunnelFloor
  m.box('#3c5154', 0, 0.045, 0.5, 3.05, 0.09, 3.95)
  m.surface = tile.pond
  m.box('#2f6561', 0, 0.094, 0.5, 2.55, 0.008, 1.32)
  m.surface = tile.cladding
  for (const x of [-1.51, 1.51]) m.box(concrete, x, 1.5, 0.5, 0.18, 3, 4)
  m.box(concrete, 0, 1.5, -1.46, 3.2, 3, 0.18)
  m.surface = tile.armour
  m.box(dark, 0, 2.94, 0.5, 3.2, 0.12, 3.95)
  for (const x of [-1.36, 1.36]) {
    m.box('#2b4445', x, 0.62, 0.5, 0.06, 0.26, 3.7)
    m.box('#7c7c68', x, 2.34, 0.5, 0.06, 0.08, 3.7)
  }
  // A shallow tide mark and three old service collars break up the blind end.
  m.surface = tile.enamel
  m.box('#7d7760', 0, 0.62, -1.355, 2.85, 0.06, 0.025)
  m.box('#263c40', 0, 1.62, -1.355, 0.96, 1.18, 0.025)
  for (const y of [1.32, 1.58, 1.84]) m.box('#778071', 0, y, -1.374, 0.7, 0.035, 0.025)
  m.box('#17282d', 0, 1.98, -1.33, 1.92, 1.28, 0.06)
  m.surface = tile.interlock
  lettering(m, String(pen % 100).padStart(2, '0'), 0.2, 2.06, -1.292, 1.22, 0.8, '#fff0bd', 0.1)
  m.surface = tile.interlock
  m.quad('#ffffff', [-0.76, 1.74, -1.29], [-0.32, 1.74, -1.29], [-0.32, 2.18, -1.29], [-0.76, 2.18, -1.29], portrait(200 + animal, true))

  // The well is a lined, open cylinder. It begins above the tunnel roof and
  // continues to the hatch ring, with no lid at Y 6.
  m.surface = tile.armour
  m.lathe(
    (i) => i % 4 === 0 ? '#839083' : concrete,
    [
      [2.96, 1.08, 1.08],
      [3.08, 1.08, 1.08],
      [5.86, 1.08, 1.08],
      [5.98, 1.15, 1.15],
    ],
    16,
    false,
  )
  m.surface = tile.enamel
  m.lathe(dark, [[3.03, 0.96, 0.96], [5.9, 0.96, 0.96]], 16, false)
  for (const y of [3.14, 4.18, 5.22]) {
    m.surface = tile.armour
    m.lathe('#6f7b6c', [[y, 1.09, 1.09], [y + 0.04, 1.09, 1.09]], 16, false)
  }
  m.surface = tile.interlock
  m.lathe('#b7c8aa', [[5.86, 1.08, 1.08], [5.98, 1.15, 1.15]], 16, false)

  // The ladder is on the near, -Z wall of the well. Rungs are deliberately
  // close enough to read as something a tired keeper can climb in the dark.
  m.surface = tile.armour
  m.beam(ladderIron, [-0.48, 0.1, -0.84], [-0.48, 5.9, -0.84], 0.075, 0.075)
  m.beam(ladderIron, [0.48, 0.1, -0.84], [0.48, 5.9, -0.84], 0.075, 0.075)
  for (let y = 0.2; y <= 5.9; y += 0.3)
    m.beam('#8a8061', [-0.48, y, -0.84], [0.48, y, -0.84], 0.055, 0.055)
  m.beam(ladderIron, [-0.48, 5.9, -0.84], [0.48, 5.9, -0.84], 0.09, 0.09)

  // A short pipe drops beside the ladder and disappears into the wet floor.
  m.surface = tile.conduit
  m.beam('#304a4b', [1.28, 2.84, -1.25], [1.28, 0.16, -1.25], 0.065, 0.065)
  for (const y of [0.42, 1.26, 2.1]) m.box('#af873f', 1.28, y, -1.25, 0.12, 0.07, 0.12)

  // A caged sodium lamp in the well makes the ladder climb into a visible
  // warm mouth instead of disappearing into the black shaft.
  m.surface = tile.lit
  m.box('#ffd071', 0, 5.45, 0, 0.36, 0.18, 0.25)
  m.surface = tile.armour
  for (const x of [-0.2, 0.2])
    for (const z of [-0.1, 0.1]) m.beam('#667066', [x, 5.31, z], [x, 5.59, z], 0.04, 0.04)

  return instance(m.finish(false))
}, () => [[0, 5.35, 0, 3, undefined, 'tunnel']])
