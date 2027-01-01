/** The blood at the edges of his eyes (hurtVeins.ts) is the one sign that he is wounded. */
import { describe, expect, it } from 'vitest'
import { createHurtVeins } from './hurtVeins.ts'

describe('the blood at the edges', () => {
  const [W, H] = [320, 180], veins = createHurtVeins(W, H)
  /** How much of it there is at that second, over two beats of his heart. */
  const much = (seconds: number, mend?: number): number => {
    let all = 0
    for (let i = 0; i < 24; i++) { veins.step({ seconds: seconds + (i * 2 * 60) / 104 / 24, reducedMotion: false, ...(mend === undefined ? {} : { mend }) }); for (let k = 3; k < veins.rgba.length; k += 4) all += veins.rgba[k]! }
    return all / 24 / 255 / (W * H)
  }
  // 2027-01-01: it thinned out again after half a minute with the wound as it was; three players of four wrote "waiting heals", and one lay still for it for 106 seconds.
  it('settles once, with the blow, and then stays as it is for as long as the wound does', () => {
    const blow = much(0), rest = much(7)
    expect(blow).toBeGreaterThan(rest)
    expect(rest).toBeGreaterThan(0.02)
    for (const seconds of [12, 20, 35, 60, 180, 900]) expect(Math.abs(much(seconds) / rest - 1), `after ${seconds} seconds`).toBeLessThan(0.03)
  })
  it('goes when he is dressed, within a second', () => {
    much(60)
    expect(much(60, 1.2)).toBe(0)
  })
  it('leaves the middle of the picture clear', () => {
    much(60)
    for (let y = H / 2 - 50; y < H / 2 + 50; y++) for (let x = W / 2 - 100; x < W / 2 + 100; x++) expect(veins.rgba[4 * (y * W + x) + 3]).toBe(0)
  })
})
