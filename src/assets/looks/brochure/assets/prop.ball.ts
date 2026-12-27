import { Cut, define, instance, PI, type V } from '../kit.ts'

const R = 0.36, GORES = 12, RINGS = 8
const canvas = '#e2d3a6', faded = '#cdbb8c', red = '#b4452c', worn = '#c96a4b', seam = '#5a4632'

// An animal's play ball (R418), as tall as a man's knee, its middle the origin: six gores of canvas, every third of them red, a dark seam between, and where it has been carried in a mouth four holes.
export default define('prop.ball', (press) => {
  const m = new Cut(press)
  const at = (i: number, j: number, r = R): V => {
    const a = (2 * PI * i) / GORES, b = PI * (j / RINGS)
    return [r * Math.sin(b) * Math.sin(a), r * Math.cos(b), r * Math.sin(b) * Math.cos(a)]
  }
  for (let i = 0; i < GORES; i++) for (let j = 0; j < RINGS; j++) {
    const gore = Math.floor(i / 2), col = gore % 3 === 0 ? ((i * 5 + j * 3) % 7 === 0 ? worn : red) : (i * 3 + j * 5) % 6 === 0 ? faded : canvas
    m.quad(col, at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j))
  }
  // The seams, a hair over the skin.
  for (let i = 0; i < GORES; i += 2) for (let j = 1; j < RINGS - 1; j++) m.beam(seam, at(i, j, R + 0.002), at(i, j + 1, R + 0.002), 0.018, 0.006)
  for (const [i, j] of [[3.3, 3.2], [4.1, 3.4], [3.5, 4.5], [4.2, 4.6]] as const) {
    const [x, y, z] = at(i, j, R + 0.004)
    m.at([x, y, z], Math.atan2(x, z), () => m.panel('#2a2018', 0, 0, 0, 0.035, 0.05), 1, 0, -Math.asin(y / R))
  }
  return instance(m.finish(), {}, () => {})
})
