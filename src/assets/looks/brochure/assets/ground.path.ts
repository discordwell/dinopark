import { portrait } from '../wildlife.ts'
import { corner, cornerWalk } from '../corner/index.ts'
import { define, Cut, cream, ink, instance, paper, PI, tile, arrow, banner } from '../kit.ts'

function leaflet(m: Cut, x: number, z: number, angle: number, size: number, fold: number) {
  m.at(
    [x, 0.004, z],
    angle,
    () => {
      m.surface = tile.leaflet
      m.panel(cream, 0, 0, 0, 0.48, 0.68)
      m.label(m.night ? portrait(0) : banner, 0, 0, 0.002, 0.44, 0.63, true)
      m.at([-0.235, 0, 0.002], fold * 0.012, () => {
        m.panel(paper, -0.182, 0, 0, 0.37, 0.68)
        m.label(arrow, -0.175, 0.14, 0.002, 0.3, 0.14)
        for (let j = 0; j < 5; j++) m.panel(ink, -0.19, -0.034 - j * 0.054, 0.002, 0.24, 0.015)
      })
    },
    size,
    0,
    -PI / 2,
  )
}

// 0 is full paving for squares and scalable strips. Otherwise bits N,E,S,W open
// eight-metre branches on the 24 m cell. The tile's edges share world-space UVs.
export default define('ground.path', (press, variant) => {
  const m = new Cut(press)
  // R350: a square of a corner, or one beside it.
  if (variant >= 32) {
    cornerWalk(m, variant, corner)
    return instance(m.finish(false))
  }
  const mask = variant & 15
  const y = 0
  function paving(x: number, z: number, w: number, d: number, color?: string) {
    m.surface = color ? tile.enamel : tile.walk
    if (m.night && color) m.surface = tile.kerb
    if (m.night && !mask) m.surface = tile.paving
    m.quad(color ?? paper, [x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d])
  }
  if (!mask) paving(0, 0, 12, 12)
  else {
    paving(0, 0, 3.5, 3.5)
    for (let i = 0; i < 4; i++)
      m.at([0, 0, 0], (-i * PI) / 2, () => {
        const joins = (mask & (1 << i)) !== 0
        if (joins) paving(0, -7.75, 3.5, 4.25)
        else {
          paving(0, -3.59, 3.5, 0.09, paper)
          paving(0, -3.84, 3.5, 0.16, '#da8856')
        }
        for (const sign of [-1, 1]) {
          const side = (mask & (1 << (i + sign + 4) % 4)) !== 0
          if (sign === 1 && joins && side) paving(sign * 3.75, -3.75, 0.25, 0.25)
          else if (sign === 1) paving(sign * 3.75, -3.75, 0.25, 0.25, '#f6ab57')
          if (!joins) continue
          paving(sign * 3.59, -8, 0.09, 4, paper)
          for (let j = 0; j < 8; j++) paving(sign * 3.84, -4.5 - j, 0.16, 0.5, j % 4 ? '#da8856' : '#ffbe67')
        }
      })
  }
  m.surface = tile.enamel
  if (m.night && variant & 16) {
    leaflet(m, -9.24, -1.73, 0.39, 1.38, 0.46)
    leaflet(m, -7.18, -0.5, -0.83, 0.71, 0.15)
    leaflet(m, -7.44, 0.16, 1.29, 0.94, 1.3)
    leaflet(m, -3.41, -2.15, 2.07, 0.99, 0.1)
    leaflet(m, 1.11, -7.26, -0.41, 1.26, 0.31)
    leaflet(m, -0.54, -7.64, 0.97, 1.07, 1.04)
  }
  return instance(m.finish(false))
})
