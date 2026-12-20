/**
 * Look round nineteen (05 rule 3; the owner, 2026-12-19: "yes you can take a hit yourself."): hurt rims the frame in
 * blood, unlike the haze of an animal that has seen you (soft, bright, one side, pulsing) and R139's strike mark (hard
 * slashes on one side, blinking): all four edges, still, the middle of the frame clear.
 */
import { describe, expect, it } from 'vitest'
import { Object3D } from 'three'
import { bloodMend, createBlood, flinchHeld, flinchSeconds, hurtVariant } from '../../assets/looks/brochure/index.ts'
import { HURT_EDGE, HURT_HELD, NIGHT_PRINT } from '../../core/data/look.ts'
import { createRim } from './hurt.ts'
import type { SoundCue } from '../../contract/view.ts'

const [W, H] = [320, NIGHT_PRINT.rows]

// Look round twenty-nine (R181 (1)): the blood is the artist's (art/blood createBlood) at the print's own size.
describe('hurt, the frame bloodied', () => {
  it('stands in from all four edges at the hit and leaves the middle of the frame clear', () => {
    const blood = createBlood(W, H)
    expect(blood.step({ seconds: 0 })).toBe(true)
    const alpha = (x: number, y: number) => blood.rgba[4 * (y * W + x) + 3]!
    const edge = (xs: number[], ys: number[]) => xs.some((x) => ys.some((y) => alpha(x, y) > 0))
    const span = (n: number) => Array.from({ length: n }, (_, i) => i)
    expect(edge(span(W), [0, 1, 2])).toBe(true)
    expect(edge(span(W), [H - 1, H - 2, H - 3])).toBe(true)
    expect(edge([0, 1, 2], span(H))).toBe(true)
    expect(edge([W - 1, W - 2, W - 3], span(H))).toBe(true)
    for (let y = H / 2 - 20; y < H / 2 + 20; y++) for (let x = W / 2 - 40; x < W / 2 + 40; x++) expect(alpha(x, y)).toBe(0)
  })
})

// Astra's art/stun ("Look"): the hurt hands and rifle are the kit's hurtVariant, and its flinch runs flinchSeconds on the
// group under the eye, which is identity again from then on (fpScreen.ts samples it there every frame after).
describe('the hurt hands and the flinch', () => {
  it('are the kit\'s: its variant, its length, and the group under the eye whole after it', () => {
    expect(HURT_HELD.variant).toBe(hurtVariant)
    expect(HURT_HELD.flinchSeconds).toBe(flinchSeconds)
    const mount = new Object3D()
    flinchHeld(mount, 0.1)
    expect(mount.position.length()).toBeGreaterThan(0.01)
    flinchHeld(mount, HURT_HELD.flinchSeconds)
    expect(mount.position.length()).toBeCloseTo(0, 6)
    expect(Math.abs(mount.rotation.x) + Math.abs(mount.rotation.y) + Math.abs(mount.rotation.z)).toBeCloseTo(0, 6)
  })
})

// Look round twenty-three (stranger Q's finding 12, sprawling 306 and 349: "player.hurt with no red frame in the next
// frame"): the rules hurt you and mend you in the same tick in a lit station (acts/breach.ts: resolveHits, then mend), and
// a man's save can clear the hurt a tick after it; the rim followed the rules' hurt alone and never showed.
describe('the rim heard and seen together', () => {
  const heard: SoundCue[] = [{ sound: 'player.hurt', at: null, volume: 1 }]
  const frames = (rim: ReturnType<typeof createRim>, seconds: number, held = false) => {
    const out: (number | null)[] = []
    for (let t = 0; t < seconds; t += 0.1) out.push(rim({ sounds: [] }, 0.1, held)?.opacity ?? null)
    return out
  }
  it('stands for a hurt mended in the tick it lands, then withdraws over the kit\'s bloodMend', () => {
    const rim = createRim()
    expect(rim({ sounds: heard }, 0.1, false)).toEqual({ seconds: 0, opacity: 1 })
    const after: ({ mend?: number } | null)[] = []
    for (let t = 0; t < 3; t += 0.1) after.push(rim({ sounds: [] }, 0.1, false))
    const full = after.filter((f) => f !== null && f.mend === undefined).length
    expect(full * 0.1).toBeGreaterThanOrEqual(HURT_EDGE.leastSeconds - 0.15)
    const mending = after.filter((f) => f !== null && f.mend !== undefined).map((f) => f!.mend!)
    expect(mending.length * 0.1).toBeCloseTo(bloodMend, 0)
    expect(mending).toEqual([...mending].sort((a, b) => a - b))
    expect(after.at(-1)).toBeNull()
    // A fresh hit cancels the withdrawal.
    const again = createRim()
    again({ sounds: heard }, 0.1, false)
    for (let t = 0; t < HURT_EDGE.leastSeconds + 0.3; t += 0.1) again({ sounds: [] }, 0.1, false)
    expect(again({ hurt: { seconds: 0 }, sounds: heard }, 0.1, false)).toEqual({ seconds: 0, opacity: 1 })
  })
  // Look round thirty-one (actors' round twenty-one, exposed's save: veins at full through the scene's first second read as
  // "I am being hurt" over a man taking the hit for you): faint from the scene's first frame.
  it('stays through a man\'s scene for you, faint from its first frame so the scene is not framed in blood, and leaves once he is down', () => {
    const rim = createRim()
    rim({ hurt: { seconds: 0 }, sounds: heard }, 0.1, false)
    const scene = frames(rim, 4, true)
    expect(scene.every((o) => o !== null)).toBe(true)
    expect(scene.every((o) => o === HURT_EDGE.inScene)).toBe(true)
    // A hurt heard on the scene's own frame: faint too.
    expect(createRim()({ sounds: heard }, 0.1, true)?.opacity).toBe(HURT_EDGE.inScene)
    expect(frames(rim, 3).at(-1)).toBeNull()
    // Kept hurt by the rules through his scene, the same.
    const kept = createRim()
    expect(kept({ hurt: { seconds: 2 }, sounds: [] }, 0.1, true)?.opacity).toBe(HURT_EDGE.inScene)
    expect(kept({ hurt: { seconds: 2.1 }, sounds: [] }, 0.1, false)?.opacity).toBe(1)
  })
  it('follows the rules while they keep you hurt, and shows nothing with no hurt heard or kept', () => {
    expect(createRim()({ sounds: [] }, 0.1, false)).toBeNull()
    expect(createRim()({ hurt: { seconds: 20 }, sounds: [] }, 0.1, false)).toEqual({ seconds: 20, opacity: 1 })
  })
})
