import type { AssetInstance } from '../../../contract/assets.ts'
import { instance, type Cut, type V, paper, red, tile } from './ink.ts'

// The hold plays on the dead mechanism. Its one-second track is addressed
// by restored share, including when the player lets go. Day stays at rest.
/**
 * Look lane, round eleven (stranger F, notes/play/breach-f/165.jpg: "a relay with all five lamps lit can still not
 * be done"): how many of a box's `windows` are lit at a hold's `share`: one for each whole part held, so all are
 * lit only when the relay comes on, and the count agrees with the HUD's bar, marked in the same parts. They lit
 * at the part's start (a ceiling), and the last one lit with a sixth of the hold still to go.
 */
export const windowsLit = (share: number, windows: number): number => Math.floor(share * windows + 1e-9)

export function withHold(asset: AssetInstance, seek?: (share: number) => void) {
  let previous = 0
  return instance(asset.root, { dead: 1, on: 1, hold: 1 }, (clip, t) => {
    asset.setPose(clip, t)
    const share = clip === 'on' ? 1 : clip === 'hold' ? Math.min(1, Math.max(0, t)) : 0
    if (share !== previous) seek?.(share)
    previous = share
  })
}

// Only the operable breaker carries this pilot and warning.
export function pilot(m: Cut, on: boolean) {
  m.surface = on ? tile.lit : tile.enamel
  m.post(on ? paper : '#070f15', 0, 0, 0, .248, .244, .21, 6)
}

export function highVoltage(m: Cut) {
  m.tri('#070f15', [-.22, -.16, 0], [.22, -.16, 0], [0, .27, 0])
  m.tri(red, [-.175, -.135, .002], [.175, -.135, .002], [0, .2, .002])
  m.quad(paper, [-.059, -.02, .004], [.016, -.02, .004], [.046, .091, .004], [-.025, .091, .004])
  m.tri(paper, [-.025, -.128, .004], [.069, .013, .004], [-.028, .013, .004])
}

// Surveyed centres of the cable, including elbows and the drop off a step.
// The short porcelain collars give a black line a direction on dark paving.
export function feedCable(m: Cut, path: readonly V[]) {
  const before = m.surface
  m.surface = tile.leaflet
  for (let i = 1; i < path.length; i++) {
    const [x, y, z] = path[i - 1]!, [u, v, w] = path[i]!
    const distance = Math.hypot(u - x, v - y, w - z)
    if (!distance) continue
    const point = (d: number): V => [x + (u - x) * d / distance, y + (v - y) * d / distance, z + (w - z) * d / distance]
    m.beam('#25323a', point(0), point(distance), .14)
    for (let d = .2; d < distance - .12; d += 1.18) m.beam(paper, point(d), point(d + .12), .155)
  }
  m.surface = before
}
