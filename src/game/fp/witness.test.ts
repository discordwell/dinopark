/**
 * The round-seven strangers heard two members die for them and saw neither: the hit lands behind you as
 * often as ahead. Round eight (R132 (2)): the night-local strangers saw them, but "The game cut to each as they
 * died, with no hands on screen. I took each cut for my own death". The view stays the player's own: a man who
 * falls off the middle of the frame turns your own look to him, a share a frame through the input as the mouse
 * would, and the frame drawn is the rules' eye throughout.
 */
import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { WITNESS } from '../../core/data/look.ts'
import { createWitness, fallShare, sceneTurn, witnessed } from './witness.ts'

const member: EntityView = { key: 'member:2', asset: 'person.detail', at: { x: 0, y: 0, z: 3.5 }, facing: Math.PI, clip: 'death', clipTime: 0.5, scale: 1, length: null, tint: 'none' }
const view = (seconds: number | null, yaw = 0, at = member.at): FirstPersonView =>
  ({
    camera: { at: { x: 0, y: 1.65, z: 0 }, yaw, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: seconds },
    entities: [{ ...member, at }],
    ...(seconds !== null ? { intercept: { member: 'member:2', by: null, seconds } } : {}),
  }) as unknown as FirstPersonView

/** The screen's witness over a scene drawn at `fps`, the rules' yaw taking each turn the frame after it is asked (the next tick). */
function played(fps: number, start: number, at = member.at) {
  const asked: { yaw: number; pitch: number }[] = []
  const witness = createWitness((yaw, pitch) => asked.push({ yaw, pitch }))
  let yaw = start
  const drawn: number[] = []
  for (let s = 0; s <= WITNESS.holdUntilSeconds + WITNESS.outSeconds; s += 1 / fps) {
    const before = asked.length
    const shown = witness(view(s, yaw, at))
    drawn.push(shown.camera.yaw)
    // The frame drawn is the rules' own eye, never one the witness made up.
    expect(shown.camera.yaw).toBe(yaw)
    for (const turn of asked.slice(before)) yaw += turn.yaw
  }
  return { asked, drawn, yaw }
}

describe('a man spent for you is seen with your own eyes', () => {
  it('swings nothing when he falls in the middle of what you look at, and only lowers a look that is over him', () => {
    // He fell 3.5 m ahead (-Z), a little to the right, while you looked level along -Z.
    const ahead = { x: 0.5, y: 0, z: -3.5 }
    const lowered = sceneTurn(view(0, 0, ahead))!
    expect(lowered.yaw).toBe(0)
    expect(lowered.pitch).toBeCloseTo(Math.atan2(1.8 * WITNESS.aimHeight - 1.65, Math.hypot(0.5, 3.5)))
    // Already looking down at him: nothing.
    const down = { ...view(0, 0, ahead), camera: { ...view(0, 0, ahead).camera, pitch: lowered.pitch } }
    expect(sceneTurn(down)).toBeNull()
  })

  // night-local-2 (relay 2): "every time one of my detail died my hold broke and my view was swung away"; -3: "the detail were
  // with me all along, behind me, and died where I stood holding E. I never once looked back for them."
  it('turns your own look to him when he falls behind you, as a turn, not a cut, and gives every degree of it to the rules', () => {
    const turn = sceneTurn(view(0))!
    expect(Math.abs(Math.abs(turn.yaw) - Math.PI)).toBeLessThan(1e-9)
    // Down to his middle, so as he goes down he stays above the hands.
    expect(turn.pitch).toBeCloseTo(Math.atan2(1.8 * WITNESS.aimHeight - 1.65, 3.5))
    // A half turn takes long enough to be seen as one at 24 frames a second, and is done well before he is down.
    expect(turn.seconds * 24).toBeGreaterThanOrEqual(8)
    expect(turn.seconds).toBeLessThan(WITNESS.holdUntilSeconds / 3)
    for (const fps of [8, 24, 60]) {
      const { asked, drawn, yaw } = played(fps, 0)
      // All of it, in steps over the frames, and no frame turns more than a third of the way.
      expect(Math.abs(Math.cos(yaw) + 1)).toBeLessThan(1e-9)
      expect(asked.length).toBeGreaterThan(1)
      if (fps >= 24) expect(Math.max(...asked.map((a) => Math.abs(a.yaw)))).toBeLessThan(Math.PI / 3)
      // And nothing is turned back.
      expect(Math.abs(Math.cos(drawn.at(-1)!) + 1)).toBeLessThan(1e-9)
    }
  })

  it('leaves the mouse yours: a turn of your own during his scene stays where you put it', () => {
    const asked: number[] = []
    const witness = createWitness((yaw) => asked.push(yaw))
    witness(view(0.1, 0))
    // You turned away by 1 rad yourself; the witness asks only its own share, never back to where it would have you.
    const own = 1
    const given = asked.reduce((a, b) => a + b, 0)
    witness(view(0.3, given + own))
    const all = asked.reduce((a, b) => a + b, 0)
    expect(Math.abs(all)).toBeLessThanOrEqual(Math.PI + 1e-9)
    expect(witnessed(view(0.3, 0)).camera.yaw).toBe(0)
  })

  it('turns again for the next man, and not for a scene seen from its end', () => {
    const asked: number[] = []
    const witness = createWitness((yaw) => asked.push(yaw))
    witness(view(WITNESS.holdUntilSeconds + 0.1))
    expect(asked).toHaveLength(0)
    witness(view(null))
    witness(view(0.05))
    expect(asked).toHaveLength(1)
  })

  it('plays his fall across the scene: in by the blow, standing under it, down by its end', () => {
    expect(fallShare(0)).toBe(0)
    expect(fallShare(1)).toBeLessThan(0.4)
    expect(fallShare(WITNESS.holdUntilSeconds)).toBe(1)
    expect(fallShare(9)).toBe(1)
  })
})
