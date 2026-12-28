import { Group } from 'three'
import { Cut, PI, define, instance, nightOnly, tile, type V } from '../kit.ts'

const ROUND = 14
/** Half as wide as the lids part, half as high, and how far the ball stands out of them. */
const WIDE = 0.15, HIGH = 0.088, BALL = 0.118

/**
 * R446: the eye at the gap, for a man five metres off in a dark room: a ball in its lids, red as nothing else there is, a slit in it. `variant` 1: of one that eats plants, its slit
 * lies. Its front is +Z; `open`: how far its lids are apart, 0 to 1, and past 1 how much narrower its slit is, to 2.
 */
export default define('opening.eye', (press, variant) => {
  if (!press.night) return nightOnly(press, { open: 1 })
  const ball = new Cut(press), slit = new Cut(press), root = new Group()
  // The iris in three rings, wet and lit; a dark rim; the slit apart, for it narrows.
  const ring = (m: Cut, from: number, to: number, z0: number, z1: number, ink: string): void => {
    for (let i = 0; i < ROUND; i++) {
      const p = (r: number, z: number, k: number): V => { const a = (2 * PI * k) / ROUND; return [r * Math.cos(a), r * Math.sin(a), z] }
      m.quad(ink, p(from, z0, i), p(from, z0, i + 1), p(to, z1, i + 1), p(to, z1, i))
    }
  }
  ball.surface = tile.stop
  ring(ball, 0, 0.042, BALL, BALL - 0.004, '#ff6a2a')
  ring(ball, 0.042, 0.078, BALL - 0.004, BALL - 0.02, '#f0341c')
  ball.surface = tile.leaflet
  ring(ball, 0.078, 0.092, BALL - 0.02, BALL - 0.034, '#2a0d0a')
  ring(ball, 0.092, 0.17, BALL - 0.034, 0, '#7d7466')
  slit.surface = tile.leaflet
  const lie = (x: number, y: number): V => (variant === 1 ? [y, x, BALL + 0.004] : [x, y, BALL + 0.004])
  slit.quad('#050406', lie(0, -0.072), lie(0.02, 0), lie(0, 0.072), lie(-0.02, 0))
  ball.surface = tile.lit
  ball.at([-0.036, 0.034, BALL + 0.005], 0.3, () => ball.panel('#ffffff', 0, 0, 0, 0.022, 0.016))
  /** A lid: from the brow to its edge, which is an arc of the almond the two of them leave open. */
  const lids = [1, -1].map((s) => {
    const m = new Cut(press), n = 8
    m.surface = tile.leaflet
    const row = (r: number, z: number): V[] => Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [u * WIDE * (1 + 0.42 * r), s * HIGH * (Math.sqrt(1 - u * u * 0.98) * (1 - r) + r * (2.1 - 0.7 * u * u)), z - 0.05 * Math.abs(u)] })
    const edge = row(0, 0.128), fold = row(0.3, 0.142), brow = row(1, 0.03)
    for (let i = 0; i < n; i++) { m.quad('#4b453c', edge[i]!, edge[i + 1]!, fold[i + 1]!, fold[i]!); m.quad(i % 2 ? '#2c2925' : '#36322c', fold[i]!, fold[i + 1]!, brow[i + 1]!, brow[i]!) }
    return m.finish(false)
  })
  const eye = ball.finish(false), pupil = slit.finish(false)
  root.add(eye, pupil, ...lids)
  return instance(root, { open: 2 }, (_clip, t) => {
    const parts = Math.min(1, Math.max(0, t)), narrow = 1 - 0.62 * Math.min(1, Math.max(0, t - 1))
    lids.forEach((l, k) => { l.position.y = (k === 0 ? -1 : 1) * HIGH * 0.96 * (1 - parts) })
    if (variant === 1) pupil.scale.set(1, narrow, 1)
    else pupil.scale.set(narrow, 1, 1)
  })
})
