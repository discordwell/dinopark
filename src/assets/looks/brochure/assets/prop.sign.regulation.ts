import { NOTICE_TYPE } from '../../../../core/data/look.ts'
import { define, Cut, gold, ink, instance, paper, red, sea, reserve, notice, typeset } from '../kit.ts'

/** The board's face and the paper the sentence is set on (centres and sizes, metres); the sign's test holds the type inside. */
export const regulationBoard = { x: 0, y: 1.57, w: 2, h: 1.44 } as const
export const regulationPaper = { x: 0, y: 1.45, z: 0.072, w: 1.91, h: 0.982 } as const

export default define('prop.sign.regulation', (press) => {
  const m = new Cut(press)
  for (const x of [-0.76, 0.76]) {
    m.box(ink, x, 0.12, 0, 0.33, 0.24, 0.42)
    m.box(sea, x, 1.21, -0.084, 0.13, 2.13, 0.136)
    m.box(gold, x, 0.41, -0.084, 0.14, 0.09, 0.15)
  }
  m.box(ink, regulationBoard.x, regulationBoard.y, 0, regulationBoard.w, regulationBoard.h, 0.12)
  m.box(red, 0, 2.32, 0, 2, 0.16, 0.38)
  m.box(gold, 0, 0.89, 0, 1.96, 0.09, 0.21)
  m.label(reserve, 0.13, 2.108, 0.069, 1.51, 0.23)
  m.at([-0.79, 2.106, 0.073], 0, () => {
    m.disc(gold, 0, 0, 0, 0.134, 0.134, 12)
    m.disc(ink, 0, 0.005, 0, 0.099, 0.099, 12)
  }, 1, 0, Math.PI / 2)
  m.panel(paper, -0.79, 2.106, 0.086, 0.089, 0.089)
  const p = regulationPaper
  typeset(m, notice, p.x, p.y, p.z, p.w, p.h, NOTICE_TYPE.measure)
  if (m.night) {
    // A corner has buckled up under the visor. Leave the entire rule intact.
    m.tri(ink, [0.79, 2.232, 0.084], [0.906, 2.032, 0.18], [0.93, 2.232, 0.084])
    m.tri(paper, [0.79, 2.232, 0.084], [0.906, 2.032, 0.18], [0.75, 2.132, 0.119])
    // Jagged break at the corner of the frame, above the writing.
    m.tri(ink, [0.49, 2.4, 0.2], [0.73, 2.4, 0.2], [0.81, 2.259, 0.2])
    m.tri(paper, [0.56, 2.36, 0.202], [0.7, 2.373, 0.202], [0.81, 2.259, 0.202])
    m.panel(red, 0.76, 0.69, 0.009, 0.12, 0.34)
  }
  m.shadowShape((c) => {
    c.panel(ink, 0, 1.6, 0, 2, 1.6)
    for (const x of [-0.76, 0.76]) c.panel(ink, x, 0.45, 0, 0.14, 0.9)
  })
  return instance(m.finish())
})
