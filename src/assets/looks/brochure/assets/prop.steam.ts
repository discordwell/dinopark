import { Group } from 'three'
import { Cut, define, instance, PI, tile, type V } from '../kit.ts'

/** So many wisps, each up in so long, so high; and it goes thin between these seconds. */
const WISPS = 7, RISES = 3.4, HIGH = 1.5, THINS = [6.4, 9.2] as const

// What goes up from where a large animal lay till a moment ago (R418): wisps out of the hollow in the straw, its middle the origin on the ground, `on` the seconds since he looked; fewer and thinner, and then none.
export default define('prop.steam', (press) => {
  const root = new Group(), wisps = Array.from({ length: WISPS }, (_, k) => {
    const m = new Cut(press)
    m.surface = tile.interlock
    const edge = (i: number, s: number): V => { const t = i / 6, w = 0.02 + 0.075 * Math.sin(PI * t) ** 2; return [0.16 * Math.sin(t * 4.2 + k) + s * w, 0.62 * t, 0.08 * Math.sin(t * 5 + k * 1.7) + s * w * 0.5] }
    for (let i = 0; i < 6; i++) m.quad(i % 2 ? '#7d8a88' : '#93a09c', edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1))
    const w = m.finish(false)
    root.add(w)
    return w
  })
  return instance(root, { on: 1e9 }, (_, t) => wisps.forEach((w, k) => {
    const u = ((t / RISES + k / WISPS) % 1 + 1) % 1, left = 1 - Math.min(1, Math.max(0, (t - THINS[0]) / (THINS[1] - THINS[0]))), a = 2.4 * k
    const size = Math.sin(PI * u) * left * (k / WISPS < left ? 1 : 0)
    w.visible = size > 0.04
    w.position.set((0.25 + 0.4 * ((k * 0.37) % 1)) * Math.sin(a), 0.1 + HIGH * u, (0.25 + 0.4 * ((k * 0.37) % 1)) * Math.cos(a))
    w.scale.set(size * (1 + u), size, size * (1 + u))
    w.rotation.y = a + 0.7 * t
  }))
})
