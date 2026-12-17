import { Cut, PI, cream, define, flat, footprint, gold, green, ink, instance, paper, red, sea, tile, type V } from '../kit.ts'
import { asphalt, shoulder } from '../arrival.ts'

// Coordinates below are from the survey line. Keep all the inlay below Y .074
// in the scene so people, flagposts and cars share the ordinary stencil pass.
function apron(m: Cut) {
  m.surface = tile.walk
  flat(m, paper, 0, 0, 10.5, 22, 21)
  for (const s of [-1, 1]) {
    m.quad(paper, [s * 11, 0, 10], [s * 16, 0, 15], [s * 16, 0, 21], [s * 11, 0, 21])
    m.surface = tile.enamel
    flat(m, gold, s * 10.56, 0.005, 5, 0.88, 10)
    m.quad(gold, [s * 10.12, 0.005, 10], [s * 11, 0.005, 10], [s * 16, 0.005, 15], [s * 15.12, 0.005, 15])
    flat(m, gold, s * 15.56, 0.005, 18, 0.88, 6)
    // Follow the two brass strips in the hall, fanning out to meet the bus.
    for (const [x, w, col] of [[6.53, 0.92, gold], [7.38, 0.25, sea]] as const) {
      flat(m, col, s * x, 0.005, 4.5, w, 9)
      const edge = (dx: number, z: number): V => [s * (x + dx + (z - 9) * 0.38), 0.005, z]
      m.quad(col, edge(-w / 2, 9), edge(w / 2, 9), edge(w / 2, 20), edge(-w / 2, 20))
    }
    for (let i = 0; i < 6; i++)
      m.at([s * (2.5 + i * 1.27), 0.01, 9 + i * 1.78], PI / 4,
        () => flat(m, i % 2 ? gold : red, 0, 0, 0, 0.93, 0.93))
    m.surface = tile.walk
  }
  // Two prints stepping up to the round print already on the hall floor.
  m.surface = tile.enamel
  for (const [x, z, angle] of [[-1.14, 10.7, 0.18], [1.06, 15.91, -0.21]] as const) {
    m.disc(cream, x, 0.006, z, 2.25, 2.25)
    m.disc(gold, x, 0.009, z, 1.94, 1.94)
    m.at([x, 0.014, z], angle, () => m.label(footprint, 0, 0, 0, 2.46, 2.61), 1, 0, -PI / 2)
  }
  flat(m, sea, 0, 0.009, 20.35, 30.3, 0.9)
  for (let x = -14; x <= 14; x += 2) flat(m, paper, x, 0.013, 20.35, 1, 0.9)
}

// Racetrack with two semicircular returns. One continuous dark ribbon is
// still legible when the whole court occupies only about thirty pixels.
function loop(m: Cut) {
  const belt = (r: number, y: number, col: string) => {
    flat(m, col, 0, y, 31, 21, 2 * r)
    for (const s of [-1, 1]) {
      const p = (i: number): V => [s * (10.5 + r * Math.sin(PI * i / 12)), y, 31 + r * Math.cos(PI * i / 12)]
      for (let i = 0; i < 12; i++) m.tri(col, [s * 10.5, y, 31], p(i), p(i + 1))
    }
  }
  belt(10.76, 0, shoulder)
  belt(10, 0.004, asphalt)
  belt(4.28, 0.008, paper)
  belt(3.87, 0.011, green)
  belt(3.24, 0.014, '#76b64b')
  // An inbound lane, two banks of three stalls and a raised crossing.
  flat(m, shoulder, 0, 0.001, 44.5, 12, 7)
  flat(m, asphalt, 0, 0.006, 44, 9, 8)
  for (const s of [-1, 1]) {
    flat(m, '#648760', s * 5.73, 0.004, 47.5, 0.54, 1)
    flat(m, paper, s * 4.1, 0.009, 45.5, 0.19, 5)
    flat(m, '#465966', s * 2.1, 0.009, 45.5, 2.1, 5)
    flat(m, shoulder, s * 10, 0.001, 43, 10.4, 8)
    flat(m, asphalt, s * 10, 0.006, 43, 10, 7)
    for (let i = 0; i < 4; i++) flat(m, paper, s * (5.28 + i * 3.14), 0.011, 43.86, 0.16, 5.12)
    for (let i = 0; i < 3; i++) flat(m, cream, s * (6.85 + i * 3.14), 0.011, 46.12, 2.03, 0.38)
    for (let i = 0; i < 5; i++) flat(m, paper, s * 17.4, 0.011, 28.8 + 1.1 * i, 5.25, 0.52)
  }
  flat(m, '#ffdb76', 0, 0.01, 45, 0.32, 5)
  // A yellow bus bay and a trace of kerb around the planting.
  for (let i = 0; i < 7; i++) flat(m, gold, -10.6 + i * 2, 0.008, 24.87, 1.28, 0.22)
  for (let i = -5; i <= 5; i++)
    for (const s of [-1, 1]) flat(m, red, 2 * i, 0.016, 31 + 4.08 * s, 0.96, 0.39)
}

function flight(m: Cut) {
  // Spilled fan of tickets in the lee of the posts. The skid starts in
  // the stop box, cuts the paint and continues onto the drive.
  m.surface = tile.leaflet
  for (const [x, z, yaw] of [[-2, 9, 0.46], [3.71, 11, -0.21], [-0.42, 16.14, -0.91], [-1.82, 19.66, 0.31]] as const) {
    m.at([x, 0.018, z], yaw, () => {
      for (let j = 0; j < 4; j++) m.at([0.29 * j, 0.002 * j, 0.2 * Math.cos(j * 2)], j * 2.13, () => {
        flat(m, paper, 0, 0, 0, 0.26, 0.55)
        flat(m, red, 0, 0.001, 0.13, 0.26, 0.12)
      })
    })
  }
  m.surface = tile.enamel
  for (const x of [-0.85, 0.85]) {
    const path: V[] = [[-6, 0.021, 23 + x], [7, 0.021, 23.9 + x], [12, 0.021, 24 + x],
      [17 - x, 0.021, 28], [16 - x, 0.021, 34], [11, 0.021, 38 - x], [4, 0.021, 39 - x], [x, 0.021, 48]]
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!, b = path[i]!
      const d = Math.hypot(a[0] - b[0], a[2] - b[2])
      const p = (v: V, sign: number): V => v[2] === 48 ? [v[0] - sign * 0.17, v[1], 48] : [
        v[0] + sign * (a[2] - b[2]) * 0.14 / d, v[1], v[2] + sign * (b[0] - a[0]) * 0.14 / d,
      ]
      m.quad(ink, p(a, -1), p(a, 1), p(b, 1), p(b, -1))
    }
  }
}

export default define('ground.forecourt', press => {
  const m = new Cut(press)
  m.at([0, 0, -24], 0, () => {
    apron(m)
    loop(m)
    if (m.night) flight(m)
  })
  return instance(m.finish(false))
})
