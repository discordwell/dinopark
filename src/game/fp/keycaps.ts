/**
 * Round fifteen (05 section 6): "Every key prompt becomes a keycap on what it works." The view's keycaps
 * (FirstPersonView.keycaps) drawn over the frame where their place stands in it, in the night print's pixels (KEYCAP):
 * a dark key with a light rim and its letter (Shift its arrow), keys pressed together side by side. One with no place,
 * or whose place is out of the frame, stands in the frame's middle under the sight (look round twenty-two, local-6: "The
 * W prompt pinned at the right edge read as 'turn right'": a key is never at an edge).
 */
import type { CameraView, Keycap } from '../../contract/view.ts'
import { KEYCAP, SIGHT } from '../../core/data/look.ts'

const GLYPHS: Readonly<Record<Keycap['keys'][number], readonly string[]>> = {
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  Shift: ['...#...', '..#.#..', '.#...#.', '###.###', '..#.#..', '..#.#..', '..###..'],
}

/** Look round twenty-eight (Keycap.count): the "+N" beside a rack's E, in the keys' own pixel hand. */
const FIGURES: Readonly<Record<string, readonly string[]>> = {
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
}

/**
 * One keycap's picture in print pixels: its keys side by side. Round sixteen (the four strangers: the E keycap was lost
 * on bright ground, its light rim on the lit station's front and the flare's red): each key sits in a dark rim
 * (SIGHT.rimInk) `KEYCAP.rim` pixel wide outside its light one, as the sight does, so it holds on any ground.
 */
/**
 * Look round twenty-two (local-7: "I tapped E, but E has to be held, so I was caught"): a key to be held shows its hold
 * on its face, `fill` (0 to 1) of it lit from the bottom (KEYCAP.fill), as a job's hold fills; an empty track at its
 * foot before it is pressed says it is held, not tapped.
 */
export function keycapSvg(cap: Keycap, fill: number | null = null): { svg: string; width: number; height: number } {
  const h = KEYCAP.key
  const widths = cap.keys.map((k) => (k === 'Shift' ? KEYCAP.shift : KEYCAP.key))
  const width = widths.reduce((a, b) => a + b, 0) + KEYCAP.gap * (cap.keys.length - 1)
  const parts: string[] = []
  let x = 0
  cap.keys.forEach((k, i) => {
    const w = widths[i]!
    parts.push(`<rect x="${x - KEYCAP.rim}" y="${-KEYCAP.rim}" width="${w + 2 * KEYCAP.rim}" height="${h + 2 * KEYCAP.rim}" fill="${SIGHT.rimInk}"/>`, `<rect x="${x}" y="0" width="${w}" height="${h}" fill="#dce4e2"/>`, `<rect x="${x + 1}" y="1" width="${w - 2}" height="${h - 3}" fill="rgba(6,10,10,${KEYCAP.plate})"/>`)
    if (cap.hold && fill !== null) {
      const inner = h - 3
      const lit = Math.round(inner * Math.min(1, Math.max(0, fill)))
      parts.push(`<rect x="${x + 1}" y="${h - 3}" width="${w - 2}" height="1" fill="${KEYCAP.track}"/>`)
      if (lit > 0) parts.push(`<rect x="${x + 1}" y="${1 + inner - lit}" width="${w - 2}" height="${lit}" fill="${KEYCAP.fill}"/>`)
    }
    const glyph = GLYPHS[k]
    const gx = x + Math.floor((w - glyph[0]!.length) / 2)
    const gy = Math.floor((h - 1 - glyph.length) / 2)
    glyph.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (row[c] === '#') parts.push(`<rect x="${gx + c}" y="${gy + r}" width="1" height="1" fill="#dce4e2"/>`)
    })
    x += w + KEYCAP.gap
  })
  // Look round twenty-eight (Keycap.count): "+N" after the keys on a plate of the keys' own dark, ringed as they are.
  let total = width
  if (cap.count !== undefined) {
    const text = `+${cap.count}`
    const plate = text.length * 6 + 3
    const px = width + KEYCAP.gap
    parts.push(`<rect x="${px - KEYCAP.rim}" y="${-KEYCAP.rim}" width="${plate + 2 * KEYCAP.rim}" height="${h + 2 * KEYCAP.rim}" fill="${SIGHT.rimInk}"/>`, `<rect x="${px}" y="0" width="${plate}" height="${h}" fill="rgba(6,10,10,${KEYCAP.plate})"/>`)
    const gy = Math.floor((h - 1 - 7) / 2)
    ;[...text].forEach((ch, i) => FIGURES[ch]!.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (row[c] === '#') parts.push(`<rect x="${px + 2 + i * 6 + c}" y="${gy + r}" width="1" height="1" fill="#dce4e2"/>`)
    }))
    total = px + plate
  }
  const r = KEYCAP.rim
  return { svg: `<svg viewBox="${-r} ${-r} ${total + 2 * r} ${h + 2 * r}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width: total + 2 * r, height: h + 2 * r }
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

/**
 * Where a keycap stands in a `w` by `h` frame (page pixels, its middle), `halfW` and `halfH` kept clear of the frame's
 * sides: on its thing when that is in the frame; else, and with no thing, in the middle `above` over the frame's foot (edited
 * by gameplay, R153, 2026-12-19: no flare, so none by the left hand); never at an edge (look round twenty-two, local-6: "The W prompt pinned at the right
 * edge read as 'turn right'").
 * Look round twenty-four (stranger S, exposed's opening, frame 133: "the '↑ W' prompt sits over a raptor crouched in
 * front of me. Doing as told gets me CAUGHT"): a keycap whose thing is behind the eye is not drawn (null): resting under
 * the sight it said "run on" into what stood ahead, away from the way out. It shows once you turn the thing to your side.
 */
export function keycapAt(cap: Keycap, camera: CameraView, w: number, h: number, halfW: number, halfH: number, above: number): [number, number] | null {
  const rest: [number, number] = [w / 2, h - above]
  if (!cap.at) return rest
  const f = onFrame(camera, cap.at, w / Math.max(1, h))
  if (!f.ahead) return null
  const seen = f.u >= 0 && f.u <= 1 && f.v >= 0 && f.v <= 1
  if (!seen) return rest
  return [Math.min(w - halfW, Math.max(halfW, f.u * w)), Math.min(h - halfH, Math.max(halfH, f.v * h))]
}
