import { Cut, PI, define, ink, instance, paper, sea, sides, tile } from '../kit.ts'

// One solid opal head. A wide folded section survives the island survey.
export default define('prop.mast', (press, variant) => {
  const m = new Cut(press)
  if (!m.night && variant >= 81) {
    const d = variant === 82 ? 1.63 : 1.01
    for (const angle of [0, Math.PI / 2])
      m.at([0, 0, 0], angle, () => {
        m.quad(ink, [-d, 0, 0], [d, 0, 0], [0.48 * d, 25, 0], [-0.48 * d, 25, 0])
        m.panel(sea, 0, 25, 0, 2.5 * d, 2.45)
        m.panel('#ffffff', 0, 26.2, 0, 2.42 * d, 3.55)
      })
    m.shadowShape((s) => s.panel(ink, 0, 14, 0, d, 28))
  } else {
    m.box(sea, 0, 0.3, 0, 3.7, 0.6, 3.7)
    m.post(ink, 0, 1, 0, 0.92, 1.6, 0.8, 6)
    for (const s of sides) for (const k of sides) m.beam(sea, [1.6 * s, 0.6, 1.6 * k], [0, 6.8, 0], 0.15)
    m.surface = tile.mast
    m.post('#799494', 0, 13.42, 0, 0.54, 24, 0.215, 6)
    for (let i = 0; i < 5; i++) m.post(paper, 0, 4.5 + 4 * i, 0, 0.58 - i * 0.05, 0.4, undefined, 6)
    m.post(sea, 0, 25.36, 0, 0.54, 0.82, 1.1, 8)
    m.post(ink, 0, 27.75, 0, 1.04, 0.43, 0.35)
    // Branch home/room-art: the horns of the zone's sensor, whose terminal is below: four of them under the lamp. Variant 1, its lamp dark
    // until its wires are out.
    if (m.night) for (let i = 0; i < 4; i++) m.at([0, 24.4, 0], i * PI / 2 + PI / 4, () => {
      m.beam('#799494', [0, 0, 0.2], [0, 0.05, 0.75], 0.24)
      m.at([0, 0.08, 1.15], 0, () => m.post('#8d9a86', 0, 0, 0, 0.16, 0.95, 0.62, 7), 1, 0, PI / 2)
    })
    m.surface = variant === 1 ? tile.mast : tile.beaconWhite
    m.post(variant === 1 ? '#3b4a49' : '#ffffff', 0, 26.67, 0, 1.18, 1.78)
    m.shadowShape((c) => c.panel(ink, 0, 14, 0, 0.7, 28))
  }
  const root = m.finish()
  if (m.night) root.frustumCulled = false
  return instance(root)
})
