import { walkLamp } from '../fixtures.ts'
import { define, Cut, arc, gold, ink, instance, paper, red, sea, tile, banner } from '../kit.ts'

export default define('prop.lamp', (press) => {
  const m = new Cut(press)
  m.post(sea, 0, 0.57, 0, 0.31, 1.14, 0.23)
  m.post(gold, 0, 1.17, 0, 0.23, 0.18)
  if (m.night) m.surface = tile.lantern
  m.post(ink, 0, 3.38, 0, 0.123, 4.36, 0.096)
  if (m.night) m.surface = tile.leaflet
  m.post(gold, 0, 5.56, 0, 0.33, 0.21, 0.43)
  m.surface = tile.enamel
  m.post(sea, 0, 6.07, 0, 0.38, 0.87, 0.61)
  for (let i = 0; i < 6; i++) {
    const [s, c] = arc(i, 6)
    m.beam(ink, [s * 0.45, 5.64, c * 0.45], [s * 0.7, 6.53, c * 0.7], 0.077)
  }
  m.post(ink, 0, 6.52, 0, 0.73, 0.082)
  if (m.night) m.surface = tile.leaflet
  m.post(sea, 0, 6.69, 0, 0.85, 0.32, 0.21)
  m.surface = tile.enamel
  m.post(red, 0, 6.89, 0, 0.13, 0.22, 0.071)
  m.box(gold, 0, 5.16, 0, 1.86, 0.095, 0.13)
  m.label(banner, 0, 3.94, 0.15, 1.64, 2.39, false, true)
  m.shadowShape((c) => {
    c.box(ink, 0, 3.1, 0, 0.24, 6.2, 0.24)
    c.panel(ink, 0, 3.94, 0, 1.64, 2.39)
    c.disc(ink, 0, 6.52, 0, 0.85, 0.85, 8)
  })
  const root = m.finish()
  const glass = new Cut(press)
  glass.surface = tile.lit
  glass.post(paper, 0, 6.07, 0, 0.41, 0.87, 0.65)
  const bulb = glass.finish(false)
  root.add(bulb)
  return instance(root, { dead: 1, on: 1 }, (clip) => {
    bulb.visible = clip === 'on'
  })
}, clip => clip === 'dead' ? [] : [[...walkLamp, 'walk']])
