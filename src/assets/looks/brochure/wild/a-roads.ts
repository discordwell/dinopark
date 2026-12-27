/** R437, R445: what an animal has done to a road of the paper's that nobody goes tonight. Each lies across it, its front +Z to whoever stands at the junction. */
import { WILD_PLACES } from '../../../../core/data/wild.ts'
import { type Cut, PI, tile, type V } from '../ink.ts'
import { black, chalk, gold, held, iron, navy, oval, type Rand, red, sides, sky, tar, teal, tin } from './a-common.ts'
import { axle } from './a-wrecks.ts'

/** One claw's way through a sheet that faces +Z: black where it went in, the metal bright and curled up along both lips. */
function gash(m: Cut, a: [number, number], b: [number, number], z: number, wide: number, r: Rand) {
  const n = 5, [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dy), [px, py] = [-dy / l, dx / l]
  const row = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, w = wide * Math.sin(PI * Math.min(1, .12 + t * .94)) * (.8 + .4 * r()), wander = .07 * (r() - .5)
    const x = a[0] + dx * t + px * wander, y = a[1] + dy * t + py * wander
    return { at: (s: number, out: number): V => [x + px * w * s, y + py * w * s, z + out] }
  })
  for (let i = 0; i < n; i++) {
    const [p, q] = [row[i]!, row[i + 1]!]
    m.surface = held
    m.quad(black, p.at(-1, .012), q.at(-1, .012), q.at(1, .012), p.at(1, .012))
    for (const s of sides) {
      const lip = .06 + .08 * r()
      m.quad(s > 0 ? '#dfe6dc' : tin, p.at(s, .014), q.at(s, .014), q.at(s * 1.45, lip), p.at(s * 1.45, .04 + .07 * r()))
    }
  }
}

/** The guests' shuttle over on its side, its roof to the junction, and four claws have gone through that from end to end. */
export function bus(m: Cut, r: Rand) {
  const roof = 1.16, high = 2.34
  m.surface = held
  m.box(chalk, 0, high / 2 + .04, -.04, 8.32, high, 2.3)
  m.box(teal, 0, .2, .2, 8.4, .34, 2.06)
  m.box(teal, 0, high - .1, .2, 8.4, .3, 2.06)
  m.box(tar, 0, high / 2, -1.24, 8.1, high * .82, .22)
  // Its roof: ribs, a hatch, the vents, and the number it is known by from a tower.
  m.panel('#e6dcb6', 0, 1.21, roof - .04, 8.2, 2.06)
  for (let i = 0; i < 8; i++) m.box('#c9bd94', -3.72 + i * 1.063, 1.21, roof, .09, 2.12, .09)
  m.box('#b9b08c', -2.66, 1.24, roof + .06, .82, .86, .16)
  m.panel(iron, -2.66, 1.24, roof + .15, .62, .66)
  for (const y of [.62, 1.78]) m.box(tin, 3.18, y, roof + .07, .5, .36, .2)
  m.panel(gold, 0, .31, roof + .055, 8.24, .2)
  m.panel(gold, 0, 2.1, roof + .055, 8.24, .2)
  // The claws: side by side, not quite straight, the third the deepest.
  for (let i = 0; i < 4; i++) gash(m, [-2.02 + i * .17 + .12 * r(), 1.3 + i * .25], [1.3 + i * .2 + .4 * r(), .34 + i * .27 + .08 * r()], roof + .06, [.075, .115, .14, .09][i]!, r)
  // A second blow took the roof's edge off the frame.
  for (let i = 0; i < 3; i++) gash(m, [-3.98 + i * .2, 1.98 - i * .28], [-3.2 + i * .16, 1.42 - i * .3], roof + .06, .055, r)
  // The side that is up now: its windows, most of them out, one hanging by its rubber.
  for (let i = 0; i < 6; i++) {
    const x = -3.24 + i * 1.18
    m.surface = held
    m.box(navy, x, high + .05, .3, .98, .06, .92)
    m.box('#c9bd94', x + .59, high + .08, .3, .1, .1, 1)
    if (i === 1 || i === 4) { m.surface = tile.interlock; m.box('#7fa3a0', x, high + .1, .3, .9, .02, .84); m.surface = held }
  }
  m.at([.32, high + .1, -.12], 0, () => { m.box(iron, 0, .42, 0, 1.02, .84, .05); m.box('#6d8a86', 0, .44, .03, .78, .6, .02) }, 1, 0, -.5)
  // Its door, torn half off, sticks up over it: what one sees of it against the sky.
  m.at([3.02, high, .1], .2, () => { m.surface = tile.wicket; m.box(sky, 0, .62, 0, .94, 1.24, .09); m.beam(sky, [-.4, 1.1, 0], [.5, 1.42, .1], .07) }, 1, .34, -.12)
  m.surface = held
  for (const x of [-2.55, 2.42]) m.at([0, .02, -.8], 0, () => axle(m, x))
  // Its front, at +X: the glass gone white round one hole, one lamp still burning into the mud.
  m.at([4.17, 0, 0], PI / 2, () => {
    m.surface = held
    m.panel(chalk, .04, high / 2, .01, 2.24, high)
    m.panel(navy, -.36, high / 2, .02, 1.12, high * .86)
    for (let k = 0; k < 7; k++) { const a = k * .9 + r() * .5, l = .36 + .34 * r(); m.beam('#b9ccc6', [-.36, 1.38, .035], [-.36 + Math.cos(a) * l * .7, 1.38 + Math.sin(a) * l, .035], .018) }
    oval(m, black, -.36, 1.38, .04, .13, .17)
    m.box(iron, .86, high / 2, .09, .3, high * .96, .2)
    for (const y of [.42, high - .4]) { m.surface = held; oval(m, tin, .5, y, .03, .19, .19) }
  })
  m.at([...WILD_PLACES.bus.lamp!.at], 1.3, () => { m.surface = held; m.box(tar, 0, 0, -.08, .4, .4, .2); m.surface = tile.interlock; oval(m, '#ffda89', 0, 0, .03, .16, .16) })
  // What fell out of it.
  m.surface = held
  for (const [x, z, ink] of [[-1.9, 1.95, red], [.6, 2.2, teal], [2.3, 1.8, '#b98c4a']] as const) m.at([x + .2 * r(), .16, z], r() * 3, () => { m.box(ink, 0, 0, 0, .52, .32, .34); m.beam(tar, [-.14, .16, 0], [.14, .16, 0], .05) })
}

