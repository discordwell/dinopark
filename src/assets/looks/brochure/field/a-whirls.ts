import { type Cut, PI, type V } from '../ink.ts'
import { ash, brass, chalk, dark, oval, wrap } from './a-common.ts'
import { FIELD_MOTION } from './seam.ts'

const scarlet = '#ff4b32', blue = '#2ac6ce', yellow = '#ffcf35', white = '#fffcdf'

export function whirls(m: Cut) {
  const { pivot, each } = FIELD_MOTION.whirls!
  for (const [i, offset] of each!.entries()) {
    const x = pivot[0] + offset[0], y = pivot[1] + offset[1], z = pivot[2] + offset[2]
    // Push the three canes into the grass at slightly different angles.
    const lean = [-.117, .046, .129][i]!
    m.at([x, y, z - .064], 0, () => {
      m.beam(ash, [0, -y - .132, 0], [0, .063, 0], .049)
      const paint = [blue, scarlet, yellow][i]!
      wrap(m, paint, 0, -.356, 0, .054, .116, .054)
      wrap(m, chalk, 0, -.439, 0, .055, .037, .055)
      m.box(paint, 0, 0, 0, .069, .099, .062)
    }, 1, lean)
    m.beam(dark, [x, y, z - .114], [x, y, z + .018], .032)
    const foot = x + y * Math.tan(lean)
    for (let j = 0; j < 7 + i; j++) {
      const a = j * 2.4 + i, dx = .201 * Math.sin(a), dz = .162 * Math.cos(a)
      const ink = j % 2 ? '#a5a151' : '#718343', h = .109 + .072 * Math.sin(a * 3)
      const l: V = [foot + dx * .46 - .014, h, dz * .53], r: V = [l[0] + .032, h, l[2] - .014]
      m.quad(ink, [foot + dx * .17 - .027, -.061, dz * .21], [foot + dx * .17 + .026, -.061, dz * .31], r, l)
      m.tri(ink, l, r, [foot + dx + .048, h + .062 + .042 * Math.cos(a), dz])
    }
  }
}

/** One sheet snipped in from the corners. Four points brought back over the pin. */
export function sails(m: Cut) {
  const paper = [scarlet, white, blue, yellow], lining = ['#ffb585', '#98dace', '#cdfff8', '#fff595']
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], 0, () => {
    const centre: V = [0, 0, 0], tip: V = [-.162, .269, 0], edge: V = [.049, .249, 0]
    const curl: V = [.117, .201, .052], ridge: V = [.124, .145, .111], fold: V = [.021, .128, .14], pin: V = [0, 0, .078]
    m.tri(paper[i]!, centre, edge, tip)
    m.tri(paper[i]!, centre, curl, edge)
    m.tri(paper[i]!, centre, ridge, curl)
    m.tri(lining[i]!, centre, fold, ridge)
    m.tri(lining[i]!, centre, pin, fold)
    m.tri(white, [-.138, .232, .001], [.04, .219, .001], [-.126, .212, .001])
    // Red dots printed on just the white quarter.
    if (i === 1) for (const [x, y] of [[-.088, .192], [-.02, .201], [-.037, .142]] as const)
      oval(m, scarlet, x, y, .001, .021)
  }, 1, -i * PI / 2)
  m.at([0, 0, 0], 0, () => {
    m.lathe((_, i) => i ? yellow : brass, [[-.015, .028, .028], [.072, .045, .045], [.103, .039, .039]], 8)
  }, 1, 0, PI / 2)
  oval(m, dark, 0, 0, .106, .021)
  oval(m, white, -.006, .009, .108, .007)
}
