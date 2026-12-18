// Run with node src/lookspage/ground/measure.ts [file ...]. The widest
// photographs use the same 30-degree lens centred over each survey.
import { execFileSync } from 'node:child_process'
import { applyIso, createIsoCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
const width = 1440,
  height = 900
const camera = createIsoCamera()
for (const file of process.argv.slice(2)) {
  const image = execFileSync('convert', [file, '-depth', '8', 'rgb:-'], { maxBuffer: width * height * 3 + 1024 })
  const small = file.includes('small-')
  const w = small ? 288 : 720,
    d = small ? 192 : 480
  applyIso(camera, { target: { x: w / 2, z: d / 2 }, step: 8 }, width / height)
  // Most common green in quiet 12px squares. Allow neighbouring
  // colours within 20 RGB levels so a ramp isn't counted as a change
  // of scenery merely because it crosses a histogram bin.
  const blocks: number[][] = []
  for (let y = 0; y < height; y += 12)
    for (let x = 0; x < width; x += 12) {
      const mean = [0, 0, 0]
      let sq = 0
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 12; j++)
          for (let k = 0; k < 3; k++) {
            const v = image[3 * ((y + j) * width + x + i) + k]!
            mean[k]! += v / 144
            sq += (v * v) / 144
          }
      const [r, g, b] = mean as [number, number, number]
      if (g > r + 10 && g > b + 30 && sq - r * r - g * g - b * b < 14 * 14) blocks.push(mean)
    }
  let same = 0,
    rgb = ''
  for (const [r, g, b] of blocks) {
    let n = 0
    for (const p of blocks) if ((p[0]! - r!) ** 2 + (p[1]! - g!) ** 2 + (p[2]! - b!) ** 2 <= 400) n++
    if (n > same) {
      same = n
      rgb = [r, g, b].map((v) => Math.round(v!)).join(',')
    }
  }
  const [r, g, b] = rgb.split(',').map(Number)
  let within = 0
  for (let i = 0; i < image.length; i += 3)
    if ((image[i]! - r!) ** 2 + (image[i + 1]! - g!) ** 2 + (image[i + 2]! - b!) ** 2 <= 400) within++
  // Trace first sustained blue on rays normal to each survey side.
  // Count stretches at least 48 m long that stay within 3 m of a chord.
  let straight = 0,
    observed = 0
  const bySide = []
  for (let side = 0; side < 4; side++) {
    const reaches: number[] = []
    for (let i = 0; i < (side % 2 ? d : w); i++) {
      let streak = 0,
        found = NaN
      for (let j = 0; j < 125; j++) {
        const p = isoScreenAt(camera, width, height, [i, w + j, i, -j][side]!, [-j, i, d + j, i][side]!)
        const x = Math.floor(p.x),
          y = Math.floor(p.y)
        if (x < 0 || x >= width || y < 0 || y >= height) break
        const k = (y * width + x) * 3
        streak = image[k]! < 114 && image[k + 1]! > 125 && image[k + 2]! > 163 ? streak + 1 : 0
        if (streak >= 4) {
          found = j - 3
          break
        }
      }
      reaches.push(found)
    }
    const trace = reaches.map((_, i) => reaches.slice(Math.max(i - 2, 0), i + 3).sort((a, b) => a - b)[2]!)
    const line = new Set<number>()
    for (let i = 0; i < trace.length - 48; i++) {
      const a = trace[i]!,
        slope = (trace[i + 48]! - a) / 48
      if (trace.slice(i, i + 49).every((y, j) => Math.abs(y - a - j * slope) < 3 * Math.hypot(1, slope)))
        for (let k = i; k <= i + 48; k++) line.add(k)
    }
    straight += line.size
    observed += trace.filter(Number.isFinite).length
    bySide.push(line.size)
  }
  console.log(file, {
    rgb,
    same,
    dominant: within / (width * height),
    flat: same / ((width * height) / 144),
    straight,
    observed,
    share: straight / observed,
    bySide,
  })
}
