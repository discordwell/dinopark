import { Cut, define, instance, nightOnly, PI, tile, type V } from '../kit.ts'

const clips = { dead: 1, on: 1 }
const iron = '#263334'
const rim = '#9b8454'
const amber = '#ffbf54'

// A pair of rising chevrons on the face. On either edge a traveller
// coming round a corner sees a sideways arrow towards local -Z.
function arrows(m: Cut) {
  m.surface = tile.waypost
  for (const y of [1.48, 2.34]) {
    for (const s of [-1, 1]) {
      m.quad(amber, [0, y, .435], [s*.71, y-.43, .435], [s*.71, y-.8, .435], [0, y-.37, .435])
    }
  }
  for (const s of [-1, 1])
    m.at([s*.896, 1.4, 0], s * PI / 2, () => {
      m.panel(amber, -s*.16, 0, 0, .42, .25)
      m.tri(amber, [s*.38, 0, 0], [-s*.052, .47, 0], [-s*.052, -.47, 0])
    })
}

export default define('prop.waypost', press => {
  if (!press.night) return nightOnly(press, clips)
  const m = new Cut(press)
  m.box(iron, 0, .09, 0, 1.52, .18, 1.08)
  m.box('#435355', 0, .42, 0, 1.16, .48, .72)
  m.box(iron, 0, 1.32, 0, 1.78, 1.44, .84)
  // Folded crown. Its ridge continues the line of the upper arrow.
  for (const s of [-1, 1]) {
    const peak: V = [0, 2.65, s*.42]
    m.tri(iron, [-.89, 2.04, s*.42], [.89, 2.04, s*.42], peak)
    m.quad(rim, [0, 2.65, .42], [0, 2.65, -.42], [s*.89, 2.04, -.42], [s*.89, 2.04, .42])
    m.quad(rim, [0, 2.65, .43], [s*.89, 2.04, .43], [s*.89, 1.96, .43], [0, 2.57, .43])
    m.at([s*.893, 1.32, 0], s * PI / 2, () => {
      for (const y of [-.66, .66]) m.panel(rim, 0, y, 0, .84, .06)
    })
    m.panel(rim, s*.86, 1.31, .43, .055, 1.43)
  }
  m.panel(rim, 0, .62, .43, 1.76, .055)
  m.box(iron, 0, .55, .4, 1, .08, .24)
  const dark = m.vertexCount
  arrows(m)
  m.surface = tile.lens
  m.panel('#ffca76', 0, .41, .373, .81, .12)
  const lit = m.vertexCount
  const post = m.finish(false)
  return instance(post, clips, clip => {
    post.geometry.setDrawRange(0, clip === 'dead' ? dark : lit)
  })
}, clip => clip === 'dead' ? [] : [[0, .41, .52, 1.2, undefined, 'torch']])
