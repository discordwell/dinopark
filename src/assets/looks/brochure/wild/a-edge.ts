import { random, tile, type V } from '../ink.ts'
import { black, edge, held, iron, join, sky, stone, tar } from './a-common.ts'
import type { WildHand } from './seam.ts'

/** Below, as far up as his own light goes, pale enough for it to find the beds; over that it is the outline against the sky (looked at on the page from a step off: it was one flat dark thing). */
const shale = ['#8d8d83', '#6c7573', '#7f847f', '#747d7b', '#969083'], lips = '#c2bda9'

export const crag: WildHand['crag'] = (m, long, half, tall, seed) => {
  const r = random(7917 + seed * 341)
  const slope = (r() - .5) * 1.194, bed = 1.223 + .734 * r(), peak = r() * 6
  const row: V[][] = []
  const n = 7, fall = r() * .56 + .2, tilt = (r() - .5) * .393
  for (let i = 0; i <= n; i++) {
    const t = i && i < n ? (i + (r() - .5) * .75) / n : i / n
    const x = (long + .947) * (t - .5), z = half * (.611 + r() * .436)
    const h = tall * (.853 + tilt * (t - .5) + .184 * r() + Math.max(0, 1 - Math.abs(peak - i) * fall) * .28)
    const line = bed + (t - .5) * slope + .259 * r()
    const shift = (r() - .5) * .292, low = .26 + .2 * r() + (t - .5) * slope * .3, mid = .5 * (low + line - .273) + .14 * (r() - .5)
    const cut = .193 + r() * .49
    // Keep the roof of the shadowed seam below the next ledge, even
    // where the low end of one run meets the high end of the next.
    const ledge = Math.max(line + .251, 2.317 + .563 * r())
    const crown = Math.max(ledge + .237, h - .275 - r() * .781)
    row.push([
      [x, -.914, z + .62], [x, low, z + .47], [x, low + .07, z + .25], [x, mid, z + .19], [x, mid + .06, z + .02], [x, line - .273, z], [x, line - .126, z - cut],
      [x, line, z + .035], [x + shift, ledge, z - .168],
      [x + shift, crown, z - .07 + r() * .426], [x + shift, h, z - .331 - r() * .626],
      [x, h - .317, -half], [x, -.814, -half],
    ])
  }
  for (let i = 1; i <= n; i++) {
    const a = row[i - 1]!, b = row[i]!
    m.surface = stone
    const colour = () => shale[Math.floor(r() * shale.length)]!
    join(m, (j) => j === 1 || j === 3 ? lips : j === 5 ? '#b0ad9e' : j === 6 ? '#191f22' : colour(), a.slice(0, 9), b.slice(0, 9))
    m.surface = tile.wicket
    join(m, (j) => j === 1 ? edge : j === 0 && r() > .63 ? black : sky, a.slice(8), b.slice(8))
    if (i === 1 || i === n) {
      const rim = i === 1 ? a : b
      for (let k = 1; k < rim.length - 1; k++) m.tri(sky, rim[12]!, rim[k - 1]!, rim[k]!)
    }
  }
}

export const wire: WildHand['wire'] = (m, long, tall, seed, plate) => {
  const r = random(371 + seed * 91), x = -long * .5, lean = r() * .214 - .107
  const post = (y: number): V => [x + lean * y, y, .076 * y]
  m.surface = tile.wicket
  m.beam(sky, post(-.35), post(tall + .25), .149)
  for (const [j, y] of [.352, .811, 1.278, tall - .106].entries()) {
    const sag = .127 + r() * .187
    const cable: V[] = [[x + lean * y - .049, y, .076 * y], [x * .338, y - sag, .071], [-x * .338, y - sag * .924, .05], [-x + .185, y, .091]]
    m.surface = j === 3 ? tile.wicket : held
    const ink = j === 3 ? edge : '#99a6a3'
    join(m, ink, cable, cable.map(([u, v, w]) => [u, v - .079, w + .019]))
    join(m, ink, cable, cable.map(([u, v, w]) => [u, v - .016, w - .055]))
    m.surface = held
    m.box(iron, ...post(y), .257, .109, .237)
  }
  if (!plate) return
  m.at(post(tall - .514), 0, () => {
    for (const s of [-1, 1]) {
      const z = s * .163
      m.surface = held
      m.tri(tar, [-.523, -.342, z], [0, .52, z], [.523, -.342, z])
      m.surface = tile.lit
      m.tri('#ffcc4c', [-.457, -.292, z * 1.05], [0, .441, z * 1.05], [.457, -.292, z * 1.05])
      m.surface = held
      for (let i = -1; i <= 1; i++) {
        const x = -.031 + i * .137
        m.tri(black, [x - .062, -.194, z * 1.1], [x + .014, -.194, z * 1.1], [x + .085, i === 0 ? .236 : .094, z * 1.1])
      }
    }
  }, 1, lean * -.5)
}
