import type { WayIn } from '../../../../core/data/waysIn.ts'
import { Cut, PI, tile, type V } from '../ink.ts'
import { K, keepersOnly } from '../keeper.ts'
import { lamp, shine, sides } from './a-common.ts'

type Point = [number, number]
const boards: Record<WayIn, [string, string, Point[]]> = {
  feed: ['#41241b', '#ffbd3e', [[-1.5, 1], [.53, 1], [1.5, .04], [1.5, -1], [.48, -1], [-1.5, -.2]]],
  nest: ['#902825', '#ffe3ab', [[-1.5, .05], [-1.35, .48], [-.72, .88], [0, 1], [.72, .88], [1.35, .48], [1.5, .05], [1.24, -.64], [.65, -.95], [-.65, -.95], [-1.24, -.64]]],
  nets: ['#143851', '#8ce3e6', [[-1.5, 1], [1.5, 1], [1.5, -.31], [0, -1.26], [-1.5, -.31]]],
  cable: ['#2c1844', '#cbff70', [[-1.5, 1], [-1.12, 1], [0, .76], [1.12, 1], [1.5, 1], [1.5, -.42], [.98, -1.09], [.44, -1.09], [0, -.88], [-.44, -1.09], [-.98, -1.09], [-1.5, -.42]]],
}

function picture(m: Cut, way: WayIn, face: string, ink: string) {
  const poly = (col: string, z: number, ...points: Point[]) => {
    const v = (i: number): V => [...points[i]!, z]
    for (let i = 2; i < points.length; i++) m.tri(col, v(0), v(i - 1), v(i))
  }
  const stroke = (a: Point, b: Point, w: number, z = .02, col = ink) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], r = .5 * w / Math.hypot(dx, dy)
    const edge = ([x, y]: Point, s: number): Point => [x + s * r * dy, y - s * r * dx]
    poly(col, z, edge(a, 1), edge(a, -1), edge(b, -1), edge(b, 1))
  }
  if (way === 'feed') {
    // A cinched flour sack listing downhill, its double stripe and three escaping grains.
    stroke([-1.29, -.055], [1.19, -.82], .126)
    // The chute ends in a heap of what came down it. No arrow stands on any of the boards: nothing of the night points him his way (the owner's).
    poly(ink, .021, [.7, -.9], [1.36, -.9], [1.24, -.7], [1.06, -.58], [.86, -.68])
    poly(ink, .024, [-.96, .12], [-.9, .36], [-.64, .61], [-.4, .53], [-.25, .17], [-.29, -.02], [-.39, -.09], [-.88, .045])
    poly(ink, .025, [-.64, .63], [-.72, .824], [-.28, .78], [-.41, .56])
    stroke([-.69, .605], [-.37, .52], .046, .032, face)
    stroke([-.937, .282], [-.282, .101], .062, .033, face)
    stroke([-.941, .21], [-.277, .024], .024, .034, face)
    for (let k = 0; k < 3; k++) {
      const x = -.056 + .205 * k, y = .065 - k * .082
      stroke([x, y], [x + .117, y - .033], .078)
    }
  } else if (way === 'nest') {
    poly(ink, .02, [-.354, -.09], [-.3, .153], [-.165, .35], [0, .435], [.165, .35], [.3, .153], [.354, -.09], [.29, -.293], [.15, -.394], [0, -.42], [-.15, -.394], [-.29, -.293])
    for (const s of sides) {
      stroke([1.11 * s, -.016], [.5 * s, -.55], .127)
      stroke([1.09 * s, -.305], [.22 * s, -.69], .111, .025)
      stroke([.84 * s, -.6], [-.28 * s, -.47], .088, s < 0 ? .03 : .035)
    }
    stroke([-.22, -.69], [.22, -.69], .112)
  } else if (way === 'cable') {
    // One passenger, high over the notch between two ridges.
    stroke([-1.32, .31], [1.32, .72], .11)
    stroke([-.179, .487], [.179, .543], .196, .023)
    stroke([0, .51], [0, .22], .122, .026)
    poly(ink, .029, [-.57, .099], [-.41, .26], [.41, .26], [.57, .099], [.57, -.364], [.428, -.516], [-.428, -.516], [-.57, -.364])
    poly(face, .032, [-.449, -.236], [-.449, .061], [-.368, .14], [.368, .14], [.449, .061], [.449, -.236])
    poly(ink, .035, [-.186, -.251], [-.144, -.168], [-.054, -.126], [.054, -.126], [.144, -.168], [.186, -.251])
    poly(ink, .036, [-.099, .033], [-.04, .086], [.04, .086], [.099, .033], [.099, -.033], [.04, -.085], [-.04, -.085], [-.099, -.033])
    stroke([-.466, -.346], [.466, -.346], .05, .033, face)
    for (const s of sides) {
      poly(ink, .02, [.434 * s, -.836], [1.062 * s, .054], [1.314 * s, -.235], [1.314 * s, -.334], [.912 * s, -.836])
      poly(face, .024, [.722 * s, -.676], [1.06 * s, -.134], [.959 * s, -.411])
      const x = s * .104, y = .515 + s * .016
      poly(face, .027, [x - .043, y], [x - .022, y + .039], [x + .022, y + .039], [x + .043, y], [x + .022, y - .039], [x - .022, y - .039])
    }
  } else {
    // A swept wing caught across two diamonds. Scalloped membrane under the long finger.
    for (const s of sides) for (let i = 0; i < 5; i++)
      stroke([s * (-1.28 + .445 * i), .756], [s * (-.5 + .445 * i), -.14], .055, s > 0 ? .014 : .019)
    for (const [z, col, f] of [[.025, face, 1.15], [.031, ink, 1]] as const) {
      const p = (x: number, y: number): Point => [x * f, .25 + (y - .25) * f]
      // The wrist at the crown and two taut arcs cut out of the trailing edge.
      const wrist = p(.254, .641)
      poly(col, z, wrist, p(-.477, .502), p(-1.18, .056), p(-.514, .22))
      poly(col, z, wrist, p(-.514, .22), p(-.261, .136), p(-.087, -.029))
      poly(col, z, wrist, p(-.087, -.029), p(.047, -.272), p(.218, -.031))
      poly(col, z, wrist, p(.218, -.031), p(.429, .016), p(.706, -.007))
      poly(col, z, wrist, p(.706, -.007), p(1.09, -.201), p(.734, .252))
    }
    poly(face, .037, [.244, .56], [-.101, -.082], [-.24, -.075])
    poly(face, .037, [.284, .522], [.487, -.055], [.605, -.07])
    stroke([-.777, .167], [-.658, .47], .059, .039, face)
  }
}

