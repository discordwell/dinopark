import { blue, cream, gold, ink, paper, sea, tile, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { tourRoute, walkRoute } from '../island/facilities.ts'
import { cut, landmark, SetPiece } from './stock.ts'
import { walkLamp } from '../fixtures.ts'

export const routes = {
  track: [tourRoute],
  roam: [
    walkRoute,
    [
      [-40, 16],
      [-5, 65],
      [64, 99],
    ],
  ],
  locked: [
    [
      [-149, 51],
      [158, 51],
    ],
    [
      [-10, -68],
      [-10, 88],
    ],
  ],
  townRoad: [
    [
      [-180, 0],
      [180, 0],
    ],
  ],
} as const
export type Route = keyof typeof routes

export function paths(name: Route) {
  const set = new SetPiece(),
    points = cut()
  const track = name === 'track',
    wild = name === 'townRoad'
  const width = track ? 4 : wild ? 3.7 : 2.45
  const y = track ? 0.028 : 0.054
  for (const [line, route] of routes[name].entries()) {
    for (let j = 1; j < route.length; j++) {
      const m = cut()
      const [x, z] = route[j - 1]!,
        [u, v] = route[j]!
      const len = Math.hypot(u - x, v - z),
        yaw = Math.atan2(u - x, v - z)
      // Meet the adjacent segment on its angle bisector. This holds
      // the kerb and tyre marks together through the loop seam too.
      const prev = route[j - 2] ?? (track ? route.at(-2) : undefined)
      const next = route[j + 1] ?? (track ? route[1] : undefined)
      const start = prev ? Math.tan((yaw - Math.atan2(x - prev[0], z - prev[1])) / 2) : 0
      const end = next ? Math.tan((yaw - Math.atan2(next[0] - u, next[1] - v)) / 2) : 0
      m.at([x, y + 0.024 * line, z], yaw, () => {
        function ribbon(c: string, mid: number, h: number, w: number) {
          const l = mid - w * 0.5,
            r = mid + w * 0.5
          m.quad(c, [l, h, len - l * end], [r, h, len - r * end], [r, h, r * start], [l, h, l * start])
        }
        m.surface = track ? tile.track : wild ? tile.enamel : tile.paving
        ribbon(track ? '#d79e5d' : wild ? '#838586' : paper, 0, 0, width * 2)
        for (const s of [-1, 1]) {
          if (track) m.surface = tile.track
          if (track) {
            ribbon('#674738', s * 1.13, 0.006, 0.86)
            for (let i = 0; i < len - 1; i += 1.17) {
              m.at([s * 1.11, 0.01, i + 0.5], -0.28 * s, () => flat(m, ink, 0, 0, 0, 0.78, 0.16))
            }
          }
          m.surface = tile.kerb
          ribbon(wild ? cream : track ? gold : sea, s * (width - 0.15), 0.012, 0.29)
        }
        if (wild) {
          m.surface = tile.lens
          for (let x = 0; x < len; x += 9) flat(m, '#95835b', 0, 0.016, x + 2, 0.26, 4)
        }
      })
      const n = Math.ceil(len / (track ? 14 : 10))
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          s = (i + j) % 2 ? 1 : -1
        const anchor: V = [
          x + (u - x) * t + s * (width + 0.39) * Math.cos(yaw),
          0,
          z + (v - z) * t - s * (width + 0.39) * Math.sin(yaw),
        ]
        if (name === 'locked' && Math.abs(anchor[0] + 10) < width && Math.abs(anchor[2] - 51) < width) continue
        const h = track ? walkLamp[1] : wild ? 0.9 : 1.24
        m.surface = tile.lantern
        m.at(anchor, yaw, () => {
          m.box(ink, 0, h / 2, 0, 0.19, h, 0.19)
          m.box(sea, 0, 0.27, 0, 0.36, 0.54, 0.36)
          m.box(ink, 0, h + 0.25, 0, 0.64, 0.12, 0.64)
          m.box(track ? gold : cream, 0, h - 0.26, 0, 0.43, 0.09, 0.43)
          if (track) {
            for (const s of [-1, 1]) m.beam(ink, [0, h - 0.22, s * 0.2], [0, h + 0.27, s * 0.31], 0.04)
            m.box(cream, 0, 1.32, 0, 0.22, 0.42, 0.22)
          }
        })
        if (!wild)
          set.lights.push(
            track ? [anchor[0], h, anchor[2], walkLamp[3], 'walk'] : [anchor[0], h, anchor[2], 4, undefined, 'sodium'],
          )
        points.surface = wild ? tile.lens : tile.navigation
        points.box(
          track ? '#c2fcfb' : wild ? '#ae875a' : '#ffd880',
          anchor[0],
          h,
          anchor[2],
          0.43,
          wild ? 0.14 : 0.43,
          0.43,
        )
      }
      set.root.add(m.finish())
    }
  }
  set.root.add(landmark(points))
  return set.finish()
}

export function edge(moat: boolean) {
  const set = new SetPiece(),
    m = cut()
  if (moat) {
    m.surface = tile.moat
    flat(m, blue, 0, 0.02, 0, 320, 22)
    for (const s of [-1, 1]) {
      m.surface = tile.leaflet
      m.box('#878369', 0, 0.18, 10.58 * s, 320, 0.39, 0.84)
      for (let j = -159; j < 160; j += 2) flat(m, '#463f36', j, 0.396, 10.64 * s, 0.096, 0.65)
    }
  } else {
    m.surface = tile.leaflet
    for (let j = 0; j <= 40; j++) {
      m.box(cream, j * 7.987 - 159.74, 2, 0, 0.51, 4, 0.51)
      m.surface = tile.lens
      m.box('#c58221', j * 7.987 - 159.74, 4, 0, 0.51, 0.22, 0.53)
      m.surface = tile.leaflet
    }
    for (let j = 0; j < 10; j++)
      m.box(j === 0 || j === 9 ? blue : ink, 0, 0.34 + 0.37 * j, 0, 320, j === 0 || j === 9 ? 0.28 : 0.061, 0.17)
  }
  set.root.add(m.finish())
  return set.finish()
}
