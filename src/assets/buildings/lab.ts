import { BoxGeometry, SphereGeometry } from 'three'
import { fadeInDaylight, glowingPane, halo, spill } from '../kit/practicals.ts'
import { litSign } from '../kit/facilities.ts'
import { cream, door, foot, iron, mint, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'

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
  // Stagger the drums across the block so the near dome cannot eclipse both others.
  for (const [cx, z] of [[5.21, -6.7], [10.45, -.92], [6.29, 4.83]] as const) {
    b.course(sea, [cx, 5.63, z], [5.59, 1.11, 4.32], 1.15)
    b.course(steel, [cx, 6.2, z], [5.83, .20, 4.45], 1.18)
    const dome = new SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, Math.PI / 2)
    dome.scale(2.50, 2.35, 1.94)
    glowingPane(b, dome, [cx, 6.3, z], '#c3edbf', '#55978a')
    spill(b, [cx, 5.098, z], '#9de9ad', 8, 5.2, .36)
    for (const x of [-.87, .87]) {
      const factor = Math.sqrt(1 - (x / 2.5) ** 2)
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 8, e = (k + 1) * Math.PI / 8
        b.bar(
          steel,
          [cx + x, 6.3 + 2.38 * factor * Math.sin(a), z + 1.96 * factor * Math.cos(a)],
          [cx + x, 6.3 + 2.38 * factor * Math.sin(e), z + 1.96 * factor * Math.cos(e)],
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
    const stackX = x < -10 ? -2.4 : -.23
    const elbowZ = x < -10 ? -7.85 : -7.20
    b.bar(cream, [x, 4.67, -6.7], [x + .52, 4.84, elbowZ], .30, .27)
    b.bar(cream, [x + .52, 4.84, elbowZ], [stackX, 4.84, elbowZ], .27, .27)
    b.bar(steel, [stackX, 4.84, elbowZ], [stackX, 5.32, -7.85], .30, .30)
    for (const z of [-5.9, 0, 4.7]) b.box(steel, [x, 4.38, z], [.84, .46, .29])
  }
  for (const x of [-2.4, -.23]) {
    b.course(steel, [x, 4.55, -7.85], [1.56, .85, 1.72], .23)
    b.bar(foot, [x, 4.90, -7.85], [x, 8.73, -7.85], .32, .34)
    b.bar(steel, [x, 8.69, -7.85], [x, 9.0, -7.85], .52, .50)
  }
  for (const x of [-11.8, -8.55, -5.3, -2.05]) {
    b.box(steel, [x, 2.3, 9.55], [2.96, 1.42, .18])
    glowingPane(b, new BoxGeometry(2.66, 1.12, .10), [x, 2.30, 9.68], '#588778', '#c4eab0')
    b.box(sea, [x, 2.0, 9.75], [2.62, .055, .06])
    spill(b, [x, 1.62, 9.67], '#c8ecac', 3.4, 2.9, .38, 'wall')
    spill(b, [x, .373, 10.2], '#c8ecac', 3.4, 3.7, .41)
    b.box(pale, [x - .51, 2.3, 9.75], [.08, 1.13, .08])
    b.box(cream, [x, 3.24, 9.82], [3.10, .21, .73])
  }
  // Continue the illuminated gallery across the end wall beside the entry canopy.
  for (const x of [9.35, 11.85]) {
    b.box(steel, [x, 2.49, 7.90], [2.26, 1.58, .15])
    glowingPane(b, new BoxGeometry(2.06, 1.32, .07), [x, 2.49, 8.01], '#56897f', '#c4eab0')
    b.box(sea, [x, 2.31, 8.06], [2.10, .063, .05])
    b.box(cream, [x, 3.47, 8.21], [2.48, .19, .78])
    spill(b, [x, 1.68, 7.98], '#c8ecac', 2.75, 3.2, .44, 'wall')
    spill(b, [x, .373, 8.67], '#c8ecac', 3.54, 4.32, .48)
  }
  for (const z of [-7.9, -4.1, -.3, 3.5, 6.8]) {
    b.box(steel, [14.13, 2.7, z], [.17, 1.48, 2.77])
    glowingPane(b, new BoxGeometry(.10, 1.19, 2.53), [14.25, 2.7, z], '#56897f', '#b7dbba')
    b.box(sea, [14.32, 2.64, z + .43], [.06, 1.16, .055])
    b.lit('#b2ddc8', [14.312, 3.13, z], [.052, .13, 2.45])
    b.box(cream, [14.32, 3.57, z], [.73, .15, 2.88])
    b.box(iron, [-14.52, 1.74, z], [.12, .94, 1.78])
    for (const y of [1.46, 1.71, 1.96]) b.box(foot, [-14.62, y, z], [.13, .10, 1.63])
  }
  b.course(cream, [4.65, 1.97, 8.3], [6.28, 3.3, 4.14], .52)
  b.course(steel, [4.65, 3.71, 8.65], [7.16, .34, 5.32], .66)
  door(b, 4.65, 10.39, 1.84, 3.06)
  litSign(b.g, 4.82, .76, [4.65, 3.45, 11.34], 'HATCHERY', 'RESEARCH   /   KEEPER ACCESS')
  for (const x of [1.54, 7.76]) {
    b.box(sea, [x, 1.98, 10.96], [.26, 3.34, .27])
    halo(b, [x, 2.82, 11.22], '#ffe3a2', 1.9, .48)
    spill(b, [x, .373, 11.42], '#ffce86', 3.3, 3.8, .56)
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
  fadeInDaylight(b)
})
