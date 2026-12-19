/**
 * Round fifteen (05 section 6): "Every key prompt becomes a keycap on what it works." The view's keycaps
 * (FirstPersonView.keycaps) drawn over the frame where their place stands in it, in the night print's pixels (KEYCAP):
 * a dark key with a light rim and its letter (Shift its arrow), keys pressed together side by side. One whose place
 * is out of the frame stands at the frame's edge on the side it lies; one with no place stands over the brass row.
 */
import type { CameraView, Keycap } from '../../contract/view.ts'
import { KEYCAP, KEYCAP_NEAR, SIGHT } from '../../core/data/look.ts'

const GLYPHS: Readonly<Record<Keycap['keys'][number], readonly string[]>> = {
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  Shift: ['...#...', '..#.#..', '.#...#.', '###.###', '..#.#..', '..#.#..', '..###..'],
}

/**
 * One keycap's picture in print pixels: its keys side by side. Round sixteen (the four strangers: the E keycap was lost
 * on bright ground, its light rim on the lit station's front and the flare's red): each key sits in a dark rim
 * (SIGHT.rimInk) `KEYCAP.rim` pixel wide outside its light one, as the sight does, so it holds on any ground.
 */
export function keycapSvg(cap: Keycap): { svg: string; width: number; height: number } {
  const h = KEYCAP.key
  const widths = cap.keys.map((k) => (k === 'Shift' ? KEYCAP.shift : KEYCAP.key))
  const width = widths.reduce((a, b) => a + b, 0) + KEYCAP.gap * (cap.keys.length - 1)
  const parts: string[] = []
  let x = 0
  cap.keys.forEach((k, i) => {
    const w = widths[i]!
    parts.push(`<rect x="${x - KEYCAP.rim}" y="${-KEYCAP.rim}" width="${w + 2 * KEYCAP.rim}" height="${h + 2 * KEYCAP.rim}" fill="${SIGHT.rimInk}"/>`, `<rect x="${x}" y="0" width="${w}" height="${h}" fill="#dce4e2"/>`, `<rect x="${x + 1}" y="1" width="${w - 2}" height="${h - 3}" fill="rgba(6,10,10,${cap.near ? KEYCAP_NEAR.plate : KEYCAP.plate})"/>`)
    x += w + KEYCAP.gap
    // Look round twenty (KEYCAP_NEAR): not yet in reach, the cap is empty.
    if (cap.near) return
    x -= w + KEYCAP.gap
    const glyph = GLYPHS[k]
    const gx = x + Math.floor((w - glyph[0]!.length) / 2)
    const gy = Math.floor((h - 1 - glyph.length) / 2)
    glyph.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (row[c] === '#') parts.push(`<rect x="${gx + c}" y="${gy + r}" width="1" height="1" fill="#dce4e2"/>`)
    })
    x += w + KEYCAP.gap
  })
  const r = KEYCAP.rim
  return { svg: `<svg viewBox="${-r} ${-r} ${width + 2 * r} ${h + 2 * r}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width: width + 2 * r, height: h + 2 * r }
}

/**
 * Where a world point falls in the frame, as shares of its width and height from the top left (0 to 1 inside it), by
 * the camera's pinhole (yaw 0 faces -z, pitch up); `ahead` false when it is behind the eye.
 */
export function onFrame(camera: CameraView, p: { readonly x: number; readonly y: number; readonly z: number }, aspect: number): { u: number; v: number; ahead: boolean } {
  const [dx, dy, dz] = [p.x - camera.at.x, p.y - camera.at.y, p.z - camera.at.z]
  const [sy, cy, sp, cp] = [Math.sin(camera.yaw), Math.cos(camera.yaw), Math.sin(camera.pitch), Math.cos(camera.pitch)]
  const right = dx * cy - dz * sy
  const flat = -dx * sy - dz * cy
  const ahead = flat * cp + dy * sp
  const up = -flat * sp + dy * cp
  const t = Math.tan((camera.fovDegrees * Math.PI) / 360)
  const z = Math.max(1e-3, Math.abs(ahead))
  const x = right / (z * t * aspect)
  const y = up / (z * t)
  return { u: (1 + x) / 2, v: (1 - y) / 2, ahead: ahead > 0 }
}
