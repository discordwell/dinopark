import { Cut, define, instance, tile, type V } from '../kit.ts'
import { nightCoat } from '../living.ts'

const deep = '#08070a', earth = '#302521', ridge = '#867661', wet = '#839da6'

// Keep three clear forks in the newest tracks. Older, smaller ones go
// underneath, with a toe or a heel obliterated by the next foot.
function stamp(m: Cut, big: boolean, fresh: boolean) {
  const p = (x: number, z: number, h = 0): V => [x, h, z]
  m.quad(deep, p(-.093, -.47), p(-.219, -.322), p(.209, -.322), p(.083, -.49))
  m.quad(deep, p(-.219, -.322), p(-.178, -.147), p(.165, -.147), p(.209, -.322))
  for (const s of [-1, 0, 1]) {
    const x = s * .113, reach = s ? .468 + s * .025 : .76
    const spread = s * (big ? .36 : .4), width = big ? .112 : .096
    const toe = (along: number, side: number, h = .002): V =>
      p(x + spread * along + width * side * (s ? .8 : 1), -.26 + reach * along - s * width * side * .64, h)
    m.quad(deep, toe(0, -.69), toe(.52, -1), toe(.52, 1), toe(0, .69))
    m.quad(deep, toe(.52, -1), toe(.75, -.68), toe(.75, .68), toe(.52, 1))
    m.tri(deep, toe(.75, -.68), toe(1, 0), toe(.75, .68))
    // A slice of turned mud, tapering into the claw slit.
    const edge = s === 1 ? -1 : 1
    m.tri(ridge, toe(.31, .88 * edge), toe(.89, .32 * edge), toe(.53, 1.6 * edge, .012))
  }
  m.tri(earth, p(.114, -.452), p(.22, -.315), p(.291, -.525, .009))
  m.tri(ridge, p(-.083, -.47), p(-.216, -.326), p(-.252, -.485, .013))
  if (fresh) {
    m.tri('#374747', p(-.139, -.362, .004), p(.035, -.26, .004), p(.121, -.341, .004))
    m.tri(wet, p(-.122, -.353, .006), p(.083, -.314, .006), p(.05, -.367, .006))
  }
}

// Each row gives x, z and a small turn. The last three are the large
// tracks. Stagger both ends across the 30 cm shared with the next piece.
type Step = [x: number, z: number, turn: number]
const trails: Step[][] = [
  [[-.69, -.59, .12], [.38, -.81, -.16], [-.17, .15, -.11], [.59, .78, .08],
   [-.16, -.68, -.09], [.4, -.061, .16], [-.33, .69, -.13]],
  [[.7, -.72, -.11], [.16, -.3, .23], [-.67, .36, -.22], [.42, .59, -.09],
   [.05, -.73, .13], [-.38, -.1, -.2], [.12, .72, .08]],
  [[-.26, -.87, .21], [.68, .04, .1], [-.09, .48, -.14], [-.67, .8, -.07],
   [.33, -.59, -.16], [-.38, -.27, .1], [.19, .65, .22]],
  [[-.69, -.33, .15], [.18, -.74, -.09], [.69, .45, .12], [.045, .9, -.17],
   [-.27, -.68, .2], [.37, .014, -.18], [-.4, .54, -.08]],
]

function slip(m: Cut, x: number, z: number, length: number, drift: number) {
  for (const i of [-1, 0, 1]) {
    const a = x + i * .104, b = a + drift + i * .019
    const end = z + length * (i === 0 ? 1 : .84 - i * .067)
    const point: V = [b, .004, end]
    const back: V = [a, .004, z + .08 * Math.abs(i)]
    const side: V = [a + drift * .48 + .033, .004, z + length * .45]
    m.quad(earth, back, [side[0] - .068, .004, side[2]], point, side)
    m.tri(i === 0 ? wet : ridge, side, point, [side[0] + .029, .012, side[2] - .142])
  }
}

function clod(m: Cut, x: number, z: number, w: number) {
  const a: V = [x - w, .003, z], b: V = [x + w, .003, z + w * .42]
  const c: V = [x + .3 * w, .003, z - 1.82 * w], peak: V = [x - .39 * w, .038, z - .44 * w]
  m.tri(earth, a, b, peak)
  m.tri(deep, b, c, peak)
  m.tri('#655345', c, a, peak)
}

export default define('prop.trodden', (press, variant) => {
  const m = new Cut(press), kind = ((variant % 4) + 4) % 4
  const hand = kind % 2 ? -1 : 1
  slip(m, hand * .564, -1.19, 1.16, -.065 * hand)
  slip(m, -hand * .646, -.19 + .08 * kind, 1.36 - .08 * kind, .091 * hand)
  trails[kind]!.forEach(([x, z, turn], i) => {
    const big = i >= 4
    m.at([x, .008 + i * .0027, z], turn, () => stamp(m, big, big || i === kind), big ? .94 : .53)
    const side = x > 0 ? 1 : -1
    clod(m, x + side * (big ? .464 : .219), z - (big ? .31 : .181), big ? .074 : .045)
  })
  const still = m.finish(false)
  if (press.night) nightCoat(still, tile.spoor)
  return instance(still)
})
