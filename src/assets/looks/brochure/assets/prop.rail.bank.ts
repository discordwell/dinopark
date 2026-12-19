import { cream, Cut, define, ink, instance, paper, PI, sea } from '../kit.ts'

// The cut is through the middle of a post. Its other half belongs to
// the next bay. A square sleeve closes either end or both legs of a turn.
export default define('prop.rail.bank', (press, variant) => {
  const m = new Cut(press)
  const wood = m.night ? '#c69762' : cream
  const iron = m.night ? '#37323c' : sea
  const end = variant === 1, turn = variant === 2
  if (end || turn) {
    const w = end ? .22 : .18
    m.box(wood, 0, .56, 0, w, 1.12, w)
    m.box(iron, 0, .13, 0, w + .04, .26, w + .04)
    m.box(iron, 0, 1, 0, w + .03, .24, w + .03)
    m.box(paper, 0, 1.15, 0, w + .07, .1, w + .07)
  } else {
    // Two open-ended planks tenoned into the posts.
    const plank = (y: number, h: number, z: number, colour: string) => {
      for (const s of [-1, 1]) {
        m.panel(colour, 0, y, s * z, 1.88, h)
        m.at([0, y + s * h / 2, 0], 0, () => m.panel(s > 0 ? colour : iron, 0, 0, 0, 1.88, 2 * z), 1, 0, PI / 2)
      }
    }
    plank(1.01, .18, .052, paper)
    plank(.18, .2, .038, m.night ? '#724636' : sea)
    for (const s of [-1, 1]) {
      m.at([s, 0, 0], s > 0 ? PI : 0, () => {
        m.panel(wood, .03, .56, .06, .06, 1.12)
        m.panel(wood, .03, .56, -.06, .06, 1.12)
        m.at([.06, .56, 0], PI / 2, () => m.panel(wood, 0, 0, 0, .12, 1.12))
        m.at([.03, 1.12, 0], 0, () => m.panel(cream, 0, 0, 0, .06, .12), 1, 0, PI / 2)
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
