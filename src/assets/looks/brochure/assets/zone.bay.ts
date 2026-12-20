import { Group } from 'three'
import { Cut, define, ink, instance, paper, restOnFloor, sides, tile } from '../kit.ts'
import patient from './animal.triceratops.ts'

export default define(
  'zone.bay',
  (press) => {
    const m = new Cut(press),
      enamel = '#cde5d9',
      steel = '#8b9e9d',
      teal = '#266459'
    m.box('#90a9a5', 0, 0.027, 0, 12, 0.054, 6)
    m.box(steel, 0, 4.93, 0, 12, 0.14, 6)
    m.box(enamel, 0, 2.5, -2.93, 12, 5, 0.14)
    m.box(teal, 0, 1.87, -2.83, 12, 0.67, 0.08)
    m.box('#35534e', 0, 0.231, -0.18, 8.33, 0.36, 3.98)
    m.box('#aac196', 0, 0.43, -0.18, 8.26, 0.07, 3.86)
    m.box(steel, 0, 0.27, 2.826, 12, 0.54, 0.34)
    m.box(teal, 0, 4.43, 2.83, 12, 1.14, 0.34)
    for (const y of [0.54, 3.81]) m.box(ink, 0, y, 2.88, 11.84, 0.09, 0.225)
    for (const s of sides) {
      m.box(enamel, s * 5.91, 2.5, 0, 0.18, 5, 6)
      m.box(ink, s * 5.81, 2.15, 2.87, 0.36, 4.3, 0.25)
      m.box(steel, s * 3.43, 2.2, 2.934, 0.115, 3.64, 0.125)
      m.box(steel, s * 2.84, 4.53, 0, 4.72, 0.66, 0.84)
      m.surface = tile.lit
      m.box(paper, s * 2.84, 4.19, 0, 4.45, 0.076, 0.7)
      m.surface = tile.enamel
      // Twin wheeled drip poles, saline, meniscus, hose down to the bed.
      const x = s * 2.82
      m.box(ink, x, 1.59, 1.97, 0.084, 3.11, 0.084)
      m.box(steel, x, 3.09, 1.97, 0.81, 0.06, 0.06)
      m.box(ink, x, 0.143, 1.97, 0.77, 0.15, 0.23)
      m.surface = tile.interlock
      m.box(paper, x - s * 0.25, 2.78, 1.97, 0.312, 0.57, 0.133)
      m.box('#55b2bf', x - s * 0.25, 2.67, 1.97, 0.32, 0.26, 0.14)
      m.surface = tile.enamel
      m.beam(paper, [x - s * 0.25, 2.52, 1.97], [x - s * 0.31, 1.09, 1.84], 0.029)
      m.beam(paper, [x - s * 0.31, 1.09, 1.84], [x - s * 0.81, 1.24, 0.54], 0.029)
    }
    // Glazing keeps a clear centre for the profile.
    m.surface = tile.armour
    for (const x of [-5.35, -4.8, 1.6, 1.89, 4.3]) {
      const w = x === -5.35 ? 0.41 : 0.116
      m.quad('#bcdbd3', [x, 2.91, 2.93], [x + w, 2.91, 2.93], [x + w + 0.59, 3.76, 2.93], [x + 0.59, 3.76, 2.93])
    }
    m.surface = tile.enamel
    m.box(paper, 4.52, 1.17, 1.72, 2.27, 0.13, 1.06)
    for (const x of [3.6, 5.42]) m.box(steel, x, 0.61, 1.72, 0.18, 1.12, 0.87)
    m.box(ink, 4.72, 1.61, 1.75, 0.92, 0.76, 0.44)
    m.surface = tile.interlock
    m.panel('#20655f', 4.72, 1.61, 1.98, 0.74, 0.53)
    for (const y of [1.5, 1.63, 1.76]) m.panel('#c6edd5', 4.71, y, 1.99, 0.51, 0.035)
    m.surface = tile.enamel
    for (const x of [3.76, 4.06]) m.post(enamel, x, 1.41, 1.95, 0.105, 0.35, 0.08)
    const root = m.finish(false)
    const body = patient.make(0, press.night ? 'breach' : 'builder')
    body.root.position.set(0.12, 0.47, -0.88)
    body.root.rotation.y = -1.24
    body.root.scale.setScalar(0.83)
    root.add(body.root)
    const neck = body.root.getObjectByName('neck')!
    const bed = neck.parent!.parent! as Group
    const bay = instance(root, { idle: 2.5 }, (_, t) => {
      body.setPose('stunHold', t)
      // Rest on a hip with the legs tucked under the body. Let the
      // chin droop and re-seat the heaving rib cage on the mattress.
      bed.rotation.z = -0.66
      neck.rotation.y += 0.58
      restOnFloor(bed)
    })
    bay.setPose('idle', 0)
    return bay
  },
  () => [
    [-2.65, 3.41, 1, 5],
    [2.65, 3.41, 1, 5],
  ],
)
