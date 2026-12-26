import { Cut, define, instance, tile, type V } from '../kit.ts'
import { nightCoat } from '../living.ts'

const deep = '#0b090d', earth = '#39302b', ridge = '#988774', wet = '#9cb1ba'

// Keep three clear forks in the newest tracks. Older, smaller ones go
// underneath, with a toe or a heel obliterated by the next foot.
function stamp(m: Cut, big: boolean, fresh: boolean, hand: number) {
  const p = (x: number, z: number, h = 0): V => [hand * x, h, z]
  m.wash(earth, deep, p(.057, -.47), p(-.102, -.494), p(-.184, -.351), p(.169, -.351))
  m.quad(deep, p(-.184, -.351), p(-.148, -.044), p(.123, -.044), p(.169, -.351))
  for (const s of [-1, 0, 1]) {
    const x = s * .108, reach = s ? .399 + s * .028 : .67
    const spread = s * (big ? .372 : .39), width = s ? .077 : .097
    const toe = (t: number, u: number, h = .002): V =>
      p(x + spread * t + width * u, -.17 + reach * t - s * width * u * .85, h)
    const tip = toe(1, s ? -.31 * s : .19)
    if (big) {
      // A waist, a knuckle, then a much narrower raking cut.
      m.quad(deep, toe(0, -1.1), toe(.4, -.74), toe(.4, .64), toe(0, 1.1))
      m.wash(earth, deep, toe(.4, -.74), toe(.59, -.97), toe(.55, .99), toe(.4, .64))
      m.wash(deep, earth, toe(.55, .99), toe(.59, -.97), toe(.69, -.54), toe(.67, .64))
      m.tri(deep, toe(.68, -.48), tip, toe(.66, .4))
      m.tri('#6c6051', toe(.36, -.73, .006), toe(.58, -.83, .006), toe(.69, -1.33, .006))
      m.tri(ridge, toe(.66, .4), tip, toe(.69, 1.1, .01))
    } else {
      m.quad(deep, toe(0, -1.13), toe(.62, -.92), toe(.64, .83), toe(0, 1.04))
      m.tri(deep, toe(.62, -.92), tip, toe(.64, .83))
    }
    if (s !== 1) m.tri(ridge, toe(.2, .72), toe(.57, .94), toe(.32, 1.5, .013))
  }
  m.tri(ridge, p(-.094, -.498), p(-.184, -.351), p(-.245, -.461, .013))
  if (big) {
    m.tri('#514337', p(.02, -.47), p(.17, -.351), p(.163, -.488, .008))
    m.tri('#736656', p(.163, -.488, .008), p(.17, -.351), p(.241, -.427))
    m.wash('#36474b', deep, p(-.116, -.257, .004), p(.097, -.318, .004), p(.05, -.401, .004), p(-.145, -.358, .004))
    m.tri(wet, p(-.118, -.314, .006), p(-.091, -.259, .006), p(.073, -.317, .006))
  } else if (fresh) {
    m.tri(wet, p(.02, -.409, .006), p(.117, -.33, .006), p(.092, -.235, .006))
  }
}

// Each row gives x, z and a small turn. The last three are the large
// tracks. Stagger both ends across the 30 cm shared with the next piece.
type Step = [x: number, z: number, turn: number]
const trails: Step[][] = [
  [[-.727, -.77, .12], [.38, -.81, -.16], [-.17, .19, -.11], [.59, .78, .08],
   [-.098, -.66, -.09], [.4, -.018, .16], [-.33, .69, -.13]],
  [[.7, -.72, -.11], [.312, -.052, .23], [-.67, .36, -.22], [.42, .59, -.09],
   [.05, -.696, .13], [-.38, -.1, -.2], [.12, .72, .08]],
  [[-.384, -.87, .21], [.68, .04, .1], [-.487, .387, -.14], [-.67, .8, -.07],
   [.33, -.59, -.16], [-.38, -.211, .1], [.19, .65, .22]],
  [[-.69, -.43, .15], [.594, -.745, -.09], [.69, .45, .12], [.045, .9, -.17],
   [-.196, -.68, .2], [.37, .014, -.18], [-.4, .54, -.08]],
]

function slip(m: Cut, x: number, z: number, length: number, drift: number) {
  for (const i of [-1, 0, 1]) {
    const a = x + i * .104, b = a + drift + i * .019
    const end = z + length * (i === 0 ? 1 : .84 - i * .067)
    const point: V = [b, .004, end]
    const back: V = [a, .004, z + .08 * Math.abs(i)]
    const side: V = [a + drift * .48 + .033, .004, z + length * .45]
    m.quad(deep, back, [side[0] - .068, .004, side[2]], point, side)
    m.tri(i === 0 ? wet : ridge, side, point, [side[0] + .042, .017, side[2] - .142])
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
  slip(m, hand * .718, -1.19, 1.28, -.065 * hand)
  slip(m, -hand * .789, -.34 + .08 * kind, 1.51 - .08 * kind, .091 * hand)
  trails[kind]!.forEach(([x, z, turn], i) => {
    const big = i >= 4
    m.at([x, .008 + i * .0027, z], turn, () => {
      stamp(m, big, i === kind, i % 2 ? hand : -hand)
    }, big ? .94 : .53)
    if (big) {
      const side = x > 0 ? 1 : -1
      clod(m, x + side * .423, z - .351, i === 5 ? .054 : .072)
      clod(m, x + side * .521, z - (i === 6 ? .492 : .402), .036)
    }
  })
  const still = m.finish(false)
  if (press.night) nightCoat(still, tile.spoor)
  return instance(still)
})
