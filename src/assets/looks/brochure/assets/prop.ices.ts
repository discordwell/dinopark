import { Cut, badge, blue, define, gold, ink, instance, paper, red, sea, tile, type V } from '../kit.ts'
import { corner, wornDress } from '../corner/index.ts'
import { SHUT_KIOSK } from '../../../../core/data/corners.ts'

export default define('prop.ices', (press, variant) => {
  const m = new Cut(press), shut = m.night && variant >= SHUT_KIOSK, worn = wornDress(shut ? variant - SHUT_KIOSK : variant), counter = worn?.cloth[0] ?? blue, foot = worn?.frame ?? sea
  m.box(foot, 0, .17, -.15, 4.36, .34, 2.76)
  m.box(counter, 0, .701, -.15, 4.23, .851, 2.64)
  m.box(gold, 0, 1.121, .04, 4.46, .156, 3.1)
  m.box(ink, 0, 2.13, -1.356, 4.23, 1.93, .25)
  m.box(ink, 0, 3, -.18, 4.36, .18, 2.89)
  for (const s of [-1, 1]) {
    m.box(foot, s * 2.018, 2.06, 0, .215, 1.94, 2.66)
    m.box(paper, s * 2, 2.029, 1.356, .249, 1.848, .124)
    m.label(badge, 0, .707, s > 0 ? 1.183 : -1.486, .896, .836)
    m.panel(paper, s * 1.298, .654, 1.183, 1.373, .121)
  }
  // Stripe continues over the ridge and ends in a scalloped fringe.
  if (worn) corner.roof(m, worn, { ridge: 3.67, eave: 2.866, half: 2.485, deep: 1.765, slot: 0, stripe: .71 })
  else for (let i = 0; i < 7; i++) {
    const x = (i - 3) * .71, col = i % 2 ? paper : red
    m.surface = m.night ? tile.awning : tile.enamel
    for (const s of [-1, 1]) {
      const a: V = [x - .355, 2.866, s * 1.765], b: V = [x + .355, 2.866, s * 1.765]
      m.quad(col, [a[0], 3.67, 0], [b[0], 3.67, 0], b, a)
      m.panel(col, x, 2.748, a[2], .71, .24)
      m.tri(col, [a[0], 2.63, a[2]], [x, 2.462, a[2]], [b[0], 2.63, b[2]])
    }
  }
  if (!worn) for (const s of [-1, 1]) m.tri(sea, [s * 2.47, 2.864, -1.765], [s * 2.47, 2.864, 1.765], [s * 2.47, 3.67, 0])
  m.surface = tile.enamel
  m.post(gold, 0, 3.992, 0, .105, .942, .512, 8)
  m.lathe('#ff6191', [[4.314, .378, .378], [4.524, .554, .554], [4.888, .34, .34]], 8)
  m.post(paper, 0, 5.03, 0, .378, .481, .277, 8)
  m.post(red, .081, 5.286, 0, .112, .18, .093, 6)
  m.surface = tile.lit
  if (shut) { /* No light on: nothing in it (R374). */ }
  else if (m.night) m.box('#ffcd6f', .22, 2.505, 1.44, 2.27, .093, .12)
  else m.box(paper, 0, 2.827, .775, 2.82, .133, .18)
  m.surface = tile.enamel
  if (shut) {
    // Let down to the counter's edge, slat on slat, with a bar and a padlock at its foot.
    m.surface = tile.shutter
    m.box('#6f7b78', 0, 2.03, 1.5, 3.84, 1.66, .07)
    m.surface = tile.leaflet
    for (let i = 0; i < 9; i++) m.panel(ink, 0, 1.36 + i * .17, 1.54, 3.84, .035)
    m.box(ink, 0, 1.25, 1.55, 3.84, .09, .05)
    m.box('#b9a24e', .9, 1.29, 1.6, .13, .16, .06)
  } else if (m.night) {
    m.surface = tile.shutter
    m.box('#899795', 0, 2.331, 1.152, 3.8, 1.15, .082)
    m.surface = tile.leaflet
    for (let i = 0; i < 6; i++) m.panel(ink, 0, 1.81 + i * .162, 1.203, 3.8, .035)
    m.panel(paper, 0, 1.74, 1.21, 3.8, .063)
    m.box(ink, 0, 1.723, 1.241, .524, .153, .097)
  } else {
    for (let i = -2; i <= 2; i++) {
      const x = i * .651
      m.box(paper, x, 1.326, 1, .627, .28, .684)
      m.box([red, gold, blue, '#ff6191', gold][i + 2]!, x, 1.477, 1, .544, .102, .581)
    }
  }
  m.shadowShape(a => a.box(ink, 0, 1.61, 0, 4.65, 3.22, 3.11))
  return instance(m.finish())
}, (_clip, _seconds, variant = 0) => (variant >= SHUT_KIOSK ? [] : [[.22, 2.5, 1.73, 3.6, undefined, 'sodium']]))
