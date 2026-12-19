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
  [0,0,0], [5,1,2], [10,1,3], [14,1,3], [19,2,4], [24,2,4], [28,4,4], [30,8,7], [31,16,13], [31,27,23],
] as const

// Sweep a round brush along the knots. Keep the deepest impression at
// junctions, so a fork has one lip and no seams between its arms.
function stroke(field: Float32Array, width: number, height: number, path: Stroke) {
  const sx = width / 320, sy = height / 180
  const dab = (cx: number, cy: number, radius: number) => {
    const reach = radius + 1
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

// One side of a vessel catches the light, the other falls into shadow.
// A pin of paper and a lower red reflection give beads their round section.
function shade(field: Float32Array, width: number, i: number, drop: boolean) {
  const d = field[i]!
  if (d < -.78) return 0
  if (d < -.22) return 1
  const above = i >= width ? field[i - width]! : d
  const left = i % width ? field[i - 1]! : d
  // The gradient spans a different fraction of a brush at other print sizes.
  const light = (d - above) * .8 * (field.length / width / 180) + (d - left) * .6 * (width / 320)
  if (drop) {
    if (d < .04) return 1
    if (light > .78 && d > .92 && d < 2.35) return 9
    if (light > .62 && d > .61) return 8
    if (d < .94) return light < -.35 ? 7 : 5
    return d > 2.5 ? 2 : 4
  }
  if (d < .38) return light > .48 ? 6 : 4
  if (d < 1.65) return light > .76 ? 7 : light > .05 ? 5 : 3
  if (d < 3.8) return light < -.58 ? 5 : 3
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
  for (let i = 0; i < field.length; i++) {
    colours[i] = shade(drops, width, i, true) || shade(field, width, i, false)
  }
  for (const line of last) stroke(field, width, height, line)
  const death = new Uint8Array(field.length)
  for (let i = 0; i < death.length; i++) {
    death[i] = field[i]! > 8 ? Math.max(1, colours[i]! - 3) : shade(field, width, i, false) || colours[i]!
  }
  return { colours, death }
}

/**
 * Build once per night print size. Wrap rgba in one ImageData. step
 * overwrites that buffer and reports whether the canvas needs updating.
 */
export function createBlood(columns: number, rows: number) {
  const { colours, death } = paint(columns, rows)
  const rgba = new Uint8ClampedArray(columns * rows * 4)
  // Share the byte order of the caller's ImageData. One word copy per
  // pixel, including transparent black on a backward seek from death.
  const output = new Uint32Array(rgba.buffer)
  const palette = new Uint8ClampedArray(inks.length * 4)
  const words = new Uint32Array(palette.buffer)
  const channel = (value: number) => Math.round(Math.min(31, value) * 255 / 31)
  // On narrow prints squeeze the side branches into the margin of
  // the lifted paper. Always keep at least a small cut on either side.
  const half = columns / 2
  const side = columns * .16
  const margin = Math.min(side, Math.max(columns * .065, half - rows * .58))
  const sourceX = new Int32Array(columns)
  let previous: number | undefined
  function step(frame: BloodFrame) {
    const { seconds, fatal, reducedMotion, mend = 0 } = frame
    const beats = frame.beats ?? Math.max(0, seconds - .35) * 2 / bloodPeriod
    const pulse = reducedMotion || mend > 0 || fatal ? 0 : Math.round(1 - Math.cos(Math.PI * beats))
    const wet = !reducedMotion && !fatal && !mend ? Math.max(0, 3 - Math.floor(Math.max(0, seconds) * 15)) : 0
    const retreat = fatal ? 0 : Math.max(0, Math.min(30, Math.floor(mend * 30 / bloodMend)))
    // Two bits each for pulse and glint, five for the retreat.
    const key = fatal ? -1 : (reducedMotion ? 512 : 0) + retreat * 16 + wet * 4 + pulse
    if (key === previous) return false
    previous = key
    const pixels = fatal ? death : colours
    const pull = reducedMotion ? 0 : (retreat / 30) ** 1.65
    const alpha = Math.round(255 * (reducedMotion ? 1 - retreat / 30 : Math.min(1, (30 - retreat) / 8)))
    for (let code = 1; code < inks.length; code++) {
      const [r, g, b] = inks[code]!
      const swell = code >= 4 && code <= 6 ? pulse : 0
      const glint = code >= 5 ? wet : 0
      palette[4 * code] = channel(r + swell + glint)
      palette[4 * code + 1] = channel(g + swell + glint)
      palette[4 * code + 2] = channel(b + glint)
      palette[4 * code + 3] = alpha
    }
    // Pull the whole network out. The shorter pull at the foot
    // accounts for the shallower cut below the paper.
    for (let x = 0; x < columns; x++) {
      const edge = Math.min(x + .5, columns - x - .5)
      const inset = edge < margin
        ? edge * side / margin
        : side + (edge - margin) * (half - side) / (half - margin)
      const source = Math.floor(inset + (half - inset) * .31 * pull)
      sourceX[x] = x < half ? source : columns - 1 - source
    }
    for (let y = 0; y < rows; y++) {
      const dy = rows / 2 - y - .5
      const line = (y + Math.round(dy * (dy > 0 ? .40 : .14) * pull)) * columns
      for (let x = 0; x < columns; x++) {
        output[y * columns + x] = words[pixels[line + sourceX[x]!]!]!
      }
    }
    return true
  }
  return { rgba, step }
}
