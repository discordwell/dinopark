import { portrait } from '../wildlife.ts'
import { corner, wornDress } from '../corner/index.ts'
import { walkLamp } from '../fixtures.ts'
import { WALK_LAMP } from '../../../../core/data/look.ts'
import { define, Cut, arc, gold, ink, instance, paper, red, sea, tile, banner } from '../kit.ts'

function plain(m: Cut, variant: number): void {
  // Look, round thirteen (stranger H: "a teal hatted figure standing in the ferns by sprawling's start all night",
  // actors round five): unlit, the teal foot with its gold band and the teal head under its brim read as a man in
  // a hat. At night the post is one dark post, foot to head; the banner on it is lit by its torch (R102), and a
  // lit lamp's glass covers the head.
  const body = m.night ? ink : sea
  m.post(body, 0, 0.57, 0, 0.31, 1.14, 0.23)
  if (!m.night) m.post(gold, 0, 1.17, 0, 0.23, 0.18)
  if (m.night) m.surface = tile.lantern
  m.post(ink, 0, 3.38, 0, 0.123, 4.36, 0.096)
  // 2026-12-23: its light is seen farther than the fog lets the post be ("a lamp hangs in the sky before its post appears"): a line down
  // the middle of it that stands out of the mist as far as the light does, and lies inside the post from near.
  if (m.night) {
    m.surface = tile.mast
    m.lathe(ink, [[0.1, 0.05, 0.05], [6.3, 0.05, 0.05]], 4, false)
  }
  if (m.night) m.surface = tile.leaflet
  m.post(m.night ? ink : gold, 0, 5.56, 0, 0.33, 0.21, 0.43)
  m.surface = tile.enamel
  m.post(body, 0, 6.07, 0, 0.38, 0.87, 0.61)
  for (let i = 0; i < 6; i++) {
    const [s, c] = arc(i, 6)
    m.beam(ink, [s * 0.45, 5.64, c * 0.45], [s * 0.7, 6.53, c * 0.7], 0.077)
  }
  m.post(ink, 0, 6.52, 0, 0.73, 0.082)
  if (m.night) m.surface = tile.leaflet
  m.post(body, 0, 6.69, 0, 0.85, 0.32, 0.21)
  m.surface = tile.enamel
  m.post(red, 0, 6.89, 0, 0.13, 0.22, 0.071)
  // R227: a lamp that burns before a place's name carries no banner (WALK_LAMP.bare).
  const bare = m.night && variant === WALK_LAMP.bare
  if (!bare) {
    m.box(gold, 0, 5.16, 0, 1.86, 0.095, 0.13)
    m.label(m.night ? portrait(variant) : banner, 0, 3.94, 0.15, 1.64, 2.39, m.night, true)
  }
  m.shadowShape((c) => {
    c.box(ink, 0, 3.1, 0, 0.24, 6.2, 0.24)
    if (!bare) c.panel(ink, 0, 3.94, 0, 1.64, 2.39)
    c.disc(ink, 0, 6.52, 0, 0.85, 0.85, 8)
  })
}

export default define('prop.lamp', (press, variant) => {
  const m = new Cut(press), worn = wornDress(variant)
  if (worn) corner.lamp(m, worn)
  else plain(m, variant)
  const root = m.finish()
  const glass = new Cut(press)
  glass.surface = tile.lit
  if (worn) corner.lampGlass(glass, worn)
  else glass.post(paper, 0, 6.07, 0, 0.41, 0.87, 0.65)
  const bulb = glass.finish(false)
  root.add(bulb)
  return instance(root, { dead: 1, on: 1 }, (clip) => {
    bulb.visible = clip === 'on'
  })
}, clip => clip === 'dead' ? [] : [[...walkLamp, 'walk']])
