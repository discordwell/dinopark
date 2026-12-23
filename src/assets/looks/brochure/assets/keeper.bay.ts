import { Cut, PI, define, instance, tile } from '../kit.ts'
import { K, stencil } from '../keeper.ts'
import patient from './animal.triceratops.ts'

// The treatment bay behind its glass, eight metres along the room's wall and five deep: the one white place down here. A
// young triceratops hangs in a canvas sling from a hoist, put to sleep before anything went wrong upstairs and asleep
// still, its feet just off the tiles, breathing. Origin on the glass line at the floor, the room at +Z.
const white = '#dde6da'
const tileLine = '#9fb1a6'
const canvas = '#b9a476'
export default define('keeper.bay', (press) => {
  const m = new Cut(press)
  const D = 5.2
  // The box: tiled to shoulder height, a floor that falls to its own drain.
  m.quad('#a9b5a8', [-4, 0.01, -D], [4, 0.01, -D], [4, 0.01, 0], [-4, 0.01, 0])
  for (let x = -3; x <= 3; x++) m.box(tileLine, x, 0.013, -D / 2, 0.03, 0.004, D)
  for (let z = -4.6; z < -0.2; z += 1) m.box(tileLine, 0, 0.013, z, 8, 0.004, 0.03)
  m.box(K.soot, 0.2, 0.018, -2.6, 1.0, 0.01, 1.0)
  m.quad('#7e2f22', [-0.1, 0.02, -2.3], [0.7, 0.02, -2.5], [0.5, 0.02, -1.6], [0.1, 0.02, -1.5])
  m.quad(white, [-4, 0, -D], [4, 0, -D], [4, 5, -D], [-4, 5, -D])
  for (const s of [-1, 1]) m.quad(white, [s * 4, 0, -D], [s * 4, 0, 0], [s * 4, 5, 0], [s * 4, 5, -D])
  m.quad('#8b978c', [-4, 5, -D], [4, 5, -D], [4, 5, 0], [-4, 5, 0])
  m.box(K.mint, 0, 2.02, -D + 0.02, 8, 0.12, 0.03)
  for (let y = 0.5; y < 2; y += 0.5) m.box(tileLine, 0, y, -D + 0.012, 8, 0.025, 0.01)
  for (let x = -3.5; x < 4; x += 0.5) m.box(tileLine, x, 1, -D + 0.012, 0.025, 2, 0.01)
  // The front: a kicked steel skirt, the frame, the glass's own streaks, a steel door shut at one end.
  m.box(K.steel, -1.1, 0.42, 0, 5.8, 0.84, 0.16)
  m.box(K.soot, -1.1, 0.12, 0.09, 5.8, 0.24, 0.05)
  m.box(K.iron, -1.1, 0.88, 0.02, 5.8, 0.1, 0.26)
  m.box(K.iron, 0, 3.62, 0.02, 8, 0.2, 0.26)
  m.surface = tile.cladding
  m.quad(K.concrete, [-4, 3.72, 0], [4, 3.72, 0], [4, 5, 0], [-4, 5, 0])
  m.surface = tile.enamel
  for (const x of [-4, -2.05, -0.1, 1.86]) m.box(K.iron, x, 2.25, 0.02, 0.14, 2.75, 0.22)
  m.box(K.iron, 4, 1.8, 0.02, 0.2, 3.6, 0.24)
  m.box(K.green, 2.93, 1.75, -0.02, 2.0, 3.5, 0.12)
  m.box(K.bright, 2.93, 1.1, 0.05, 1.7, 0.09, 0.03)
  m.box(K.iron, 2.12, 1.45, 0.1, 0.09, 0.5, 0.09)
  m.box(K.soot, 2.93, 2.72, 0.045, 0.8, 0.5, 0.02)
  m.box(K.mint, 2.93, 2.72, 0.055, 0.7, 0.4, 0.02)
  // A white cross on the door: the only sign it needs.
  m.box(K.bone, 2.93, 2.02, 0.05, 0.42, 0.13, 0.02)
  m.box(K.bone, 2.93, 2.02, 0.052, 0.13, 0.42, 0.02)
  m.surface = tile.armour
  for (const [x, w] of [[-3.75, 0.16], [-3.45, 0.06], [1.05, 0.13], [1.28, 0.05]] as const) m.quad('#6f8a80', [x, 0.95, 0.03], [x + w, 0.95, 0.03], [x + w + 0.5, 2.0, 0.03], [x + 0.5, 2.0, 0.03])
  m.surface = tile.enamel
  // The hoist: a beam on two frames, the travelling block, four chains, the canvas.
  for (const x of [-3.2, 2.7]) {
    m.box(K.ochre, x, 2.1, -4.3, 0.16, 4.2, 0.16)
    m.box(K.ochre, x, 2.1, -1.1, 0.16, 4.2, 0.16)
    m.box(K.ochre, x, 4.15, -2.7, 0.18, 0.18, 3.4)
  }
  m.box(K.ochre, -0.25, 4.3, -2.7, 6.1, 0.26, 0.2)
  for (const x of [-1.15, 0.55]) {
    m.box(K.iron, x, 4.05, -2.7, 0.36, 0.34, 0.4)
    m.box(K.iron, x, 3.45, -2.7, 0.12, 0.14, 2.1)
    for (const s of [-1, 1]) {
      m.beam(K.iron, [x, 3.9, -2.7], [x, 3.48, -2.7 + s * 0.95], 0.05)
      m.beam(canvas, [x, 3.42, -2.7 + s * 0.95], [x, 1.7, -2.7 + s * 0.74], 0.2, 0.04)
    }
    // The band under it, wide on the flank, its edge stitched dark.
    m.box(canvas, x, 0.93, -2.7, 0.56, 0.07, 1.3)
    for (const s of [-1, 1]) {
      m.beam(canvas, [x, 1.74, -2.7 + s * 0.74], [x, 0.93, -2.7 + s * 0.66], 0.56, 0.04)
      m.beam('#8a7850', [x - 0.24, 1.72, -2.7 + s * 0.77], [x - 0.24, 0.95, -2.7 + s * 0.69], 0.04, 0.02)
      m.beam('#8a7850', [x + 0.24, 1.72, -2.7 + s * 0.77], [x + 0.24, 0.95, -2.7 + s * 0.69], 0.04, 0.02)
    }
  }
  // Bags and lines, the monitor on its trolley, the operating lamp, the bottles.
  m.box(K.iron, 1.7, 1.7, -1.0, 0.07, 3.3, 0.07)
  m.box(K.iron, 1.7, 3.3, -1.0, 0.8, 0.06, 0.06)
  m.surface = tile.interlock
  m.box('#d8eedd', 1.42, 2.98, -1.0, 0.3, 0.52, 0.12)
  m.box('#58a9a4', 1.42, 2.88, -0.99, 0.31, 0.26, 0.13)
  m.box('#d8eedd', 1.96, 2.98, -1.0, 0.3, 0.52, 0.12)
  m.surface = tile.enamel
  m.beam(K.bone, [1.42, 2.7, -1.0], [1.2, 1.6, -1.5], 0.035)
  m.beam(K.bone, [1.2, 1.6, -1.5], [0.7, 1.9, -2.0], 0.035)
  m.box(K.steel, -2.55, 0.5, -0.75, 1.0, 1.0, 0.6)
  m.box(K.soot, -2.55, 1.32, -0.75, 0.86, 0.66, 0.44)
  m.surface = tile.interlock
  m.panel('#0e3b34', -2.55, 1.32, -0.52, 0.74, 0.52)
  for (const [a, b, c, d] of [[-2.9, 1.3, -2.72, 1.3], [-2.72, 1.3, -2.66, 1.48], [-2.66, 1.48, -2.58, 1.14], [-2.58, 1.14, -2.52, 1.3], [-2.52, 1.3, -2.2, 1.3]] as const) m.beam('#8dffcf', [a, b, -0.515], [c, d, -0.515], 0.03, 0.004)
  m.surface = tile.lit
  m.at([-0.3, 3.0, -1.0], 0, () => m.disc('#ffffff', 0, 0, 0, 0.42, 0.42, 10), 1, 0, PI + 0.35)
  m.box('#ffffff', -1.6, 4.9, -2.7, 0.3, 0.05, 3.4)
  m.box('#ffffff', 1.4, 4.9, -2.7, 0.3, 0.05, 3.4)
  m.surface = tile.enamel
  m.at([-0.3, 3.06, -0.98], 0, () => m.disc(K.steel, 0, 0, 0, 0.5, 0.5, 10), 1, 0, 0.35)
  m.beam(K.steel, [-0.3, 3.1, -0.98], [0.9, 4.9, -0.7], 0.08)
  for (const [i, col] of [K.green, K.bone, K.green].entries()) {
    m.post(col, 3.2 + i * 0.28, 0.75, -4.7, 0.13, 1.5)
    m.post(K.steel, 3.2 + i * 0.28, 1.58, -4.7, 0.05, 0.16)
  }
  stencil(m, '1', -3.55, 4.32, 0.02, 0.4, 0.62, 0.12, K.bone)
  const root = m.finish(false)
  const body = patient.make(0, press.night ? 'breach' : 'builder')
  body.root.position.set(-0.3, 0.42, -2.7)
  body.root.rotation.y = -PI / 2 + 0.06
  body.root.scale.setScalar(0.56)
  root.add(body.root)
  const neck = body.root.getObjectByName('neck')
  const bay = instance(root, { idle: 2.5 }, (_, t) => {
    // Asleep on its feet in the canvas: the head hangs, the sling takes the weight of each breath.
    body.setPose('idle', 0.4)
    if (neck) neck.rotation.x += 0.62
    const breath = Math.sin((t / 2.5) * 2 * PI)
    body.root.position.y = 0.42 + 0.02 * breath
    body.root.scale.set(0.56 * (1 + 0.018 * breath), 0.56, 0.56)
  })
  bay.setPose('idle', 0)
  return bay
}, () => [[-1.7, 3.9, -1.7, 9], [1.3, 3.9, -1.7, 9]])
