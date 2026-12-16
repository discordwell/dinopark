import * as T from 'three'
import { fixture, part, random, rod, type Vec } from '../kit/forms.ts'

import { foliage as greens } from '../kit/palette.ts'
import { blade } from '../kit/foliage.ts'

export const banana = fixture('plant.heliconia', [5.3, 4.8, 5.3], (g, m) => {
  m.side = T.DoubleSide
  const rng = random(36)
  for (let j = 0; j < 9; j++) {
    const a = j * 2.40, h = 1.2 + rng() * 1.2
    const end: Vec = [Math.cos(a) * .47, h, Math.sin(a) * .47]
    rod(g, m, '#879545', [0, 0, 0], end, .12, .072)
    blade(g, m, end, a, 1.6 + rng(), 1.38 + rng(), .25 + rng() * .5, .37 + rng() * .20, greens[j % 6]!, true)
  }
  for (let j = 0; j < 3; j++) {
    const x = Math.cos(j * 2.4) * .65, z = Math.sin(j * 2.4) * .65
    rod(g, m, '#7e913d', [0, 0, 0], [x, 2.5, z], .065, .033)
    for (let i = 0; i < 4; i++) {
      rod(
        g,
        m,
        i % 2 ? '#f7a53c' : '#dd5f32',
        [x, 1.7 + i * .18, z],
        [x + (.18 + (i % 2) * -.41), 1.91 + i * .18, z + .07],
        .097,
        .018,
      )
    }
  }
})
export const palm = fixture('plant.areca', [7.2, 8.5, 7.2], (g, m) => {
  m.side = T.DoubleSide
  const rng = random(783)
  const trunk = (t: number): Vec => [.76 * t * t, t * 6.4, .39 * Math.sin(t * 2.1)]
  for (let k = 0; k < 5; k++) {
    rod(g, m, k === 4 ? '#789348' : '#847959', trunk(k / 5), trunk((k + 1) / 5), .24 - k * .015, .226 - k * .015, 7)
  }
  for (let f = 0; f < 8; f++) {
    const angle = f * 2.40, length = 2.8 + rng() * .82, high = 1.05 + rng() * .7
    const path = (
      t: number,
    ): Vec => [
      .76 + Math.cos(angle) * length * t,
      6.43 + high * Math.sin(t * Math.PI) - .74 * t * t,
      .34 + Math.sin(angle) * length * t,
    ]
    for (let j = 0; j < 3; j++) {
      rod(g, m, '#849547', path(j / 3), path((j + 1) / 3), .068 - j * .009, .062 - j * .009, 3)
    }
    for (let j = 0; j < 5; j++) {
      for (const s of [-1, 1]) {
        const t = .10 + j * .18, v = path(t), l = (.65 + .60 * Math.sin(t * Math.PI)) * (1 - .57 * t)
        blade(g, m, v, angle + s * (1.04 - .34 * t), l, .09, -.03 + .47 * (1 - t), .19, greens[(f + j % 2) % 5]!, false)
      }
    }
  }

})
export const fern = fixture('plant.rosette', [1.9, 1.5, 1.9], (g, m) => {
  m.side = T.DoubleSide
  for (let i = 0; i < 13; i++) {
    blade(g, m, [0, .04, 0], i * 2.39, 1 - .036 * i, .43 + .056 * i, .16, .16, greens[(i + 2) % 6]!, false)
  }
})

// Layered sea almond crown. Each branch ends in a low umbrella of overlapping boughs.
export const almond = fixture('plant.sea-almond', [8.5, 7.5, 8.5], (g, m) => {
  const rng = random(74)
  m.side = T.DoubleSide
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4
    rod(g, m, '#776e51', [Math.cos(a) * .57, .02, Math.sin(a) * .57], [.09, 1.7, .06], .19, .16, 7)
  }
  rod(g, m, '#897956', [0, 0, 0], [.16, 3.28, .16], .30, .242, 9)
  rod(g, m, '#887e60', [.16, 3.2, .16], [-.22, 5.6, .12], .23, .098, 8)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = i === 6 ? .22 : 1.5 + rng() * 1.22, h = 4.7 + i * .25 + rng() * .3
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    rod(g, m, '#867758', [.1, h - 2.05, 0], [x * .62, h - .78, z * .62], .18, .105, 7)
    rod(g, m, '#8b845a', [x * .62, h - .78, z * .62], [x, h, z], .115, .067, 7)
    for (let j = 0; j < 3; j++) {
      const b = j * 2.40 + i, rr = j ? .89 : 0
      const cx = x + Math.cos(b) * rr, cz = z + Math.sin(b) * rr
      const geo = new T.IcosahedronGeometry(1, 0)
      const pos = geo.getAttribute('position'), colors: number[] = []
      const tone = new T.Color(['#43875d', '#4d9967', '#599664', '#78a457'][i % 4])
      for (let k = 0; k < pos.count; k++) {
        const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k)
        const crinkle = 1 + .12 * Math.sin(vx * 14 + vz * 7 + i) * Math.cos(vy * 9)
        pos.setXYZ(k, vx * 1.30 * crinkle, vy * (vy > 0 ? .83 : .49) * crinkle, vz * 1.16 * crinkle)
        tone.clone().multiplyScalar(.7 + .36 * vy + .12 * Math.cos(vx * 9 + vz * 7)).toArray(colors, colors.length)
      }
      geo.computeVertexNormals()
      part(g, m, geo, '#ffffff', [cx, h + (j ? -.12 : .24), cz])
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    }
    for (let j = 0; j < 3; j++) {
      const b = j * 2.4 + i
      blade(
        g,
        m,
        [x + Math.cos(b) * 1.54, h - .08, z + Math.sin(b) * 1.54],
        b,
        .55,
        .11,
        .23,
        .16,
        greens[(i + j) % 5]!,
        false,
      )
    }
  }
})
