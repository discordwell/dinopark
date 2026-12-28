import { Group, type Object3D } from 'three'
import { HALLS } from '../../../../core/data/halls.ts'
import { Cut, PI, tile, type Press, type V } from '../ink.ts'
import { K, pipe } from '../keeper.ts'
import type { Light } from '../press.ts'
import type { Drawn, Moving } from './seam.ts'

export interface Room {
  shell(m: Cut): void
  lamps(seconds: number, shade: number): Light[]
  wall(m: Cut): void
  piece(m: Cut, own: number, gone?: number): void
  local(own: number): Light[]
  work(p: Press): Moving
  light(share: number, since: number | null): Light[]
}

export const sides = [-1, 1]
export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export const lamp = (x: number, y: number, z: number, pool: NonNullable<Light[5]>, power = 2.4): Light => [x, y, z, power, undefined, pool]

/** The night's own sky at the top of the high land's shaft, seen from under it, `y` high over the middle of its basin. */
export const shaftSky = (m: Cut, y: number): void => lit(m, () => m.wash('#2c5270', '#7fa9bf', [-1.78, y, -1.78], [1.78, y, -1.78], [1.78, y, 1.78], [-1.78, y, 1.78]))

export function lit(m: Cut, draw: () => void) {
  const surface = m.surface
  m.surface = tile.interlock
  draw()
  m.surface = surface
}

export function part(parent: Object3D, press: Press, at: V, draw: (m: Cut) => void) {
  const m = new Cut(press)
  draw(m)
  const mesh = m.finish(false)
  mesh.position.set(...at)
  parent.add(mesh)
  return mesh
}

export function control(id: Drawn) {
  const root = new Group(), { at, turn } = HALLS[id].work!
  root.position.set(at.x, 0, at.z)
  root.rotation.y = turn
  return root
}

export function flat(m: Cut, col: string, x: number, y: number, z: number, w: number, d: number) {
  const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2
  m.quad(col, [l, y, b], [r, y, b], [r, y, a], [l, y, a])
}

// A surveyor's dial with the stop and the sweep in different inks.
export function gauge(m: Cut, x: number, y: number, z: number, r: number, angle: number) {
  m.at([x, y, z], 0, () => {
    m.post(K.soot, 0, 0, 0, 1, .24, 1, 12)
    m.disc(K.bone, 0, .13, 0, .87, .87, 12)
    for (let i = -3; i <= 3; i++) m.at([0, .15, 0], i * .63, () => flat(m, i === -3 ? K.rust : K.iron, 0, 0, -.69, .08, .22))
    m.at([0, .16, 0], angle, () => m.tri(K.soot, [-.12, 0, .22], [.12, 0, .22], [0, 0, -.8]))
  }, r, 0, PI / 2)
}

export function grip(m: Cut, y: number, z: number, w: number) {
  pipe(m, '#f5ad36', -w, w, y, z, .079)
  for (const s of sides) {
    pipe(m, K.soot, s * w - .035, s * w + .035, y, z, .106)
    pipe(m, K.bone, s * (w - .07) - .022, s * (w - .07) + .022, y, z, .083)
  }
}

export function bench(m: Cut, x: number, width: number, depth: number, high = .9) {
  m.box(K.green, x, high - .08, depth / 2, width, .12, depth)
  m.box(K.bright, x, high - .02, depth / 2, width, .04, depth)
  for (const s of sides) for (const z of [.12, depth - .1]) m.box(K.iron, x + s * (width / 2 - .09), high / 2, z, .09, high, .09)
}

export function shade(m: Cut, x: number, z: number, y: number, on = true) {
  m.box(K.soot, x, (5 + y) / 2, z, .04, 5 - y, .04)
  m.lathe((_, j) => j ? K.iron : K.rust, [[y, .43, .43, x, z], [y + .09, .43, .43, x, z], [y + .27, .12, .12, x, z]], 10, false)
  if (on) lit(m, () => m.post(K.amber, x, y - .025, z, .27, .06, .4, 10))
}