export function badge(m: Cut, way: WayIn, double = false) {
  const [face, ink, shape] = boards[way]
  const prev = m.surface
  for (let i = 0; i < shape.length; i++) {
    const a = shape[i]!, b = shape[(i + 1) % shape.length]!
    m.quad(K.iron, [...a, -.06], [...b, -.06], [...b, .06], [...a, .06])
  }
  for (const s of double ? sides : [1]) m.at([0, 0, .06 * s], s > 0 ? 0 : PI, () => {
    m.surface = tile.interlock
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i]!, b = shape[(i + 1) % shape.length]!
      const u: V = [a[0] * .937, a[1] * .914, 0], v: V = [b[0] * .937, b[1] * .914, 0]
      m.tri(face, [0, 0, 0], u, v)
      m.quad(ink, u, v, [...b, 0], [...a, 0])
    }
    picture(m, way, face, ink)
    m.surface = prev
  }, way === 'feed' ? [s, 1, 1] : 1)
}

/**
 * The owner's words, as they stand at the keepers' huts (keeper.ts KEEPERS_ONLY), under the picture of a way down where one stands before it: as large as there, on both faces of a board about `y`, `z`. The coordinating session, 2027-01-01: of four
 * players one went by the nest for 1,064 seconds and one never took it, for the picture alone says nothing of a way down.
 */