/** A length of the reserve's own wire that something went through and took along: its posts out of the ground with their feet on, the wires in a knot over the whole road. */
export function tangle(m: Cut, r: Rand) {
  // Where each post's foot lies, and where its head has come to.
  const posts: readonly (readonly [V, V])[] = [
    [[-4.7, .02, -.35], [-4.1, 2.15, .2]], [[-3.1, .3, .55], [-1.35, 1.62, -.4]], [[-.9, .16, -.5], [.75, .52, .72]], [[1.5, .12, .5], [1.05, 2.02, -.1]], [[3.35, .34, -.45], [2.05, 1.28, .5]], [[4.75, .02, .15], [4.4, 2.2, -.25]],
  ]
  for (const [i, [a, b]] of posts.entries()) {
    m.surface = held
    m.beam(i % 2 ? '#7b8a84' : '#8c9992', a, b, .13)
    // The lump of concrete it stood in, earth still on it.
    if (i > 0 && i < posts.length - 1) { m.at([a[0], a[1] + .06, a[2]], r() * 3, () => { m.post('#8b877a', 0, 0, 0, .3, .5, .24, 6); m.post('#4b3f31', 0, -.2, 0, .36, .22, .2, 6) }, 1, (r() - .5) * 1.6, (r() - .5) * 1.2) }
    m.surface = tile.wicket
    const up = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    if (b[1] > 1.9) m.beam(sky, up(.82), up(1.12), .15)
  }
  // The wires, from post to post at their old heights, slack or pulled bright, and what is loose of them.
  const at = (i: number, t: number): V => { const [a, b] = posts[i]!; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }
  m.surface = held
  for (let i = 0; i + 1 < posts.length; i++) for (const t of [.24, .5, .74, .96]) {
    const [p, q] = [at(i, t), at(i + 1, t * (.72 + .28 * r()))], sag = .1 + .34 * r(), mid: V = [(p[0] + q[0]) / 2 + .2 * (r() - .5), Math.max(.05, (p[1] + q[1]) / 2 - sag), (p[2] + q[2]) / 2 + .5 * (r() - .5)]
    m.beam('#aab8b2', p, mid, .035)
    m.beam('#97a59f', mid, q, .035)
  }
  for (let k = 0; k < 5; k++) {
    // A coil that sprang back when it broke.
    const [x, z, s] = [-3.6 + k * 1.75 + .5 * r(), .5 * (r() - .5) + .4, .3 + .26 * r()]
    let last: V = [x + s, .1, z]
    for (let j = 1; j <= 7; j++) { const a = j * .95, next: V = [x + Math.cos(a) * s * (1 - j * .03), .12 + j * .09, z + Math.sin(a) * s]; m.beam('#b7c4bd', last, next, .03); last = next }
  }
  // Its plates, that give a light back: one hangs, one is trodden flat.
  for (const [p, roll] of [[[-3.92, 1.42, .34], .5], [[1.24, 1.36, .22], -.9], [[2.95, .5, .75], 2.2]] as const) m.at([...p] as V, .1, () => {
    m.surface = held
    m.tri(tar, [-.4, -.27, 0], [.4, -.27, 0], [0, .42, 0])
    m.surface = tile.lit
    m.tri('#ffcc4c', [-.33, -.22, .012], [.33, -.22, .012], [0, .34, .012])
    m.surface = held
    m.tri(black, [-.05, -.15, .02], [.07, -.15, .02], [.02, .16, .02])
  }, 1, roll)
  // Bark and branch it brought with it, and the ground it tore up.
  m.surface = held
  m.beam('#5a4632', [-2.5, .16, .95], [1.9, .3, .72], .26)
  for (const [x, l, a] of [[-1.7, 1.1, .7], [-.2, 1.4, 2.2], [1.1, .9, .4]] as const) m.beam('#6b553d', [x, .24, .86], [x + Math.cos(a) * l, .24 + Math.sin(a) * l * .8, .86 + .3 * r()], .09)
  for (let k = 0; k < 6; k++) m.at([-4 + k * 1.6 + .5 * r(), .03, -.8 + 1.4 * r()], r() * 3, () => m.post('#4b3f31', 0, .04, 0, .34 + .2 * r(), .16, .12, 5))
}
