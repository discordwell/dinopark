import { Cut, course, define, gold, green, ink, instance, lime, orange, paper, red, sea, tile } from '../kit.ts'
import { wornDress } from '../corner/index.ts'

export default define('prop.flowerbed', (press, variant) => {
  const m = new Cut(press), worn = wornDress(variant)
  course(m, sea, 0, .38, 4.87, 1.66, .42)
  course(m, paper, .36, .13, 5, 1.8, .45)
  course(m, green, .48, .21, 4.78, 1.58, .45)
  // Plant in swathes. The large heads form one band of colour at map size.
  for (const s of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const x = i * .652 + s * .061, z = s * (i % 3 ? .35 : .235)
      const height = .9 + .077 * Math.sin(i * 4 + s) - (m.night ? .18 : 0)
      const col = worn ? (Math.abs(i) < 2 ? worn.flower : worn.cloth[0]) : Math.abs(i) < 2 ? gold : s < 0 ? orange : red
      m.lathe((_, j) => j ? col : i % 2 ? lime : green,
        [[.565, .29, .33, x, z], [height, .398, .386, x, z], [height + .18, .219, .244, x, z]], 5, false)
      m.surface = m.night ? tile.leaflet : tile.enamel
      m.disc(col === gold ? paper : gold, x, height + .18, z, .219, .244, 5)
      m.surface = tile.enamel
    }
  }
  m.shadowShape(a => a.box(ink, 0, .42, 0, 4.75, .84, 1.54))
  return instance(m.finish())
})
