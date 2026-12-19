import { Cut, gold, green, instance, lime, PI, random, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { fronds } from '../fronds.ts'
import type { Terrain, Reserve } from '../island/land.ts'
import { cut, landmark, SetPiece } from './stock.ts'

function tufts(m: Cut, dry: boolean, high: number) {
  m.surface = tile.brush
  for (let j = 0; j < 8; j++) {
    const h = high * (0.56 + 0.44 * Math.sin(12 * j + 1) ** 2)
    m.at([0, 0, 0], 2.4 * j, () => {
      m.tri(dry ? '#c37c39' : green, [-0.29, 0, 0.24], [0.3, 0, 0.48], [-0.12, h, 0.82])
      m.tri(dry ? '#eab85f' : lime, [-0.16, 0, 0.37], [0.07, 0, 0.37], [0.37, h * 0.85, 1.1])
    })
  }
}

function patch(m: Cut, land: Terrain, r: () => number) {
  m.surface = tile.enamel
  if (land === 'high' || land === 'scrub') {
    const high = land === 'high'
    const h = high ? 2.9 + 5 * r() : 0.37 + 0.51 * r(),
      w = high ? 1.7 + 2.3 * r() : 1.1
    m.surface = high ? tile.leaflet : tile.outcrop
    m.lathe(
      (i, j) => (j === 2 ? '#cdd6bc' : high ? (i % 2 ? '#658297' : '#a6b1b3') : '#b06e41'),
      [
        [0, w, w * 0.78],
        [h * 0.43, w * 0.91, w * 0.76, 0.4],
        [h * 0.83, w * 0.74, w * 0.62, 0.67],
        [h, w * 0.54, w * 0.53, 0.24],
      ],
      6,
    )
    if (high) m.surface = tile.leaflet
    if (high) m.beam('#789391', [-0.93, 0.05, 0.09], [-w, 1.34, 0.65], 1.15)
    else for (let i = 0; i < 3; i++) m.at([r() * 5 - 2.5, 0, 1 + r() * 2.5], i, () => tufts(m, true, 0.82 + r()))
    return
  }
  if (land === 'grass' && r() < 0.74) {
    tufts(m, false, 0.47)
    return
  }
  if (land === 'forest') {
    const h = 4.5 + r() * 4,
      w = 0.36 + r() * 0.39
    m.lathe(
      (i) => (i % 2 ? '#553e38' : '#895a36'),
      [
        [0, 1.31 * w, 1.41 * w],
        [1.1, w, w],
        [h, 0.28, 0.36, 0.71],
      ],
      5,
    )
    for (const s of [-1, 1]) {
      m.beam('#774b28', [0.4, h * 0.54, 0], [s * 2, h, -0.8], 0.39)
      m.tri('#6e4539', [0, 1.7, 0.12], [s * 1.4, 0.02, 0.31], [0, 0.04, -0.65])
    }
    m.surface = tile.leaflet
    m.lathe(
      (i, j) => (j ? '#467432' : i % 2 ? '#144b34' : '#276331'),
      [
        [h - 0.95, 2.4, 1.93],
        [h, 4.81, 4.52],
        [h + 2.41, 3.6, 3.47, 0.91],
      ],
      6,
    )
    m.at([1.1, 0, 0.43], 0, () => tufts(m, false, 1.26))
  } else {
    const h = land === 'beach' ? 5.38 + r() * 4 : 6.3
    m.lathe(
      '#946736',
      [
        [0, 0.4, 0.4],
        [h * 0.67, 0.24, 0.24, 0.35],
        [h, 0.13, 0.15, 1.3],
      ],
      6,
    )
    m.surface = tile.leaflet
    fronds(m, 1.3, h, 0, Math.floor(r() * 99), true)
    tufts(m, false, 0.84)
  }
}

export type Coast = boolean | 'north' | 'east' | 'south' | 'west'

export function ground(land: Terrain, zone: number, clear: readonly Reserve[], coast: Coast) {
  const set = new SetPiece(),
    floor = cut()
  const soil = { grass: '#77bc61', forest: '#518854', scrub: '#d29b4c', high: '#7b8c89', beach: '#ffdc99' }
  floor.surface = land === 'grass' ? tile.lawn : land === 'beach' ? tile.leaflet : tile.glade
  flat(floor, soil[land], 0, 0, 0, 360, 240)
  // Turn the shore alone so adjacent rectangular zones stay aligned.
  const vertical = coast === 'east' || coast === 'west'
  const direction = coast === 'north' || coast === 'west' ? -1 : 1
  const reach = vertical ? 180 : 120
  if (coast) {
    floor.surface = tile.water
    const w = vertical ? 120 : 180
    const yaw = vertical ? (PI / 2) * direction : direction < 0 ? PI : 0
    floor.at([0, 0.008, 0], yaw, () => {
      floor.wash('#000000', '#ffffff', [-w, 0, reach - 8], [w, 0, reach - 8], [w, 0, reach], [-w, 0, reach])
      flat(floor, '#ffffff', 0, 0, reach + 24, 2 * w, 48)
    })
  }
  set.root.add(floor.finish())
  // A clearing never shifts a later tree. Only touched 24 m plots
  // submit triangles through the ordinary frustum.
  const n = land === 'forest' ? 4 : land === 'grass' || land === 'beach' ? 2 : 3
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 10; j++) {
      const m = cut(),
        r = random((zone * 150 + i * 10 + j + 1) * 68993)
      for (let u = 0; u < n; u++)
        for (let v = 0; v < n; v++) {
          const x = -180 + 24 * (i + (u + 0.15 + 0.7 * r()) / n),
            z = -120 + 24 * (j + (v + 0.15 + 0.7 * r()) / n)
          const yaw = r() * PI * 2,
            size = 0.7 + r() * 0.52,
            seed = Math.floor(r() * 1e6)
          if (
            (coast && direction * (vertical ? x : z) > reach - 9) ||
            clear.some(([a, b, w, d]) => Math.abs(x - a) < w * 0.5 + 2.4 && Math.abs(z - b) < d * 0.5 + 2.4)
          )
            continue
          m.at([x, 0, z], yaw, () => patch(m, land, random(seed)), size)
        }
      if (m.vertexCount) set.root.add(m.finish())
    }
  return set.finish()
}

