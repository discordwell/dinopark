import { Cut, arc, blue, define, gold, ink, instance, paper, red, sea, tile, type V } from '../kit.ts'
import { wornDress } from '../corner/index.ts'

export default define('prop.parasol', (press, variant) => {
  const m = new Cut(press), worn = wornDress(variant), [dark, pale] = worn?.cloth ?? [blue, paper]
  m.post(worn?.frame ?? sea, 0, .455, 0, .32, .91, .178)
  m.post(gold, 0, .938, 0, 1.03, .132, 1.03, 12)
  m.post(paper, 0, 1.02, 0, .99, .04, .99, 12)
  m.post(sea, 0, 2.18, 0, .079, 2.26, .079, 6)
  for (let i = 0; i < 4; i++) {
    const [s, c] = arc(i, 4)
    const x = s * 1.48, z = c * 1.48
    m.box(sea, x, .235, z, .27, .47, .27)
    m.post(red, x, .489, z, .409, .11, .43, 6)
  }
  // Low points at the centre of each panel. One rib folds in after closing.
  const edge = (i: number, fall: number): V => {
    const [s, c] = arc(i, 10)
    const bent = m.night && i === 2
    return [s * (bent ? 1.58 : 2.19), 2.545 - fall - (bent ? .79 : 0), c * 2.19]
  }
  for (let i = 0; i < 10; i++) {
    const col = i % 2 ? dark : pale
    m.surface = m.night && i % 2 === 0 ? tile.leaflet : tile.enamel
    m.tri(col, [0, 3.27, 0], edge(i, 0), edge(i + 1, 0))
    m.quad(col, edge(i, 0), edge(i, .19), edge(i + 1, .19), edge(i + 1, 0))
    const a = edge(i, .19), b = edge(i + 1, .19)
    m.tri(col, a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .13, (a[2] + b[2]) / 2])
  }
  m.post(gold, 0, 3.278, 0, .17, .215, .106, 6)
  if (worn?.lies === 'snow') m.lathe('#ffffff', [[2.86, 1.5, 1.5], [3.2, .92, .92], [3.44, .2, .2]], 10)
  m.shadowShape(a => {
    a.disc(ink, 0, 2.58, 0, 2.19, 2.19, 10)
    a.panel(ink, 0, 1.42, 0, .17, 2.84)
  })
  return instance(m.finish())
})
