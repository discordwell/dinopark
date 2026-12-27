/**
 * The ground under the night's look (R266): how high it lies and what roofs stand over it, as one picture the last pass and the rain read,
 * so that a bank, a cut's floor and a walk are as wet as each other and nothing falls or shines under a roof.
 */
import * as T from 'three'
import type { SceneryView } from '../../contract/view.ts'
import { random } from '../../assets/looks/brochure/ink.ts'
import { groundOf, pavedAt, surfaceAt, surfaceKind, type LandSurface } from '../../core/land/ground.ts'
import { cornerGround } from '../scene/cornerGround.ts'

/** Metres to a texel of the lie of the land; texels a side of the grown ground's picture. */
const STEP = 1
const SOIL = 256

/** How rough each kind of ground is underfoot, 0 laid flat to 1 grown over. */
const ROUGH: Readonly<Record<LandSurface, number>> = { paving: 0, planks: 0, water: 0, rock: 0.3, gravel: 0.55, earth: 0.8, mud: 0.8, grass: 1, thicket: 1 }

export interface Earth {
  /** Red: the ground's height; green: the top of the highest roof over it, or -99; blue: how rough it is underfoot, 0 laid to 1 grown; alpha: how much of its own colour it keeps in the dark, 1 where a corner of his lies (R350) and else 0. */
  readonly map: { readonly value: T.DataTexture }
  /** Its least corner, x and z, and one over its size, metres. */
  readonly frame: { readonly value: T.Vector4 }
  /** A few metres of grown ground seen from over it, repeating: red clods and tussocks, green blades, blue where water stands. */
  readonly soil: { readonly value: T.DataTexture }
  /** The ground's height at each texel of the map, metres. */
  readonly heights: Float32Array
  /** The ground's height at a place, metres. */
  height(x: number, z: number): number
  /** The top of the roof over a place, or null under the sky. */
  roofOver(x: number, z: number): number | null
  dispose(): void
}

export function earth({ land, roofs = [], corners, pens }: Pick<SceneryView, 'land' | 'roofs' | 'corners' | 'pens'>): Earth {
  const box = land?.bounds ?? { min: { x: 0, z: 0 }, max: { x: 1, z: 1 } }
  // A texel stands on each corner of the land's own squares, so between them it is the ground as it is drawn. In their middles
  // (until 2026-12-23) a bank's crest lay a hand off it, and the look took what lay there for something standing on the ground.
  const cols = Math.max(1, Math.round((box.max.x - box.min.x) / STEP)) + 1
  const rows = Math.max(1, Math.round((box.max.z - box.min.z) / STEP)) + 1
  const g = land === undefined ? null : groundOf(land)
  /** Ground a building or the houses of a heart lay themselves. */
  const laid = (x: number, z: number): boolean => land!.pads.some((p) => x > p.box.min.x && x < p.box.max.x && z > p.box.min.z && z < p.box.max.z)
  const data = new Uint16Array(cols * rows * 4), heights = new Float32Array(cols * rows)
  const none = T.DataUtils.toHalfFloat(-99)
  let kind: LandSurface = 'paving'
  const own = cornerGround({ ...(corners === undefined ? {} : { corners }), ...(pens === undefined ? {} : { pens }) }), one = T.DataUtils.toHalfFloat(1)
  const roofOver = (x: number, z: number): number | null => roofs.reduce<number | null>((top, r) => (x > r.min.x && x < r.max.x && z > r.min.z && z < r.max.z && (top === null || r.top > top) ? r.top : top), null)
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k += 4) {
    const [x, z] = [box.min.x + i * STEP, box.min.z + j * STEP]
    data[k + 1] = none
    const y = g === null ? 0 : surfaceAt(g, x, z)
    // What it is made of, every other metre each way.
    if (i % 2 === 0 && j % 2 === 0) kind = g === null || laid(x, z) ? 'paving' : surfaceKind(g, { x, z }, y)
    data[k] = T.DataUtils.toHalfFloat(y)
    heights[k / 4] = y
    if (own !== null && g !== null && own.at(x, z) && (own.floor(x, z) !== null || pavedAt(g, x, z, 1.7))) data[k + 3] = one
    data[k + 2] = j % 2 === 0 ? T.DataUtils.toHalfFloat(ROUGH[kind]) : data[k + 2 - cols * 4]!
  }
  for (const r of roofs) for (let j = Math.max(0, Math.ceil(r.min.z - box.min.z)); j < Math.min(rows, r.max.z - box.min.z); j++) for (let i = Math.max(0, Math.ceil(r.min.x - box.min.x)); i < Math.min(cols, r.max.x - box.min.x); i++) {
    const k = (j * cols + i) * 4 + 1
    data[k] = T.DataUtils.toHalfFloat(Math.max(r.top, T.DataUtils.fromHalfFloat(data[k]!)))
  }
  const map = new T.DataTexture(data, cols, rows, T.RGBAFormat, T.HalfFloatType)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const soil = grown()
  return { map: { value: map }, frame: { value: new T.Vector4(box.min.x - STEP / 2, box.min.z - STEP / 2, 1 / (cols * STEP), 1 / (rows * STEP)) }, soil: { value: soil }, heights, height: (x, z) => (g === null ? 0 : surfaceAt(g, x, z)), roofOver, dispose: () => (map.dispose(), soil.dispose()) }
}