export function crop(grown: boolean) {
  const set = new SetPiece()
  for (let k = -3; k <= 3; k++) {
    const m = cut()
    flat(m, '#815039', 0, 0.01, k * 8, 85, 8)
    const r = random(97813 + k * 777)
    for (let x = -41; x <= 41; x += 1.32)
      for (const side of [-1, 0, 1]) {
        const h = (grown ? 2.1 : 1.45) + 0.69 * r()
        m.at([x, 0.018, k * 8 + side * 1.31 + r() * 0.5], r() * 6, () => {
          m.surface = tile.brush
          m.panel(green, 0, h / 2, 0, 0.17, h)
          m.surface = tile.leaflet
          m.tri(gold, [-0.14, h * 0.9, 0], [0.14, h * 0.94, 0], [0, h + 0.39, 0])
          for (const s of [-1, 1]) {
            m.tri(s > 0 ? lime : '#57bd57', [0, 0.18, 0], [0, h * 0.71, 0.14], [s * 0.89, h * 0.79, 0.48])
            m.tri(green, [0, 0.38, 0], [0, h * 0.81, -0.08], [s * 0.52, h, -0.67])
          }
        })
      }
    set.root.add(m.finish())
  }
  return set.finish()
}

export function town() {
  const m = cut()
  m.surface = tile.sky
  // A low row of waterfront houses with the market tower above them.
  m.wash('#0c191b', '#241f1d', [-196, -34, 0], [196, -34, 0], [159, 5, 0], [-159, 5, 0])
  for (let i = -5; i <= 5; i++) {
    const x = i * 29,
      h = 14 + 3 * (((i + 6) * 7) % 5) + (i > 0 ? 2 : 0)
    m.panel('#42292a', x, h / 2, 1, i % 2 ? 26 : 21, h)
    m.tri('#261619', [x - 15, h, 1], [x + 15, h, 1], [x + 4, h + 10, 1])
    for (let j = -1; j <= 1; j++)
      m.panel(j === 0 ? '#ffb544' : (i * j) % 3 ? '#ffdf8d' : '#ed762c', x + j * 8, 9, 2, j ? 5 : 6, j === 0 ? 12 : 6)
    if (i % 2) m.panel('#ffe0a8', x + 4, h + 2, 2, 5, 4)
    if (h > 20) m.panel('#ffb553', x - 5, h - 4, 2, 7, 4)
  }
  m.panel('#291b26', 47, 23, 3, 17, 45)
  m.panel('#ffd097', 47, 38, 4, 12, 9)
  m.tri('#261518', [34, 44, 3], [60, 44, 3], [47, 67, 3])
  return instance(landmark(m))
}
