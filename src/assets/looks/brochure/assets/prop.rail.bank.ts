import { cream, Cut, define, ink, instance, paper, PI, sea, tile } from '../kit.ts'

// The cut is through the middle of a post. Its other half belongs to
// the next bay. A square sleeve closes either end or both legs of a turn.
export default define('prop.rail.bank', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.bankRail
  const wood = m.night ? '#c69762' : cream
  const iron = m.night ? '#37323c' : sea
  const end = variant === 1, turn = variant === 2
  // R213 as amended (the coordinating session's, 2026-12-22): by night its top plank stands at the park's edge's height, so
  // it is in the frame of a walker pressed against it (BANK_RAIL). `up`: what the night adds to it, and to its posts.
  const up = m.night ? .27 : 0
  if (end || turn) {
    const w = end ? .25 : .2
    m.box(end ? paper : wood, 0, .56 + up / 2, 0, w, 1.12 + up, w)
    m.box(iron, 0, .13, 0, w + .04, .26, w + .04)
    m.box(iron, 0, 1 + up, 0, w + .03, .24, w + .03)
    m.box(end ? paper : cream, 0, 1.15 + up, 0, w + .07, .1, w + .07)
  } else {
    // Two open-ended planks tenoned into the posts.
    const plank = (y: number, h: number, z: number, colour: string) => {
      for (const s of [-1, 1]) {
        m.panel(colour, 0, y, s * z, 1.88, h)
        if (s < 0 || y < .9)
          m.at([0, y + s * h / 2, 0], 0, () => m.panel(s > 0 ? colour : iron, 0, 0, 0, 1.88, 2 * z), 1, 0, PI / 2)
      }
    }
    plank(.99 + up, .2, .056, m.night ? '#debf88' : cream)
    // A dressed bevel, the pale grain unbroken around either side.
    for (const s of [-1, 1]) {
      const z = .056 * s
      m.quad(paper, [-.94, 1.09 + up, z], [.94, 1.09 + up, z], [.94, 1.14 + up, z * .63], [-.94, 1.14 + up, z * .63])
    }
    m.at([0, 1.14 + up, 0], 0, () => m.panel(paper, 0, 0, 0, 1.88, .071), 1, 0, PI / 2)
    plank(m.night ? .55 : .18, .2, .038, m.night ? '#846249' : sea)
    for (const s of [-1, 1]) {
      m.at([s, 0, 0], s > 0 ? PI : 0, () => {
        for (const face of [-1, 1]) {
          m.panel(wood, .03, .58 + up / 2, face * .06, .06, 1.16 + up)
          m.panel(iron, .05, .99 + up, face * .064, .1, .156)
          m.panel(paper, .015, .99 + up, face * .068, .03, .06)
        }
        m.at([.06, .58 + up / 2, 0], PI / 2, () => m.panel(wood, 0, 0, 0, .12, 1.16 + up))
        m.at([.03, 1.16 + up, 0], 0, () => m.panel(cream, 0, 0, 0, .06, .12), 1, 0, PI / 2)
      })
    }
  }
  m.shadowShape(c => {
    if (end || turn) c.panel(ink, 0, .6, 0, .24, 1.2)
    else {
      c.panel(ink, 0, 1.01, 0, 2, .18)
      for (const s of [-1, 1]) c.panel(ink, s * .97, .55, 0, .06, 1.1)
    }
  })
  return instance(m.finish())
})