/** Grown ground from above, SOIL texels a side and repeating: tussocks and bare hollows, blades that lie as the rain laid them, and where the water stands. */
function grown(): T.DataTexture {
  const N = SOIL
  const next = random(90217)
  const wrap = (v: number): number => ((v % N) + N) % N
  /** Smooth noise that repeats, `cells` bumps a side. */
  const lumps = (cells: number): Float32Array => {
    const knots = Float32Array.from({ length: cells * cells }, () => next())
    const at = (i: number, j: number): number => knots[(j % cells) * cells + (i % cells)]!
    return Float32Array.from({ length: N * N }, (_, k) => {
      const [u, v] = [((k % N) / N) * cells, (Math.floor(k / N) / N) * cells]
      const [i, j] = [Math.floor(u), Math.floor(v)]
      const [s, t] = [u - i, v - j].map((f) => f * f * (3 - 2 * f)) as [number, number]
      return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
    })
  }
  const [broad, middle, small, wide] = [lumps(5), lumps(13), lumps(37), lumps(3)]
  const blades = new Float32Array(N * N).fill(0.3)
  for (let b = 0; b < 5200; b++) {
    const [x, y] = [next() * N, next() * N]
    // They lean one way, with the weather, in tufts that stand on the high ground.
    if (broad[Math.floor(y) * N + Math.floor(x)]! * 0.6 + middle[Math.floor(y) * N + Math.floor(x)]! * 0.4 < 0.34 + next() * 0.3) continue
    const a = 0.7 + (next() - 0.5) * 1.5
    const long = 5 + next() * 9
    const lit = 0.55 + next() * 0.45
    for (let i = 0; i < long; i++) {
      const [px, py] = [wrap(Math.round(x + Math.cos(a) * i)), wrap(Math.round(y + Math.sin(a) * i))]
      blades[py * N + px] = lit * (0.5 + (0.5 * i) / long)
      // Its own shadow under it.
      const under = wrap(py + 1) * N + px
      blades[under] = Math.min(blades[under]!, 0.12)
    }
  }
  const data = new Uint8Array(N * N * 4)
  for (let k = 0; k < N * N; k++) {
    const clod = broad[k]! * 0.45 + middle[k]! * 0.35 + small[k]! * 0.2
    data[k * 4] = Math.round(255 * clod)
    data[k * 4 + 1] = Math.round(255 * blades[k]!)
    data[k * 4 + 2] = Math.round(255 * Math.max(0, Math.min(1, 1 - broad[k]! * 0.55 - wide[k]! * 0.45)))
    data[k * 4 + 3] = 255
  }
  const soil = new T.DataTexture(data, N, N, T.RGBAFormat)
  soil.wrapS = soil.wrapT = T.RepeatWrapping
  soil.magFilter = T.LinearFilter
  soil.minFilter = T.LinearMipmapLinearFilter
  soil.generateMipmaps = true
  soil.needsUpdate = true
  return soil
}

/** What reads it: `lie(xz)` its height and roof there, `rise(xz)` which way its surface faces. */
export const earthGLSL = `
      uniform sampler2D earthMap;
      uniform vec4 earthFrame;
      vec3 lie(vec2 xz){ return texture2D(earthMap,(xz-earthFrame.xy)*earthFrame.zw).rgb; }
      float keeps(vec2 xz){ return texture2D(earthMap,(xz-earthFrame.xy)*earthFrame.zw).a; }
      vec3 rise(vec2 xz){
        return normalize(vec3(lie(xz-vec2(.8,0.)).r-lie(xz+vec2(.8,0.)).r,1.6,lie(xz-vec2(0.,.8)).r-lie(xz+vec2(0.,.8)).r));
      }`
