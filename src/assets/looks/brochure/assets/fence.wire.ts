import { define, Cut, gold, ink, instance, paper, red, sea, tile, type V } from '../kit.ts'
import { WIRE_AS_IT_COMES, fenceLook } from '../pen-look.ts'

// A standing survey fence uses the day section. Only fence.broken
// describes a gap. Narrow vertical stays can be flat in the night print.
export default define('fence.wire', (press, variant) => {
  const m = new Cut(press)
  // R301: the player's own colours, by day.
  const own = fenceLook(variant), { post, band, crest, cap, foot } = own.look ?? WIRE_AS_IT_COMES
  // At park distance a whole bay is only eight pixels across. Fold the
  // post and top rail so they keep a crown, including from the back.
  if (!m.night && own.far) {
    for (const x of [-3.75, 3.75]) {
      m.panel(post, x, 1.5, 0, .5, 3)
      m.at([x, 1.5, 0], Math.PI / 2, () => m.panel(post, 0, 0, 0, .3, 3))
      m.quad(cap, [x-.25,3,.15], [x+.25,3,.15], [x+.25,3,-.15], [x-.25,3,-.15])
    }
    m.panel(band, 0, 2.452, 0, 7.54, .625)
    m.quad(crest, [-3.77,2.76,.13],[3.77,2.76,.13],[3.77,2.76,-.13],[-3.77,2.76,-.13])
    for (const y of [.5, 1.24, 1.98]) m.panel(ink, 0, y, 0, 7.54, .12)
    m.shadowShape(c => {
      for (const x of [-3.85, 3.85]) c.panel(ink, x, 1.5, 0, .2, 3)
      c.panel(ink, 0, 2.45, 0, 7.7, .54)
    })
    return instance(m.finish())
  }
  for (const s of [-1, 1]) {
    const x = s * 3.75
    m.box(foot, x, .21, 0, .48, .42, .3)
    if (m.night) m.surface = tile.fence
    m.box(post, x, 1.56, 0, .45, 2.54, .28)
    m.surface = tile.enamel
    m.box(cap, x, 2.78, 0, .5, .24, .3)
    m.box(crest, x, 2.94, 0, .5, .12, .3)
  }
  // R227 (the coordinating session's, 2026-12-22; the cold check's frame 658: pressed near an enclosure's fence, its top
  // band, a solid 0.6 m at 2.45 m, stood across the word SENSOR behind it): the band is its two rails, open between them.
  // OVERHEAD.groundFence is the upper one. By day too (the coordinating session's, 2026-12-27, R444): to a man at the
  // fence it hid the heads of the herd that had come over to him. Nothing wide between 1.3 and 2.6 m.
  for (const y of [2.2, 2.89]) {
    if (m.night) for (const s of [-1,1]) m.panel(band,0,y,s*.13,7.54,.12)
    else m.box(band,0,y,0,7.54,.09,.263)
  }
  m.quad(crest,[-3.77,2.952,.13],[3.77,2.952,.13],[3.77,2.952,-.13],[-3.77,2.952,-.13])
  for (let i = 0; i < 3; i++) {
    const y = .53 + .74 * i
    const a: V = [-3.85,y,0], b: V = [3.85,y,0], dip: V = [0,y-.26,0]
    for (const [p,q] of [[a,dip],[dip,b]] as const) {
      const color = i === 2 && m.night ? '#4e375e' : ink
      const w = .074
      m.quad(color, p, q, [q[0], q[1] + w, q[2] + w], [p[0], p[1] + w, p[2] + w])
      m.quad(color, p, q, [q[0], q[1] + w, q[2] - w], [p[0], p[1] + w, p[2] - w])
    }
  }
  for (const i of [-1, 0, 1]) {
    const x = i * 2.35
    if (m.night) m.panel(post,x,1.65,.043,.086,2.5)
    else m.box(post, x, 1.65, 0, .086, 2.5, .086)
    // Its plates hang on the upper rail, over the heads of whoever looks in: at 2.15 m the red one was before the animal's face.
    m.at([x,2.8,.142], 0, () => {
      m.disc(i ? gold : red, 0, 0, 0, .4, .2, 6)
    }, 1, 0, Math.PI / 2)
  }
  m.shadowShape((c) => {
    for (const x of [-3.85, 3.85]) c.panel(ink, x, 1.5, 0, 0.2, 3)
    c.panel(ink, 0, 2.45, 0, 7.7, .54)
  })
  return instance(m.finish())
})
