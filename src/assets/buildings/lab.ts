import { SphereGeometry } from 'three'
import { part } from '../kit/forms.ts'
import { sign } from '../kit/facilities.ts'
import { cream, door, foot, glass, iron, mint, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'

// A high incubator gallery and two unequal service wings. Three raised eggs identify the hatchery in plan.
export const lab = structure('building.lab', (b) => {
  b.course(foot, [0, .18, 0], [30, .36, 24], 1.6)
  b.course('#acc0b6', [-4.8, 2.04, -.8], [19.4, 3.55, 20.6], 1.12)
  b.course(steel, [-4.8, 3.87, -.8], [19.9, .36, 21.05], 1.3)
  b.course(mint, [-4.8, 4.10, -.8], [19.72, .10, 20.87], 1.2)
  // The plant room occupies one side; the hatchery rises clear of its flat roof.
  b.course(cream, [7.85, 2.45, -1.60], [12.5, 4.54, 18.95], 1.08)
  b.course(steel, [7.85, 4.77, -1.60], [13.02, .37, 19.4], 1.17)
  b.course('#8db1a5', [7.85, 5.01, -1.60], [12.73, .14, 19.13], 1.08)
  for (const z of [-6.7, -1.45, 3.79]) {
    b.course(steel, [8.03, 5.19, z], [6.03, .25, 4.36], 1.25)
    const dome = new SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, Math.PI / 2)
    dome.scale(2.50, 2.35, 1.94)
    part(b.g, b.m, dome, '#a4d9c6', [8.03, 5.3, z])
    for (const x of [-.87, .87]) {
      const factor = Math.sqrt(1 - (x / 2.5) ** 2)
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 8, e = (k + 1) * Math.PI / 8
        b.bar(
          steel,
          [8.03 + x, 5.3 + 2.38 * factor * Math.sin(a), z + 1.96 * factor * Math.cos(a)],
          [8.03 + x, 5.3 + 2.38 * factor * Math.sin(e), z + 1.96 * factor * Math.cos(e)],
          .052,
          .052,
          5,
        )
      }
    }
  }
  // A raised duct manifold and vent cowls serve the lower wing.
  for (const x of [-11.7, -9.5]) {
    b.bar(cream, [x, 4.67, -6.7], [x, 4.67, 5.3], .30, .30, 10)
    for (const z of [-5.9, 0, 4.7]) b.box(steel, [x, 4.38, z], [.84, .46, .29])
  }
  for (const x of [-2.4, -.23]) {
    b.course(steel, [x, 4.55, -7.85], [1.56, .85, 1.72], .23)
    b.bar(foot, [x, 4.90, -7.85], [x, 8.73, -7.85], .32, .34)
    b.bar(steel, [x, 8.69, -7.85], [x, 9.0, -7.85], .52, .50)
  }
  for (const x of [-11.8, -8.55, -5.3, -2.05]) {
    b.box(steel, [x, 2.3, 9.55], [2.96, 1.42, .18])
    b.box(glass, [x, 2.30, 9.68], [2.66, 1.12, .10])
    b.box(pale, [x - .51, 2.3, 9.75], [.08, 1.13, .08])
    b.box(cream, [x, 3.24, 9.82], [3.10, .21, .73])
  }
  for (const z of [-7.9, -4.1, -.3, 3.5, 6.8]) {
    b.box(steel, [14.13, 2.7, z], [.17, 1.48, 2.77])
    b.box(glass, [14.25, 2.7, z], [.10, 1.19, 2.53])
    b.lit('#b2ddc8', [14.312, 3.13, z], [.052, .13, 2.45])
    b.box(cream, [14.32, 3.57, z], [.73, .15, 2.88])
    b.box(iron, [-14.52, 1.74, z], [.12, .94, 1.78])
    for (const y of [1.46, 1.71, 1.96]) b.box(foot, [-14.62, y, z], [.13, .10, 1.63])
  }
  b.course(cream, [4.65, 1.97, 8.3], [6.28, 3.3, 4.14], .52)
  b.course(steel, [4.65, 3.71, 8.65], [7.16, .34, 5.32], .66)
  door(b, 4.65, 10.39, 1.84, 3.06)
  sign(b.g, 4.82, .76, [4.65, 3.45, 11.34], 'HATCHERY', 'RESEARCH   /   KEEPER ACCESS')
  for (const x of [1.54, 7.76]) {
    b.box(sea, [x, 1.98, 10.96], [.26, 3.34, .27])
    b.lit('#ffe6a9', [x, 2.82, 11.13], [.21, .39, .1])
  }
  // Flood-curbed tunnel headhouse at the service end. The passage recedes beneath the lab.
  for (const x of [-7.05, -4.35]) b.box(foot, [x, 1.46, -10.42], [.31, 2.38, 2.79])
  b.course(steel, [-5.7, 2.65, -10.38], [3.12, .31, 3.06], .21)
  b.box(iron, [-5.7, 1.4, -11.11], [2.40, 2.0, .11])
  b.box(mint, [-5.7, 2.53, -11.91], [2.75, .19, .08])
  b.lit('#ffcb86', [-5.7, 2.32, -11.20], [1.12, .12, .04])
  for (const x of [-6.72, -4.68]) b.bar(ochre, [x, 1.03, -11.83], [x, .52, -11.09], .055)
  // Service descent at the rear.
  for (let i = 0; i < 7; i++) b.box(i % 2 ? foot : steel, [-5.7, .6 - i * .042, -11.86 + i * .11], [2.25, .08, .11])
})
