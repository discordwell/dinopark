import { Cut, define, flat, gold, instance, paper, red, tile, type V } from '../kit.ts'

// The gravel starts exactly at the survey line. The planting is outside
// it, below even the guest rail. A corner mitres every course at 45°.
export default define('ground.verge', (press, variant) => {
  const m = new Cut(press)
  const corner = variant === 1
  const gate = variant === 2 || variant === 3
  const left = corner ? 12 : variant === 2 ? -1 : -12
  const right = variant === 3 ? 1 : 12
  if (m.night) flat(m, '#58965c', 0, 0, 0, 24, 24)
  const profile = [
    [0, 0.015, paper],
    [0.6, 0.015, '#e6b773'],
    [2.45, 0.015, '#125946'],
    [2.95, 0.64, '#2b9553'],
    [3.58, 0.95, '#50b250'],
    [5.58, 0.95, '#25824e'],
    [6.38, 0.62, '#125946'],
    [6.97, 0.015, '#326e49'],
    [8.26, 0.015, '#326e49'],
  ] as const
  for (let i = 0; i < profile.length - 1; i++) {
    const p = (j: number, side: number): V => {
      const [d, h] = profile[j]!
      return [side ? corner ? 12 - d : right : left, h, 12 - d]
    }
    const col = profile[i]![2]
    m.quad(col, p(i, 0), p(i, 1), p(i + 1, 1), p(i + 1, 0))
    if (corner) {
      const q = (j: number): V => [p(j, 0)[2], p(j, 0)[1], 12]
      m.quad(col, q(i), q(i + 1), p(i + 1, 1), p(i, 1))
    }
  }
  if (gate) {
    // Two half aprons meet at the centre line of the two-cell hall.
    const side = variant === 2 ? -1 : 1
    m.surface = tile.walk
    flat(m, paper, side * 6.5, 0.021, 6.5, 11, 11)
    const curve = (i: number, r: number, y: number): V => {
      const angle = i * Math.PI / 24
      return [side * (12 - Math.cos(angle) * r), y, 1 - Math.sin(angle) * r]
    }
    for (let i = 0; i < 12; i++) {
      m.tri(paper, [side * 12, 0.021, 1], curve(i, 11, 0.021), curve(i + 1, 11, 0.021))
      m.surface = tile.enamel
      m.quad(gold, curve(i, 10.2, 0.037), curve(i + 1, 10.2, 0.037), curve(i + 1, 11, 0.037), curve(i, 11, 0.037))
      m.surface = tile.walk
    }
    m.surface = tile.enamel
    flat(m, gold, side * 1.4, 0.037, 6.5, 0.8, 11)
    m.box(red, side * 0.14, 0.46, 7.5, 1.92, 0.92, 5.1)
    m.box(gold, side * 0.14, 0.92, 7.5, 1.96, 0.08, 5.16)
  }
  return instance(m.finish(false))
})
