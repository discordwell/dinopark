import { RingGeometry } from 'three'
import { part } from '../kit/forms.ts'
import { sign } from '../kit/facilities.ts'
import { cream, easing, foot, iron, mint, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'

export const strongpoint = structure('building.strongpoint', (b) => {
  b.course(foot, [0, .21, 0], [20, .42, 20], 2.8)
  b.course(steel, [0, .56, -2], [19.3, .42, 15.4], 2.4)
  b.course('#bcc0ae', [0, 2.70, -4.25], [18.9, 4.7, 10.7], 2.4)
  for (const s of [-1, 1]) b.course('#bcc0ae', [s * 5.98, 2.70, 2.45], [6.94, 4.7, 6.40], .55)
  for (let i = 0; i < 12; i++) {
    const h = .20 * (i + 1)
    b.box(foot, [0, .42 + h / 2, 5.55 - i * .38], [3.40, h, .39])
    b.box(ochre, [0, .43 + h, 5.73 - i * .38], [3.4, .034, .06])
  }
  // A deep vestibule in front of the vault. Both leaves travel into solid side pockets.

  for (const s of [-1, 1]) {
    b.course(cream, [s * 5.85, 2.74, 6.40], [5.3, 4.84, 4.40], .71)
    b.box(steel, [s * 3.26, 2.42, 7.14], [.50, 4.04, 2.68])
    b.lit('#a1ffe0', [s * 3.10, 2.42, 8.54], [.19, 3.68, .13])
    const leaf = b.group(s < 0 ? 'left' : 'right', [s * 1.53, .42, 7.96])
    leaf.box(steel, [0, 1.90, 0], [3.06, 3.8, .41])
    leaf.box(sea, [0, 1.95, .23], [2.76, 3.18, .12])
    leaf.box(ochre, [0, 2.65, .32], [2.77, .32, .08])
    for (const y of [.67, 1.37, 3.33]) leaf.box(iron, [0, y, .31], [2.76, .11, .14])
    for (const z of [-5.2, -1.2, 2.8]) {
      b.relief(foot, [[s * 8.6, .42], [s * 9.75, .42], [s * 9.45, 4.30], [s * 8.6, 5.24]], z + .33, .66)
      b.lit('#98ffe6', [s * 9.47, 3.72, z], [.13, .77, .36])
    }
    b.box(steel, [s * 5.72, 2.64, 8.64], [2.85, 1.06, .20])
    for (let j = 0; j < 4; j++) b.box(foot, [s * 5.72, 2.3 + j * .21, 8.79], [2.65, .08, .12])
  }
  b.course(steel, [0, 5.0, -.28], [19.68, .61, 18.93], 2.8)
  b.course(mint, [0, 5.36, -.28], [19.59, .14, 18.85], 2.78)
  b.course('#546e71', [0, 5.53, -.28], [19.32, .26, 18.58], 2.73)
  part(b.g, b.m, new RingGeometry(5.8, 6.24, 56).rotateX(-Math.PI / 2), ochre, [0, 5.673, -.28])
  for (const x of [-1.39, 1.39]) b.box(pale, [x, 5.686, -.28], [.85, .04, 5.33])
  b.box(pale, [0, 5.686, -.28], [2.12, .04, 1.03])
  for (const x of [-7.42, 7.42]) {
    for (const z of [-7.61, 7.0]) {
      b.course(iron, [x, 5.85, z], [1.28, .46, 1.29], .20)
      b.bar(steel, [x, 6.06, z], [x, 7.29, z], .35, .22)
      b.lit('#a6ffea', [x, 7.34, z], [.79, .67, .79])
      b.box(cream, [x, 7.72, z], [1.04, .18, 1.04])
      b.lit('#fff4bb', [x, 7.88, z], [.60, .24, .60])
    }
  }
  for (const s of [-1, 1]) {
    b.lit('#a4ffdf', [s * 9.85, 5.05, -.28], [.08, .21, 12.8])
    b.lit('#a4ffdf', [0, 5.05, -.28 + s * 9.48], [13.62, .21, .08])
    b.box(steel, [s * 4.8, 2.41, -9.58], [.47, 3.71, .26])
  }
  b.box(iron, [0, 4.55, 8.72], [6.33, .92, .41])
  sign(b.g, 4.93, .76, [0, 4.57, 8.94], 'STRONGPOINT', 'E V A C U A T I O N     /     ROOF ACCESS')
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.lit('#ffe4a2', [s * (4.8 + i * .91), 5.01, 9.13], [.60, .15, .10])
    b.box(ochre, [s * 2.95, .43, 8.9], [.24, .06, 1.58])
  }
}, (root) => {
  const left = root.getObjectByName('left')!, right = root.getObjectByName('right')!
  return (clip, t) => {
    const travel = clip === 'open' ? 3.03 * easing(t, 1.45) : 0
    left.position.x = -1.53 - travel
    right.position.x = 1.53 + travel
  }
}, { closed: 1, open: 3.2 })
