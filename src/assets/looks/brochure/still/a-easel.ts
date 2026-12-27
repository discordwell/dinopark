import { type Cut, type V } from '../ink.ts'
import { bone, brass, end, join, oak, oval, petrol, rail, scarlet, sides, tar, tin } from './a-common.ts'

export function easel(m: Cut) {
  for (const s of sides) {
    m.beam(oak, [s * .493, .009, .05], [s * .164, 1.694, -.221], .078)
    m.box(tar, s * .493, .053, .043, .092, .106, .094)
  }
  m.beam(end, [0, .018, -.633], [0, 1.596, -.213], .092)
  m.box(end, 0, 1.537, -.1, 1.207, .09, .273)
  m.box(oak, 0, .523, .067, 1.591, .079, .478)
  m.box(end, 0, .533, .301, 1.603, .119, .062)
  for (const s of sides) m.box(brass, s * .411, 1.526, .054, .097, .127, .091)
  m.box(oak, 0, 1.628, -.196, .135, .372, .088)

  m.at([.684, .567, .174], 0, () => {
    m.lathe((_, j) => j === 1 ? petrol : tin, [[0, .09, .09], [.03, .106, .106], [.184, .106, .106], [.22, .114, .114]], 6, false)
    m.disc(tar, 0, .221, 0, .103, .103, 6)
    for (const [x, h, paint] of [[-.055, .406, '#174351'], [.016, .549, scarlet], [.197, .453, bone]] as const) {
      rail(m, oak, [0, .097, 0], [x, h, 0], .037)
      m.beam(paint, [x * .93, h - .025, 0], [x * 1.178, h + .091, .023], .061)
    }
  })
  for (const [x, c] of [[-.516, petrol], [-.364, '#ec592a'], [-.181, '#164550']] as const)
    m.disc(c, x, .569, .127, .079, .103, 5, .21)
}

const blue = '#184658', wash = '#479991', sun = '#f76636', pencil = '#b7a37c'

function paper(m: Cut) {
  const upper: V[] = [[-.565, 0, 0], [-.26, 0, 0], [.163, 0, 0], [.554, 0, 0]]
  const lower: V[] = [[-.565, -.752, 0], [-.26, -.752, 0], [.163, -.752, 0], [.554, -.752, 0]]
  join(m, bone, upper, lower)
  join(m, '#edd9ad', lower, [[-.553, -.863, .103], [-.261, -.888, .044], [.177, -.869, .01], [.537, -.835, .08]])
}

/** The long-necked animal of the picture; `legs`: as somebody who can wait paints them. */
function longneck(m: Cut, x: number, y: number, size: number, z: number, legs = false, ink = blue) {
  m.at([x, y, z], 0, () => {
    m.tri(ink, [-.377, -.026, 0], [-.075, .069, 0], [-.061, -.059, 0])
    oval(m, ink, 0, 0, .001, .178, .117, 10)
    const back: V[] = [[.056, .086, 0], [.155, .184, 0], [.193, .362, 0], [.266, .432, 0]]
    const front: V[] = [[.163, -.026, 0], [.242, .149, 0], [.256, .321, 0], [.291, .364, 0]]
    join(m, ink, back, front)
    oval(m, ink, .301, .391, .002, .077, .049, 7)
    if (legs) for (const [at, long] of [[-.118, .2], [-.05, .18], [.066, .19], [.124, .205]] as const) m.quad(ink, [at - .025, -.05, .001], [at + .025, -.05, .001], [at + .02, -long, .001], [at - .02, -long, .001])
  }, size)
}
const moon = (m: Cut, ink: string) => oval(m, ink, .195, -.277, 0, .227, .225, 14)
const water = (m: Cut) => m.quad(wash, [-.454, -.489, .005], [.486, -.442, .005], [.427, -.598, .005], [-.418, -.564, .005])
/** What the rain made of it. */
function runs(m: Cut) {
  for (const [x, y, len, w, col] of [
    [-.309, -.534, .118, .063, wash], [-.188, -.511, .191, .063, blue], [-.092, -.557, .082, .083, blue],
    [.021, -.49, .204, .083, blue], [.103, -.538, .117, .04, wash], [.166, -.409, .282, .051, sun],
    [.271, -.567, .145, .054, blue], [.427, -.55, .117, .034, wash],
  ] as const) {
    const foot = y - len
    m.quad(col, [x - w / 2, y, .019], [x + w / 2, y, .019], [x + .012, foot, .019], [x - .013, foot, .019])
    if (len > .14) oval(m, col, x, foot, .021, .02, .029, 6)
  }
}
const drawn = (m: Cut, of: () => void) => m.at([-.061, -.019, .006], 0, of)

/** As the night finds it. */
export function sheet(m: Cut) {
  paper(m)
  drawn(m, () => {
    moon(m, sun)
    water(m)
    // The brush hasn't touched the legs. The wash is spilling down into them.
    longneck(m, -.081, -.464, 1, .012)
    longneck(m, .271, -.556, .517, .016)
    runs(m)
  })
}

/**
 * R432: the same picture by day, evening after evening: a moon in pencil; the moon, painted; the water, and the large one begun; the large one; and after the night, as the rain left it with the small one new; and done, on its legs,
 * the runs turned to reeds and their light on the water.
 */
export const EASEL_STAGES = 6
export function daySheet(m: Cut, stage: number) {
  paper(m)
  drawn(m, () => {
    if (stage === 0) { oval(m, pencil, .195, -.277, 0, .227, .225, 14); oval(m, bone, .195, -.277, .003, .213, .211, 14); m.quad(pencil, [-.454, -.484, .005], [.486, -.437, .005], [.486, -.449, .005], [-.454, -.496, .005]); return }
    moon(m, sun)
    if (stage === 1) return
    water(m)
    if (stage === 2) { longneck(m, -.081, -.464, 1, .012, false, pencil); return }
    longneck(m, -.081, -.464, 1, .012, stage === 5)
    if (stage >= 4) longneck(m, .271, -.556, .517, .016, stage === 5)
    if (stage === 4) runs(m)
    if (stage < 5) return
    for (const [x, h, lean] of [[-.42, .2, .02], [-.385, .28, -.015], [-.35, .17, .03], [.4, .22, -.02], [.44, .3, .025]] as const) m.tri(petrol, [x - .012, -.63, .02], [x + .012, -.63, .02], [x + lean, -.63 + h, .02])
    for (const [y, w] of [[-.5, .2], [-.535, .15], [-.57, .09]] as const) m.quad(sun, [.195 - w / 2, y, .009], [.195 + w / 2, y, .009], [.195 + w / 2, y - .014, .009], [.195 - w / 2, y - .014, .009])
    m.quad(scarlet, [.44, -.68, .01], [.49, -.68, .01], [.49, -.7, .01], [.44, -.7, .01])
  })
}
