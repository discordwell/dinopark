import { last, pools, runs, veins, type Stroke } from './blood-lines.ts'

/** Two resting hurt beats per swell. Use the sound clock's beat count when available. */
export const bloodPeriod = 120 / 104
export const bloodMend = 1

export interface BloodFrame {
  /** Absolute seconds since the hit. The whole drawing is present at zero. */
  seconds: number
  /** Optional continuous beats since the first lub, including fractional beats. */
  beats?: number
  /** Seconds since the mend began. Omit while hurt. */
  mend?: number
  reducedMotion?: boolean
  fatal?: boolean
}

// Five-bit display values. Clotted shadow, fx.blood shadow and red,
// fresh blood, reflected roof red, wet glint and a pin of paper.
const inks = [
  [0,0,0], [5,1,2], [10,1,3], [14,1,3], [19,2,4], [24,2,3], [29,4,4], [31,8,6], [31,16,12], [31,26,22],
] as const

// Sweep a round brush along the knots. Keep the deepest impression at
// junctions, so a fork has one lip and no seams between its arms.
function stroke(field: Float32Array, width: number, height: number, path: Stroke) {
  const sx = width / 320, sy = height / 180
  const dab = (cx: number, cy: number, radius: number) => {
    const reach = Math.max(radius + .5, .7 / Math.min(sx, sy))
    const x0 = Math.max(0, Math.floor((cx - reach) * sx)), x1 = Math.min(width, Math.ceil((cx + reach) * sx))
    const y0 = Math.max(0, Math.floor((cy - reach) * sy)), y1 = Math.min(height, Math.ceil((cy + reach) * sy))
    for (let y = y0; y < y1; y++) {
      const dy = (y + .5) / sy - cy
      for (let x = x0; x < x1; x++) {
        const dx = (x + .5) / sx - cx
        const d = radius - Math.sqrt(dx * dx + dy * dy)
        const i = y * width + x
        if (d > field[i]!) field[i] = d
      }
    }
  }
  dab(path[0]!, path[1]!, path[2]!)
  for (let i = 0; i + 3 < path.length; i += 3) {
    const steps = Math.ceil(Math.hypot(path[i + 3]! - path[i]!, path[i + 4]! - path[i + 1]!) * 2)
    // Catmull-Rom centre line, linear change of brush pressure.
    const coord = (j: number, t: number) => {
      const a = path[i + j]!, b = path[i + j + 3]!
      const u = (b - (path[i + j - 3] ?? a)) / 2, v = ((path[i + j + 6] ?? b) - a) / 2
      return a + t * (u + t * (3 * (b - a) - 2 * u - v + t * (u + v + 2 * (a - b))))
    }
    for (let k = 1; k <= steps; k++) {
      const t = k / steps
      dab(coord(0, t), coord(1, t), path[i + 2]! * (1 - t) + path[i + 5]! * t)
    }
  }
}

// The thin, lit core of each capillary holds on black. A dark outline
// carries the wider vessels over paper. Thick pools go dark at depth.
function tone(d: number): number {
  if (d < -.48) return 0
  if (d < -.12) return 2
  if (d < .75) return 6
  if (d < 1.5) return 5
  if (d < 2.5) return 4
  if (d < 4) return 3
  if (d < 7) return 2
  return 1
}

function paint(width: number, height: number) {
  const field = new Float32Array(width * height).fill(-1)
  const drops = new Float32Array(width * height).fill(-1)
  for (const line of pools) stroke(field, width, height, line)
  for (const line of veins) stroke(field, width, height, line)
  for (const line of runs) stroke(drops, width, height, line)
  const colours = new Uint8Array(field.length)
  const drains = new Uint8Array(field.length)
  for (let i = 0; i < field.length; i++) {
    const d = field[i]!, r = drops[i]!
    if (Math.max(d, r) < -.48) continue
    const x = i % width, y = Math.floor(i / width)
    const dx = Math.min(x + .5, width - .5 - x) * 320 / width
    const dy = Math.min(y + .5, height - .5 - y) * 180 / height
    const edge = Math.min(dx, dy)
    let ink = tone(d)
    if (r >= -.48) {
      const above = y && x ? drops[i - width - 1]! : r
      ink = r < .05 ? 1 : r < .75 ? 6 : r - above > .85 ? (r > 1.4 ? 9 : 8) : r > 1.65 ? 3 : 5
    }
    colours[i] = ink
    // Narrow tips empty first. Waterline moves back through thicker
    // junctions to the very last row of each pool.
    const depth = Math.max(0, d, r)
    const retreat = .74 * edge / (edge + 5) + .26 / (1 + depth)
    drains[i] = Math.max(1, Math.round(30 * (1 - retreat)))
  }
  for (const line of last) stroke(field, width, height, line)
  const death = new Uint8Array(field.length)
  for (let i = 0; i < death.length; i++) death[i] = tone(field[i]!) || colours[i]!
  return { colours, drains, death }
}

/**
 * Build once per night print size. Wrap rgba in one ImageData. step
 * overwrites that buffer and reports whether the canvas needs updating.
 */
export function createBlood(columns: number, rows: number) {
  const { colours, drains, death } = paint(columns, rows)
  const rgba = new Uint8ClampedArray(columns * rows * 4)
  const channel = (value: number) => Math.round(Math.min(31, value) * 255 / 31)
  let previous = -1
  function step(frame: BloodFrame) {
    const { seconds, fatal, reducedMotion, mend = 0 } = frame
    const beats = frame.beats ?? Math.max(0, seconds - .35) * 2 / bloodPeriod
    const pulse = reducedMotion || mend > 0 || fatal ? 0 : Math.round(1 - Math.cos(Math.PI * beats))
    const wet = !reducedMotion && !fatal && !mend ? Math.max(0, 3 - Math.floor(seconds * 15)) : 0
    const retreat = fatal ? 0 : Math.max(0, Math.min(30, Math.floor(mend * 30 / bloodMend)))
    const key = fatal ? 1000 : retreat * 16 + wet * 4 + pulse
    if (key === previous) return false
    previous = key
    const pixels = fatal ? death : colours
    for (let i = 0; i < pixels.length; i++) {
      const code = pixels[i]!
      if (code === 0 || (!fatal && drains[i]! <= retreat)) {
        rgba[4*i + 3] = 0
        continue
      }
      const [r,g,b] = inks[code]!
      const swell = code >= 4 && code <= 6 ? pulse : 0
      const glint = code >= 5 ? wet : 0
      rgba[4*i] = channel(r + swell + glint)
      rgba[4*i + 1] = channel(g + swell + glint)
      rgba[4*i + 2] = channel(b + glint)
      rgba[4*i + 3] = 255
    }
    return true
  }
  return { rgba, step }
}
