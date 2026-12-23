import { define, Cut, ink, instance, lemon, paper, red, tile } from '../kit.ts'
import { ELECTRIC_AS_IT_COMES, fenceLook } from '../pen-look.ts'

export default define('fence.electric', (press, variant) => {
  const m = new Cut(press)
  const { post, band, cap, foot } = fenceLook(variant).look ?? ELECTRIC_AS_IT_COMES
  const rail = '#378c86'
  const w = .59
  for (const x of [-4 + w / 2, 4 - w / 2]) {
    if (m.night) m.surface = tile.fence
    m.box(post, x, 1.96, 0, w, 3.92, .76)
    m.surface = tile.enamel
    m.box(foot, x, 0.47, 0, w, .94, .86)
    m.box(cap, x, 3.61, 0, w, .29, .88)
    m.box(red, x, 3.89, 0, w, .22, .92)
    if (m.night) m.surface = tile.fence
    m.beam(rail, [x, 0.21, 0.91], [x, 2.43, 0.18], 0.18)
    m.surface = tile.enamel
  }
  m.box(rail, 0, 0.35, 0, 7.68, 0.7, 0.45)
  m.box(post, 0, 0.76, 0, 7.68, 0.16, 0.5)
  for (const y of [1.33, 2.02, 2.74]) m.box(rail, 0, y, 0, 7.68, 0.092, 0.102)
  m.box(ink, 0, 3.18, 0, 7.42, .24, .63)
  m.box(band, 0, 3.515, 0, 7.42, .44, .68)
  for (const x of [-2, 0, 2]) {
    if (m.night && x === 0) m.panel(rail, x, 2, .045, .063, 2.49)
    else m.box(rail, x, 2, 0, .063, 2.49, .09)
  }
  // Feed wire in porcelain insulators, pennants fixed to the visitor side.
  for (let j = 0; j < 7; j++) {
    const x = j * 1.06 - 3.18
    const z = .336
    m.tri([red, lemon, paper][j % 3]!, [x - .48, 3.26, z], [x + .48, 3.26, z], [x, 2.38, .31])
  }
  m.box(ink, -3.52, 2.88, 0.26, 0.61, 0.94, 0.26)
  m.shadowShape((c) => {
    for (const x of [-3.84, 3.84]) c.panel(ink, x, 1.95, 0, 0.38, 3.9)
    c.panel(ink, 0, 0.33, 0, 7.68, 0.66)
    for (const y of [1.33, 2.02, 2.74, 3.45]) c.panel(ink, 0, y, 0, 7.68, y > 3 ? 0.34 : 0.12)
  })
  const root = m.finish()
  const lamp = new Cut(press)
  // R227 (the coordinating session's, 2026-12-22): the live fence's pilot flickers with its current; red is the sensor's.
  lamp.surface = press.night ? tile.conduit : tile.lit
  lamp.panel(press.night ? '#422951' : lemon, -3.52, 2.99, 0.4, 0.43, 0.4)
  if (press.night) {
    lamp.surface = tile.conduit
    lamp.panel('#422951',0,1.33,.058,7.15,.063)
  }
  const indicator = lamp.finish(false)
  root.add(indicator)
  indicator.visible = !press.night
  return instance(root, { on: 1, dead: 1 }, (clip) => {
    indicator.visible = clip === 'on'
  })
}, clip => clip === 'on' ? [[0,1.33,.13,.77,undefined,'arc']] : [])