function words(m: Cut, y: number, z: number, size = 1, /** Half its thickness: clear of what it hangs on. */ half = .04) {
  const [w, h] = [3 * size, 1.02 * size]
  m.box(K.soot, 0, y, z, w + .1, h + .1, 2 * half)
  for (const s of sides) m.at([0, 0, z], s > 0 ? 0 : PI, () => keepersOnly(m, 0, y, half + .01, w, h))
}
/** `at`: it stands at the way itself (the foot of the cable's stair), drawn so large in the night. */
export function sign(m: Cut, way: WayIn, at?: number) {
  if (at !== undefined) words(m, 1.42, 0, 1 / at, .1)
  m.at([0, 3.6, 0], 0, () => badge(m, way, true))
  for (const s of sides) {
    m.box(way === 'feed' ? K.rust : K.iron, s * 1.056, 1.984, 0, .125, 3.232, .11)
    m.box(K.iron, s * 1.056, .25, 0, .21, .5, .22)
    m.box(boards[way][1], s * 1.056, 2.28, 0, .144, .13, .132)
    // Bands that give a light back all the way down its posts: from the gate it hung in the sky by itself (seen on the page, 2026-12-27; far-8, 400).
    shine(m, () => { for (const y of [.62, 1.12, 1.62]) m.box(boards[way][1], s * 1.056, y, 0, .15, .17, .14) })
    m.box(K.iron, 0, 2.22, s * .34, .08, .08, .68)
    m.box(K.soot, 0, 2.277, s * .66, .67, .123, .22)
    shine(m, () => m.box(boards[way][1], 0, 2.35, s * .66, .56, .033, .146))
  }
  m.box(K.iron, 0, 2.17, 0, 2.3, .14, .115)
}

/**
 * 485 (playtest far-10, 2026-12-27: 80 seconds in the pen, three times round the grating "under the only lamp", which it took for "a row of chairs and a desk"): the last of the way's boards
 * stands over its mouth, a lantern on two posts behind the lid with the same picture on each of its four sides, so that whoever has read the boards knows it from wherever he comes.
 */
const PANE = { wide: .5, half: .8, deep: .5, back: -.98 } as const
export function lantern(m: Cut, way: WayIn) {
  const [face, ink, shape] = boards[way], low = Math.min(...shape.map(([, y]) => y)), y = 2.24 - low * PANE.wide, top = y + PANE.wide
  const pane = (at: V, turn: number, k: number) => m.at(at, turn, () => shine(m, () => {
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i]!, b = shape[(i + 1) % shape.length]!, u: V = [a[0] * .93, a[1] * .9, 0], v: V = [b[0] * .93, b[1] * .9, 0]
      m.tri(face, [0, 0, 0], u, v)
      m.quad(ink, u, v, [...b, 0], [...a, 0])
    }
    picture(m, way, face, ink)
  }), [k, PANE.wide, PANE.wide])
  for (const s of sides) {
    pane([0, y, PANE.back + s * PANE.deep], s > 0 ? 0 : PI, PANE.wide)
    pane([s * PANE.half, y, PANE.back], s * PI / 2, PANE.deep / 1.5)
    m.box(K.iron, s * PANE.half, top / 2, PANE.back, .09, top, .11)
    // A band that gives a light back, as on the boards' posts.
    shine(m, () => m.box(ink, s * PANE.half, 1.72, PANE.back, .115, .15, .135))
  }
  m.box(K.iron, 0, top + .04, PANE.back, 2 * PANE.half + .2, .09, 2 * PANE.deep + .16)
  words(m, 1.66, PANE.back + PANE.deep + .1)
}
/** It lights the lid, whose hands are at it, and the ground about it. */
export const lanternLamp = (way: WayIn) => lamp(0, 2.02, .1, way === 'nets' ? 'cold' : 'ember', way === 'nets' ? 1.2 : 2.3)

export const signLamps =(way: WayIn) => sides.map(s => lamp(0, 2.52, .82 * s, way === 'nets' ? 'cold' : 'ember', 1.6))
