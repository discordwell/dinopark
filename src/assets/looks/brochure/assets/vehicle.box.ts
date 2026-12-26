import { course } from '../architecture.ts'
import { Cut, cream, define, glass, gold, ink, instance, paper, red, sea } from '../kit.ts'
import { tyre } from '../wheel.ts'

/** Seconds its ramp takes down or up. */
export const RAMP_SECONDS = 1.4
/**
 * R391: the van another park fetches an animal in. A teal cab and a high cream box with a gold band and a row of air slits; the back is a ramp that comes
 * down, and behind it is straw. Its nose is toward +Z.
 */
export default define('vehicle.box', (press) => {
  const m = new Cut(press), W = 2.5, tail = -3.55, box = 4.9
  for (const s of [-1, 1]) for (const z of [-2.5, -1.55, 2.45]) tyre(m, s, 1.08, z, 0.46)
  m.box(ink, 0, 0.62, 0, 2.2, 0.26, 6.9)
  // The box: open behind, its floor in straw.
  const mid = tail + box / 2, top = 3.42, floor = 0.78
  for (const s of [-1, 1]) {
    m.box(cream, s * (W / 2 - 0.06), (floor + top) / 2, mid, 0.12, top - floor, box)
    m.box(gold, s * (W / 2), 1.5, mid, 0.05, 0.36, box)
    for (let i = 0; i < 5; i++) m.box(ink, s * (W / 2), 2.75, tail + 0.75 + i * 0.85, 0.05, 0.3, 0.5)
  }
  m.box(cream, 0, (floor + top) / 2, tail + box - 0.06, W, top - floor, 0.12)
  m.box(red, 0, top + 0.05, mid, W + 0.1, 0.14, box + 0.1)
  m.box(gold, 0, floor, mid, W - 0.2, 0.08, box)
  // The cab, lower, with its glass before it.
  m.at([0, 0, 2.35], 0, () => {
    course(m, sea, 0.6, 1.0, 2.3, 2.2, 0.2)
    course(m, sea, 1.6, 0.72, 2.1, 1.7, 0.24)
    m.box(glass, 0, 1.92, 0.86, 1.7, 0.5, 0.06)
    for (const s of [-1, 1]) { m.box(glass, s * 1.05, 1.92, 0.05, 0.06, 0.46, 0.9); m.box(paper, s * 0.8, 0.98, 1.1, 0.36, 0.26, 0.06) }
    m.box(paper, 0, 0.72, 1.12, 2.1, 0.16, 0.1)
  })
  m.shadowShape((c) => { c.box(ink, 0, 2, mid, W, 3, box); c.box(ink, 0, 1.3, 2.35, 2.3, 1.7, 2.2) })
  // The ramp, hung at the floor's edge: up it is the back of the box.
  const r = new Cut(press), high = top - floor
  r.box(cream, 0, high / 2, 0, W - 0.1, high, 0.1)
  for (let i = 0; i < 5; i++) r.box(gold, 0, 0.35 + i * 0.5, 0.07, W - 0.5, 0.08, 0.06)
  const body = m.finish(), ramp = r.finish()
  ramp.position.set(0, floor, tail + 0.02)
  body.add(ramp)
  // Down it lies on the ground a little behind the van.
  const down = Math.PI / 2 + Math.asin(floor / high) - 0.03
  return instance(body, { closed: RAMP_SECONDS, open: RAMP_SECONDS }, (clip, seconds) => {
    const u = Math.min(1, Math.max(0, seconds / RAMP_SECONDS)), e = u * u * (3 - 2 * u)
    ramp.rotation.x = -(clip === 'open' ? e : 1 - e) * down
  })
})
