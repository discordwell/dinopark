/**
 * Round sixteen (SIGHT): the rifle's sight, four ticks round an open middle, each paper inside a dark rim, drawn in
 * the night print's pixels (the HUD scales it by its print pixel). Paper holds on the dark ground, the rim on bright
 * ground (the lit station front, the flare's red, the map's paper).
 */
import { NIGHT_PRINT, SIGHT } from '../../core/data/look.ts'
import type { CameraView, EntityView } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'

export function sightSvg(gapX: number = SIGHT.gap, gapY: number = SIGHT.gap): { svg: string; size: number } {
  const { tick, width, rim } = SIGHT
  const half = Math.max(gapX, gapY) + tick + rim
  const size = 2 * half
  // One tick to the right of the middle, turned four ways; every rim first, so no rim lies over another tick's paper.
  const ticks = (grow: number, fill: string) =>
    [0, 90, 180, 270].map((deg) => `<rect transform="rotate(${deg})" x="${(deg % 180 === 0 ? gapX : gapY) - grow}" y="${-width / 2 - grow}" width="${tick + 2 * grow}" height="${width + 2 * grow}" fill="${fill}"/>`).join('')
  return { svg: `<svg viewBox="${-half} ${-half} ${size} ${size}" xmlns="http://www.w3.org/2000/svg">${ticks(rim, SIGHT.rimInk)}${ticks(0, SIGHT.ink)}</svg>`, size }
}

/**
 * Look round twenty-six, step 6 (actors' 13:58Z: "the sight's white ticks on an animal dead centre at 20 m", a stegosaurus
 * at 30 m mostly under them): the sight's open middle, print pixels across and up from it to each tick, parted round the
 * nearest living animal within SIGHT.partMetres whose box, as the eye sees it, holds the frame's middle, so the ticks
 * stand either side of it and not on it, up to SIGHT.partMost; SIGHT.gap with nothing under it. `aspect` is the frame's
 * width over its height.
 */
export function sightOpening(entities: readonly EntityView[], eye: CameraView, aspect: number): { x: number; y: number } {
  const tanY = Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)
  const [cy, sy, cp, sp] = [Math.cos(eye.yaw), Math.sin(eye.yaw), Math.cos(eye.pitch), Math.sin(eye.pitch)]
  const ahead = [-sy * cp, sp, -cy * cp] as const
  const right = [cy, 0, -sy] as const
  const up = [sy * sp, cp, cy * sp] as const
  const half = NIGHT_PRINT.rows / 2
  let best: { depth: number; x: number; y: number } | null = null
  for (const e of entities) {
    if (!e.asset.startsWith('animal.') || e.clip === 'death') continue
    const [w, h, d] = assetSpec(e.asset).size.map((v) => v * e.scale) as [number, number, number]
    const [cf, sf] = [Math.cos(e.facing), Math.sin(e.facing)]
    let [minX, maxX, minY, maxY, near] = [Infinity, -Infinity, Infinity, -Infinity, Infinity]
    let behind = false
    for (const lx of [-w / 2, w / 2]) for (const ly of [0, h]) for (const lz of [-d / 2, d / 2]) {
      const p = [e.at.x + lx * cf + lz * sf - eye.at.x, e.at.y + ly - eye.at.y, e.at.z - lx * sf + lz * cf - eye.at.z]
      const dot = (v: readonly number[]) => p[0]! * v[0]! + p[1]! * v[1]! + p[2]! * v[2]!
      const depth = dot(ahead)
      if (depth < NIGHT_PRINT.near) behind = true
      const x = (dot(right) / (depth * tanY * aspect)) * half * aspect
      const y = (dot(up) / (depth * tanY)) * half
      ;[minX, maxX, minY, maxY, near] = [Math.min(minX, x), Math.max(maxX, x), Math.min(minY, y), Math.max(maxY, y), Math.min(near, depth)]
    }
    if (behind || near > SIGHT.partMetres || minX > 0 || maxX < 0 || minY > 0 || maxY < 0) continue
    if (!best || near < best.depth) best = { depth: near, x: Math.max(-minX, maxX), y: Math.max(-minY, maxY) }
  }
  const part = (v: number) => Math.min(SIGHT.partMost, Math.max(SIGHT.gap, Math.ceil(v) + 1))
  return best ? { x: part(best.x), y: part(best.y) } : { x: SIGHT.gap, y: SIGHT.gap }
}
