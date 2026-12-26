import { type Cut, loft, PI, tile, type V } from '../ink.ts'
import { cap, join, oval, type Rand, sides, sky, stone } from './a-common.ts'

const bone = '#eae4c9', sun = '#fff6dc', shade = '#bda77a', moss = '#778348', soil = '#483e2d'

function ribs(m: Cut, r: Rand) {
  // Each costal arch springs a little farther forward than its foot.
  // Keep the bow above the walkable slots between the ten tips.
  for (let i = 0; i < 5; i++) {
    const x = i * .9 - 2.1, rise = 2.61 - .075 * (i - 2) ** 2
    for (const s of sides) m.at([x, 0, 0], 0, () => {
      const knots: [number, number, number, number, number][] = [
        [-.09, .036, 1.33, .079, .102], [.78, -.047, 1.39, .126, .13],
        [1.55, .024, 1.36, .142, .147], [rise - .38, .115, 1.16, .15, .148],
        [rise - .114, .236, .735, .142, .135], [rise, .323, 0, .181, .175],
      ]
      let prev: V[] = []
      for (const [k, [y, u, z, w, d]] of knots.entries()) {
        const a = [0, 0, .12, .57, 1.21, PI / 2][k]!
        const p = (t: number): V => [u, y + t * d * Math.sin(a), z + t * d * Math.cos(a)]
        const ring: V[] = [p(1), [u + w, y, z], p(-1), [u - w, y, z]]
        if (k) {
          const wet = (k === 1 || k === 4) && r() > .52
          join(m, (j) => j === 0 || j === 3 ? wet ? moss : j === 3 ? bone : sun : shade, prev, ring, true)
        }
        prev = ring
      }
    }, [1, 1, s])
  }
  m.at([0, 0, 0], PI / 2, () => loft(m, [
    [-3.35, 1.59, .32, .206], [-1.82, 2.345, .196, .168], [.01, 2.574, .213, .179],
    [1.84, 2.344, .18, .171], [2.67, 2.162, .133, .154],
  ], (_, i) => i === 0 ? moss : bone, 6))
  for (let i = 0; i < 8; i++) {
    const x = -2.312 + i * .616, y = 2.57 - .078 * x * x
    m.surface = tile.wicket
    const top: V = [x - .289, y + .341 + .081 * r(), 0]
    for (const s of sides) {
      m.tri(sky, [x - .24, y, s * .16], top, [x + .12, y, s * .124])
      m.tri(sky, [x + .12, y, s * .124], [x + .12, y, 0], top)
    }
  }
}

function skull(m: Cut) {
  m.surface = stone
  // High rear dome, low squared muzzle, hollow orbits and nasal pits.
  m.at([5.12, 0, 0], PI / 2 - .24, () => {
    loft(m, [[-.58, .134, .47, .253], [.17, .101, .651, .166], [.774, .099, .399, .105]], (_, k) => k === 0 || k === 5 ? soil : shade, 6)
    for (const s of sides) {
      const section = (z: number, y: number, w: number, h: number): V[] => [
        [0, y + h, z], [s * w * .697, y + h * .746, z], [s * w, y, z],
        [s * w * .762, y - h * .678, z], [0, y - h, z],
      ]
      const dome = [section(-.86, .531, .23, .36), section(-.584, .67, .665, .649),
        section(-.008, .661, .721, .584), section(.283, .482, .628, .386), section(.779, .38, .406, .171)]
      cap(m, shade, dome[0]!)
      cap(m, bone, dome[4]!)
      for (let i = 1; i < dome.length; i++) {
        const a = dome[i - 1]!, b = dome[i]!
        for (let k = 0; k < 4; k++) {
          if ((i === 2 && (k === 1 || k === 2)) || (i === 4 && k === 1)) continue
          m.quad(!k && i < 3 ? moss : k > 1 ? shade : bone, a[k]!, a[k + 1]!, b[k + 1]!, b[k]!)
        }
      }
      // Cut the two pits right into the side facets. The dark returns
      // stay behind the pale rim even when seen along the nose.
      const orbit: V[] = [[s * .541, 1.036, -.516], [s * .642, .739, -.492], [s * .661, .506, -.376],
        [s * .667, .493, -.148], [s * .721, .757, -.078], [s * .566, .988, -.185]]
      join(m, bone, [dome[1]![1]!, dome[1]![2]!, dome[1]![3]!, dome[2]![3]!, dome[2]![2]!, dome[2]![1]!], orbit, true)
      for (let j = 0; j < 6; j++) m.tri(j === 2 ? soil : '#332f26', orbit[j]!, orbit[(j + 1) % 6]!, [.334 * s, .736, -.264])
      const nose: V[] = [[s * .467, .669, .349], [s * .563, .531, .383], [s * .422, .444, .662], [s * .398, .527, .571]]
      join(m, bone, [dome[3]![1]!, dome[3]![2]!, dome[4]![2]!, dome[4]![1]!], nose, true)
      cap(m, soil, nose)
    }
  })
}

export function bones(m: Cut, r: Rand) {
  m.surface = stone
  ribs(m, r)
  m.surface = stone
  m.at([-3.4, 0, 0], 0, () => {
    loft(m, [[-1.364, .916, .34, .627], [-.88, .81, .458, .927], [0, 1.061, .41, .572],
      [.892, .812, .444, .92], [1.355, .828, .384, .605]], (_, k) => k === 0 ? moss : bone, 7)
    for (const s of sides) {
      const wing: V[] = [[-.31, .799, s * 1.349], [.35, .78, s * 1.356], [.495, 1.585, s * 1.366],
        [.238, 1.849, s * 1.314], [-.63, 1.997, s * 1.412], [-.458, 1.329, s * 1.421]]
      const back: V[] = wing.map(([x, y, z]) => [x, y - .21, z * .71])
      cap(m, bone, wing)
      join(m, (k) => k >= 2 && k < 5 ? moss : shade, wing, back, true)
      cap(m, shade, back)
      oval(m, shade, .061, .847, s * 1.399, .277, .275)
      oval(m, soil, .072, .795, s * 1.415, .211, .153)
    }
  })
  m.at([2.65, 0, -.85], 1.064, () => {
    const blade = (z: number): V[] => [[-.59, .07, z], [-.2, -.078, z], [.489, .161, z],
      [.616, 1.96, z], [.192, 2.057, z], [-.186, 1.377, z]]
    const a = blade(.163), b = blade(-.163)
    join(m, shade, a, b, true)
    for (const s of sides) {
      cap(m, bone, blade(s * .163))
      m.tri(sun, [.128, .036, s * .169], [.499, 1.92, s * .17], [.227, .97, s * .276])
    }
  })
  // The neck is down in the silt, well below the low end of the blade.
  for (let j = 0; j < 4; j++) m.at([2.29 + j * .543, .04, .284 + Math.sin(j * 1.14) * .292], 1.36 + r() * .91, () => {
    loft(m, [[-.23, 0, .287, .226], [.095, 0, .162, .122], [.197, 0, .27, .205]], (k) => k ? moss : shade, 4)
  })
  skull(m)
}
