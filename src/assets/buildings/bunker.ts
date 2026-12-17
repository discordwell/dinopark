import { RingGeometry } from 'three'
import { bunkerSlab } from './breach.ts'
import { part, random } from '../kit/forms.ts'
import { fadeInDaylight, halo, signalLens, spill } from '../kit/practicals.ts'
import { litSign } from '../kit/facilities.ts'
import {
  cream,
  door,
  foot,
  iron,
  fracture,
  mint,
  ochre,
  pale,
  steel,
  structure,
} from '../kit/buildings.ts'

// Low armoured shoulders around a recessed command entrance. Broken radio arcs mark the roof.
export const bunker = structure('building.bunker', (b) => {
  b.course(foot, [0, .17, 0], [16, .34, 16], 1.6)
  for (const side of [-1, 1]) {
    b.course(cream, [side * 6.25, 1.99, -.15], [2.85, 3.78, 14.6], .85)
    for (const z of [-4.6, 0, 4.6]) {
      b.box(steel, [side * 7.66, 2.17, z], [.12, .70, 2.75])
      for (const y of [1.98, 2.18, 2.38]) b.box(foot, [side * 7.74, y, z], [.12, .07, 2.48])
    }
  }
  b.box(cream, [0, 2.00, 6.63], [12.6, 3.78, .66])
  const { intact, wreck } = fracture(b, 14, 3.88, -6.58, .75, cream)
  // A service gallery several metres behind the opening catches the reserve lamps.
  wreck.box('#476567', [0, 2.05, -2.8], [10.0, 4.1, .34])
  for (const x of [-3.5, -.1, 3.3]) {
    wreck.box('#698683', [x, 2.0, -3.09], [.18, 3.76, .24])
    wreck.box('#90775a', [x + .68, 1.5, -3.14], [1.08, 2.5, .29])
    wreck.lit('#ffcf88', [x + .68, 2.28, -3.30], [.78, .57, .05])
    spill(wreck, [x + .68, 2.23, -3.32], '#ffad64', 2.3, 3.5, .67, 'wall')
  }
  spill(wreck, [0, 2.07, -3.36], '#ffb161', 6.8, 4.1, .60, 'wall')
  for (const x of [-3.35, 2.68]) {
    wreck.bar(steel, [x, .34, -5.2], [x, 3.65, -5.0], .095)
    wreck.lit('#ffce80', [x, 3.23, -5.48], [1.36, .18, .24])
    halo(wreck, [x, 3.23, -5.55], '#ffae58', 2.1, .55)
  }
  // One broken hanger leaves the command board swinging across the backlit gallery.
  const board = wreck.group('fallen command board', [.18, 2.27, -5.82])
  board.g.rotation.z = -.23
  board.box(iron, [0, 0, 0], [3.37, .87, .14])
  board.box(ochre, [0, -.40, 0], [3.34, .05, .16])
  litSign(board.g, 3.18, .76, [0, 0, -.082], 'COMMAND', 'BASIN  07   /   CONTROL', true)
  board.bake()
  wreck.bar(steel, [-1.10, 2.96, -5.82], [-1.10, 3.97, -4.09], .058)
  wreck.bar(iron, [1.42, 2.37, -5.82], [1.84, 2.83, -5.67], .048)
  wreck.bar(iron, [1.84, 2.83, -5.67], [2.13, 2.50, -5.74], .043)
  spill(wreck, [0, .357, -6.46], '#ffaf58', 7.45, 4.06, 1.2, 'floor', true)
  // Project across the riser onto the grass. Penumbra ends at -11.9, 3.9 m past the plinth.
  spill(wreck, [0, .046, -9.18], '#ff8437', 8.4, 5.44, 1.04, 'floor', true)
  spill(wreck, [0, .048, -8.36], '#ffac52', 7.4, 6.65, .29)
  const rng = random(342)
  for (let i = 0; i < 18; i++) {
    const r = .11 + .29 * rng() ** 2
    const chip = wreck.relief(i % 4 ? cream : foot, [
      [-r, 0], [-r * .69, r * .51], [r * .34, r * .88], [r, .03], [r * .73, 0],
    ], 0, r * 1.12)
    chip.position.set((rng() - .5) * 7.5, .01, -8.4 - rng() ** 1.6 * 2.19)
    chip.rotation.y = rng() * 6.28
  }
  for (const z of [-6.2, -2.35, 2.35, 6.2]) {
    for (const s of [-1, 1]) {
      const x = s * 7.2
      b.relief(foot, [[x - .48, .32], [x + .48, .32], [x + .18, 3.22], [x - .18, 3.22]], z + .24, .48)
    }
    intact.box(steel, [z, 1.25, -7.55], [.45, 2.15, .24])
  }
  intact.box(steel, [0, 2.46, -7.58], [7.4, .65, .32])
  for (let i = -5; i <= 5; i++) intact.box(foot, [i * .61, 2.47, -7.78], [.32, .53, .12])
  door(b, 0, 7, 2.5, 2.96)
  for (const s of [-1, 1]) {
    b.box(foot, [s * 1.46, 1.6, 7.1], [.36, 3.10, .48])
    for (const y of [.68, 2.16]) b.box(iron, [s * 1.11, y, 7.25], [.45, .23, .24])
  }
  const grille = wreck.box(steel, [.63, .60, -7.51], [2.25, .53, .27])
  grille.rotation.z = .24
  for (let i = 0; i < 4; i++) wreck.box(foot, [-.14 + i * .46, .42 + i * .115, -7.67], [.22, .46, .14]).rotation.z = .24
  for (const s of [-1, 1]) {
    b.box(steel, [s * 4, 1.72, 7.08], [.56, 3.12, .6])
    b.box(ochre, [s * 4, 2.52, 7.41], [.58, .27, .1])
    b.lit('#ffcf82', [s * 4, 2.92, 7.42], [.38, .22, .11])
  }
  for (let i = 0; i < 6; i++) {
    const chip = wreck.box(i % 2 ? foot : cream, [(i - 2.6) * .8, .26 + (i % 2) * .12, -7.13 - (i % 3) * .23], [
      .82,
      .42,
      .68,
    ])
    chip.rotation.set(.14, i * .6, i % 2 ? .27 : -.21)
  }
  // Matching roof courses lose a deep bite above the gallery. The fallen cap still carries its mint lip.
  for (const bay of [intact, wreck]) {
    const damaged = bay === wreck
    bunkerSlab(bay, 15.65, -7.77, 7.53, 3.88, .45, steel, damaged)
    bunkerSlab(bay, 15.45, -7.67, 7.43, 4.33, .12, mint, damaged)
    bunkerSlab(bay, 14.6, -7.2, 6.2, 4.45, .18, '#71948a', damaged)
  }
  for (let i = 0; i < 9; i++) {
    const x = (i % 5 - 2) * 1.34 + .33 * Math.sin(i)
    const z = -6.4 - .98 * Math.abs(Math.sin(i * 3.9))
    const shard = wreck.box(i % 3 ? cream : '#789f94', [x, .55 + (i % 3) * .21, z], [
      1.03 + (i % 2) * .52,
      .36,
      .85,
    ])
    shard.rotation.set(i * .13, i * .62, .27 * Math.cos(i))
  }
  for (const s of [-1, 1]) {
    // Cast the lower metre on a rake within the original 16 m footprint.
    b.relief('#b2ab90', [[s * 7.51, .33], [s * 7.99, .33], [s * 7.68, 1.43], [s * 7.51, 1.43]], 6.21, 12.42)
    spill(b, [s * 4, 2.5, 7.48], '#ffc276', 2.5, 3.3, .52, 'wall')
    spill(b, [s * 4, .352, 7.51], '#ffc276', 3, 2.4, .5)
  }
  for (const radius of [1.65, 2.7, 3.75]) {
    const arc = new RingGeometry(radius - .33, radius + .33, 36, 1, -.47, 4.32).rotateX(-Math.PI / 2)
    part(b.g, b.m, arc, pale, [-1.5, 4.645, -.25])
  }
  b.bar(steel, [-1.5, 4.63, -.25], [-1.5, 5.82, -.25], .32, .11)
  for (const y of [5.18, 5.6]) b.bar(pale, [-2.82, y, -.25], [-.18, y, -.25], .06)
  signalLens(b, [-1.5, 5.83, -.25], '#ff6833', .23, .34)
  halo(b, [-1.5, 5.84, -.25], '#ff622d', 2.8)
  spill(b, [-1.5, 4.67, -.25], '#ff8341', 3.6, 3.6)
  for (const z of [-2.9, 1.8]) {
    b.course(iron, [4.54, 4.78, z], [2.3, .32, 3.46], .24)
    for (let i = 0; i < 7; i++) b.box(foot, [4.54, 5.02, z + (i - 3) * .42], [1.97, .18, .19])
  }
  litSign(b.g, 3.65, .55, [0, 4.08, 7.55], 'COMMAND', 'CALDERA  /  OPERATIONS')
  fadeInDaylight(b)
}, (root) => {
  const intact = root.getObjectByName('intact')!, wreck = root.getObjectByName('wreck')!
  return (clip) => {
    intact.visible = clip !== 'breached'
    wreck.visible = !intact.visible
  }
}, { closed: 1, breached: 1 })
