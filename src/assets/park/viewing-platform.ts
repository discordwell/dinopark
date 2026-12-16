import { fixture, joint, block } from '../kit/forms.ts'
import { sign } from '../kit/facilities.ts'
import { steel, iron, mint, cream, foot, ochre } from '../kit/palette.ts'

export const deck = fixture('platform.viewing', [10.6, 5.0, 4.85], (g, m) => {
  for (const x of [-3.53, 3.53]) {
    for (const z of [-1.85, 1.85]) {
      block(g, m, foot, [x, .89, z], [.49, 1.78, .49], .08)
      block(g, m, steel, [x, 2.76, z], [.16, 3.48, .19], .032)
    }
  }
  block(g, m, steel, [0, 1.52, 0], [8.25, .37, 4.56], .08)
  for (let i = 0; i < 23; i++) block(g, m, i % 3 ? '#c79f6b' : '#bd9059', [-3.86 + i * .35, 1.76, 0], [.335, .14, 4.39])
  for (const z of [-2.1, 2.1]) {
    for (const y of [2.18, 2.72]) block(g, m, y > 2.5 ? cream : mint, [0, y, z], [8.06, .093, .094])
    for (let x = -3.9; x < 4; x += 1.3) block(g, m, steel, [x, 2.24, z], [.083, .99, .083])
  }
  for (const x of [-4, 4]) block(g, m, cream, [x, 2.72, 0], [.105, .103, 4.24])
  // Upswept outer eaves leave a clear slot for viewing through the fence.
  for (let i = 0; i < 16; i++) {
    const x = -4.04 + i * .538
    const roof = block(g, m, i % 4 === 0 ? '#b5d9b2' : i % 4 === 1 ? '#62bca6' : '#2c9e94', [x, 4.63, .14], [
      .55,
      .17,
      4.83,
    ], .035)
    roof.rotation.x = -.10
  }
  block(g, m, ochre, [0, 4.94, 2.54], [8.65, .12, .12])
  const lectern = joint(g, 1.34, 2.69, -2.06)
  lectern.rotation.x = -.50
  lectern.rotation.y = -.12
  block(lectern, m, steel, [0, 0, -.028], [1.03, .37, .075], .035)
  sign(lectern, .99, .33, [0, 0, .015], 'GILTJAW', '07   /   OBSERVE FROM THE RAIL')
  for (let i = 0; i < 6; i++) block(g, m, cream, [4.25 + i * .35, .14 * (6 - i), .1], [.42, .28 * (6 - i), 1.55])
})
