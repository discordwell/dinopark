import { arc, type Cut, gold, ink, PI, type V } from '../ink.ts'
import { bone, brass, end, oak, petrol, scarlet, sides, tar, tin } from '../still/a-common.ts'
import { daySheet, easel } from '../still/a-easel.ts'
import { telescope } from '../still/a-field.ts'

const pine = '#dc9552', honey = '#f7b75d'

export function steps(m: Cut, width: number, height: number, depth: number, count: number) {
  for (let i = 1; i < count; i++) {
    const y = height * (1 - i / count), z = (i - .5) * depth
    const p = width / 2, back = z - depth / 2, front = z + depth / 2
    m.panel(oak, 0, (y - .063) / 2, front, width, y - .063)
    m.panel(honey, 0, y - .0315, front, width, .063)
    m.quad(pine, [-p, y, front], [p, y, front], [p, y, back], [-p, y, back])
    for (const x of [-p, p]) m.quad(oak, [x, 0, front], [x, y, front], [x, y, back], [x, 0, back])
  }
}

/** How much larger than the one by the road his easel is here: the canvas is what one is to see from the builder's height, over a pen's fence too (2026-12-28; it was 1.24). */
const large = 1.75
export const canvas: V = [.45, .54 + 1.52 * large, -1.02 + .06 * large]
export function painting(m: Cut) {
  m.at([0, 0, 0], 0, () => daySheet(m, 3), large, 0, -.06)
}

export function studio(m: Cut, col: string) {
  m.box(end, 0, .21, -.26, 4.39, .42, 3.83)
  m.box(oak, 0, .44, -.26, 4.8, .196, 4.1)
  for (let i = 0; i < 10; i++) {
    const z = -2.31 + i * .41
    m.quad(i % 3 === 0 ? pine : '#e4a259', [-2.4, .54, z + .397], [2.4, .54, z + .397], [2.4, .54, z], [-2.4, .54, z])
  }
  m.at([-.42, 0, 1.79], 0, () => steps(m, 1.96, .54, .39, 3))

  // The return to windward. The last boards step down to an elbow rest.
  for (const [x, z, yaw, length, h] of [[0, -2.11, 0, 4.58, 2.24], [-2.27, -.94, PI / 2, 2.26, 1.46]] as const)
    m.at([x, .54, z], yaw, () => {
      m.box(petrol, 0, h / 2, 0, length, h, .095)
      for (let i = 0; i < 5; i++) m.box(col, 0, h * (i + .5) / 5, 0, length, h / 5 - .026, .128)
      m.box(bone, 0, h, 0, length, .114, .211)
      for (const s of sides) m.box(ink, s * (length / 2 - .04), h / 2, 0, .158, h + .18, .195)
    })

  // A length of paint-stained cloth folded over the top board.
  m.at([1.52, 2.844, -2.11], 0, () => {
    m.quad(bone, [-.22, 0, .12], [.22, 0, .12], [.22, 0, -.12], [-.22, 0, -.12])
    for (const s of sides) m.quad(bone, [-.22, 0, s * .12], [.22, 0, s * .12], [.2, -.67, s * .14], [-.23, -.57, s * .14])
    for (const [x, y, color] of [[-.147, -.372, petrol], [.02, -.496, scarlet], [.1, -.2, honey]] as const)
      m.panel(color, x, y, .144, .118, .143)
  })
  m.at([.45, .54, -1.02], 0, () => easel(m), large)
  m.at([-1.72, .54, -1.35], .4, () => {
    // The stool has become a table.
    for (const i of [0, 1, 2]) {
      const [x, z] = arc(i, 3)
      m.beam(end, [.34 * x, 0, .34 * z], [.2 * x, .61, .2 * z], .097)
    }
    m.post('#ed7236', 0, .625, 0, .39, .104, .384, 9)
    for (const [x, z, h, color] of [[-.16, -.03, .3, petrol], [.13, .09, .21, scarlet]] as const) {
      m.lathe((_, j) => [color, bone, tin][j]!, [[.677, .113, .113, x, z], [.64 + h, .14, .14, x, z],
        [.68 + h, .112, .112, x, z], [.727 + h, .106, .106, x, z]], 6, false)
      m.disc(color, x, .724 + h, z, .104, .104, 6)
    }
  })
}

