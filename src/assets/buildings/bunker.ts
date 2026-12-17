import { RingGeometry } from 'three'
import { part } from '../kit/forms.ts'
import { sign } from '../kit/facilities.ts'
import { cream, door, foot, fracture, iron, mint, ochre, pale, steel, structure } from '../kit/buildings.ts'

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
  const { intact, wreck } = fracture(b, 13.94, 3.88, -6.98, .56, cream)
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
  b.course(steel, [0, 4.10, -.12], [15.65, .44, 15.3], 1.58)
  b.course(mint, [0, 4.36, -.12], [15.45, .12, 15.1], 1.6)
  b.course('#71948a', [0, 4.52, -.5], [14.6, .22, 13.4], 1.6)
  for (const radius of [1.65, 2.7, 3.75]) {
    const arc = new RingGeometry(radius - .33, radius + .33, 36, 1, -.47, 4.32).rotateX(-Math.PI / 2)
    part(b.g, b.m, arc, pale, [-1.5, 4.645, -.25])
  }
  b.bar(steel, [-1.5, 4.63, -.25], [-1.5, 5.82, -.25], .32, .11)
  for (const y of [5.18, 5.6]) b.bar(pale, [-2.82, y, -.25], [-.18, y, -.25], .06)
  b.lit('#ff9760', [-1.5, 5.91, -.25], [.22, .18, .22])
  for (const z of [-2.9, 1.8]) {
    b.course(iron, [4.54, 4.78, z], [2.3, .32, 3.46], .24)
    for (let i = 0; i < 7; i++) b.box(foot, [4.54, 5.02, z + (i - 3) * .42], [1.97, .18, .19])
  }
  sign(b.g, 3.65, .55, [0, 4.08, 7.55], 'COMMAND', 'CALDERA  /  OPERATIONS')
}, (root) => {
  const intact = root.getObjectByName('intact')!, wreck = root.getObjectByName('wreck')!
  return (clip) => {
    intact.visible = clip !== 'breached'
    wreck.visible = !intact.visible
  }
}, { closed: 1, breached: 1 })
