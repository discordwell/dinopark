import { block, fixture, joint, rod } from '../kit/forms.ts'
import { sign } from '../kit/facilities.ts'
import { cream, foot, mint, ochre, steel } from '../kit/palette.ts'

export const deck = fixture('platform.viewing', [15.9, 7.94, 4.85], (g, m) => {
  const rise = 2.94
  for (const x of [-3.53, 3.53]) {
    for (const z of [-1.85, 1.85]) {
      block(g, m, foot, [x, .89 + rise / 2, z], [.49, 1.78 + rise, .49], .08)
      block(g, m, steel, [x, 2.76 + rise, z], [.16, 3.48, .19], .032)
    }
  }
  block(g, m, steel, [0, 1.52 + rise, 0], [8.25, .37, 4.56], .08)
  for (let i = 0; i < 23; i++) {
    block(g, m, i % 3 ? '#c79f6b' : '#bd9059', [-3.86 + i * .35, 1.76 + rise, 0], [.335, .14, 4.39])
  }
  for (const z of [-2.1, 2.1]) {
    for (const y of [2.18, 2.72]) block(g, m, y > 2.5 ? cream : mint, [0, y + rise, z], [8.06, .093, .094])
    for (let x = -3.9; x < 4; x += 1.3) block(g, m, steel, [x, 2.24 + rise, z], [.083, .99, .083])
  }
  for (const x of [-4, 4]) block(g, m, cream, [x, 2.72 + rise, 0], [.105, .103, 4.24])
  // Upswept outer eaves leave a clear slot for viewing through the fence.
  for (let i = 0; i < 16; i++) {
    const x = -4.04 + i * .538
    const roof = block(g, m, i % 4 === 0 ? '#b5d9b2' : i % 4 === 1 ? '#62bca6' : '#2c9e94', [x, 4.63 + rise, .14], [
      .55,
      .17,
      4.83,
    ], .035)
    roof.rotation.x = -.10
  }
  block(g, m, ochre, [0, 4.94 + rise, 2.54], [8.65, .12, .12])
  const lectern = joint(g, 1.34, 2.69 + rise, -2.06)
  lectern.rotation.x = -.50
  lectern.rotation.y = -.12
  block(lectern, m, steel, [0, 0, -.028], [1.03, .37, .075], .035)
  sign(lectern, .99, .33, [0, 0, .015], 'GILTJAW', '07   /   OBSERVE FROM THE RAIL')
  for (const side of [-1, 1]) {
    const z = .10 + side * .73
    rod(g, m, cream, [4.15, 5.74, z], [10.8, 1.14, z], .054, .054, 6)
    for (let i = 0; i < 20; i += 5) {
      const y = (20 - i) * .236, x = 4.25 + i * .34
      rod(g, m, steel, [x, y, z], [x, y + 1.0, z], .045, .045, 6)
    }
  }
  for (let i = 0; i < 20; i++) {
    const height = (20 - i) * .236
    block(g, m, cream, [4.25 + i * .34, height / 2, .1], [.37, height, 1.55])
  }
})