const rise = 1.1, r = 2.48
/** Across the deck: whichever of its two sides that face the builder is the front, the tube lies along the page and not away over it. */
export const aim = PI / 2, pier: V = [0, rise + 1.966, -.4]
export function tube(m: Cut) {
  // The long half of it (the builder's hand, 2026-12-28: "the tube is what one must see, brass and long, against the grass").
  m.at([0, 0, 0], aim, () => m.at([0, 0, 0], 0, () => m.at([0, .03, 2.25], 0, () => {
    m.lathe((_, j) => [brass, gold, ink, brass, brass, ink][j]!, [[-1.3, .27, .27], [-.55, .3, .3], [-.42, .355, .355], [-.3, .33, .33], [.62, .38, .38], [.74, .47, .47], [1.24, .5, .5]], 9, false)
    m.disc('#8fd9dc', 0, 1.16, 0, .47, .47, 9)
  }, 1, 0, PI / 2), 1, 0, -.36))
  // Knurled focus knob below the drawtube, and a small sight along the top.
  m.at([0, 0, 0], aim, () => {
    m.at([0, 0, 0], 0, () => {
      m.box(ink, 0, -.142, -1.073, .38, .137, .144)
      for (const s of sides) m.at([s * .214, -.142, -1.073], 0, () => {
        m.post(brass, 0, 0, 0, .11, .076, .11, 8)
      }, 1, PI / 2)
      m.box(tar, 0, .328, .55, .092, .154, .229)
      m.box(honey, 0, .405, .55, .149, .125, .75)
    }, 1, 0, -.36)
  })
  m.at([0, 0, 0], aim - 1.34, () => telescope(m), [1.92, 2.21, 2.21])
}

export function observatory(m: Cut, col: string) {
  m.at([0, 0, -.4], 0, () => {
    m.at([0, 0, 0], PI / 8, () => {
      m.lathe((_, j) => [ink, col, ink, honey][j]!, [[0, r, r], [.19, r, r], [.82, r, r],
        [.89, 2.58, 2.58], [rise, 2.58, 2.58]], 8)
      m.disc(pine, 0, rise + .006, 0, 2.25, 2.25, 8)
    })
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4
      m.at([0, rise, 0], a, () => {
        const z = r * Math.cos(PI / 8), x = r * Math.sin(PI / 8)
        m.box(ink, x, .47, z, .128, 1.03, .128)
        m.box(brass, x, 1.02, z, .176, .128, .176)
        if (i) {
          m.box(bone, 0, .933, z, x * 2, .111, .125)
          m.box(ink, 0, .4, z, x * 2, .077, .097)
        } else m.at([0, -rise, 2.32], 0, () => steps(m, 1.67, rise, .24, 6))
        const tip: V = [0, .016, i % 2 ? 1.16 : 1.95]
        m.tri(bone, [-.25, .016, .45], [0, .016, .38], tip)
        m.tri(ink, [0, .016, .38], [.25, .016, .45], tip)
      })
    }

    // A cast column and setting circle, two cheeks of the fork behind the axle.
    m.at([0, rise, 0], aim, () => {
      m.lathe((_, j) => [tar, col, ink, ink, brass, tar][j]!, [[0, .6, .6], [.138, .6, .6], [.27, .342, .342],
        [.42, .258, .258], [1.39, .174, .174], [1.45, .32, .32], [1.53, .32, .32]], 8)
      for (let i = 0; i < 8; i++) m.at([0, 1.488, 0], (i + .5) * PI / 4, () => {
        m.panel(bone, 0, 0, .298, .026, .061)
        for (const s of sides) m.panel(bone, s * .08, 0, .298, .018, .035)
      })
      for (const s of sides) {
        m.box(ink, s * .29, 1.71, 0, .125, .63, .18)
        m.at([s * .295, 1.966, 0], 0, () => m.post(gold, 0, 0, 0, .114, .178, .114, 7), 1, PI / 2)
      }
    })
  })
}
