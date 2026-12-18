/**
 * The round-seven strangers heard two members die for them and saw neither: the hit lands behind you as
 * often as ahead. R123: for the scene the drawn eye turns to the man spent for you, holds about two
 * seconds of the rules' clock on his face, and turns back.
 */
import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { WITNESS } from '../../core/data/look.ts'
import { createWitness, fallShare, witnessed } from './witness.ts'

const member: EntityView = { key: 'member:2', asset: 'person.detail', at: { x: 0, y: 0, z: 3.5 }, facing: Math.PI, clip: 'death', clipTime: 0.5, scale: 1, length: null, tint: 'none' }
const view = (seconds: number | null): FirstPersonView =>
  ({
    camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: seconds },
    entities: [member],
    ...(seconds !== null ? { intercept: { member: 'member:2', by: null, seconds } } : {}),
  }) as unknown as FirstPersonView

describe('the eye turns to the member spent for you', () => {
  it('turns from where you look to him behind you, holds on his face about two seconds, and gives your aim back', () => {
    // You look along -Z (yaw 0); he fell 3.5 m behind you (+Z), so to face him is a half turn.
    expect(witnessed(view(0)).camera.yaw).toBeCloseTo(0)
    for (const s of [WITNESS.inSeconds, 1, WITNESS.holdUntilSeconds]) {
      const held = witnessed(view(s)).camera
      expect(Math.abs(Math.cos(held.yaw) + 1)).toBeLessThan(1e-9)
      // His face, a little below the eye at 3.5 m.
      expect(held.pitch).toBeCloseTo(Math.atan2(1.8 * WITNESS.aimHeight - 1.65, 3.5))
    }
    expect(WITNESS.holdUntilSeconds - WITNESS.inSeconds).toBeGreaterThanOrEqual(1.5)
    expect(witnessed(view(WITNESS.holdUntilSeconds + WITNESS.outSeconds)).camera).toMatchObject({ yaw: 0, pitch: 0 })
    // No scene (a hit you took yourself, or one he lived), no turn.
    expect(witnessed(view(null)).camera.yaw).toBe(0)
  })

  // Found on the built page (compact, first-timer, 380 s): a triceratops that struck from 0.7 m, between you and him, filled the frame while he fell behind it.
  it('draws the eye back from him until a large one at arm\'s length fits the frame, and only a large one', () => {
    const trike: EntityView = { ...member, key: 'actor:1', asset: 'animal.triceratops', at: { x: 0, y: 0, z: 0.7 }, clip: 'attack' }
    const scene = (by: EntityView, s: number) => witnessed({ ...view(s), entities: [member, by], intercept: { member: 'member:2', by: by.key, seconds: s } } as FirstPersonView).camera
    const back = scene(trike, 1)
    // Back along his line to you (he is at +Z), so the animal stands well inside the frame's height.
    expect(back.at.z).toBeLessThan(-1.5)
    expect(back.at.x).toBeCloseTo(0)
    expect(scene(trike, WITNESS.holdUntilSeconds + WITNESS.outSeconds).at.z).toBeCloseTo(0)
    const raptor: EntityView = { ...trike, key: 'actor:7', asset: 'animal.velociraptor', at: { x: 0, y: 0, z: 4.5 } }
    expect(scene(raptor, 1).at).toEqual({ x: 0, y: 1.65, z: 0 })
  })

  // Round five, step 2 (lane/actors round four, compact, screen player, 612 s): when he fell behind you the eye was
  // given back where you had looked, and the raptor busy on him (the one thing to shoot) was behind you for its
  // four seconds.
  it('turns your aim to him as his scene begins, once, so the eye is given back facing him', () => {
    const turns: number[] = []
    const pitches: number[] = []
    const witness = createWitness((d, p) => {
      turns.push(d)
      pitches.push(p)
    })
    const at = (s: number, yaw: number) => witness({ ...view(s), camera: { ...view(s).camera, yaw } })
    // He fell behind you (+Z); you looked along -Z.
    expect(at(0, 0).camera.yaw).toBeCloseTo(0)
    expect(turns).toHaveLength(1)
    expect(Math.abs(Math.cos(turns[0]!) + 1)).toBeLessThan(1e-9)
    // And down to his face, so he and what is on him stand clear of the hands once the eye is given back.
    expect(pitches[0]).toBeCloseTo(Math.atan2(1.8 * WITNESS.aimHeight - 1.65, 3.5))
    // From the next tick the rules' yaw faces him, and the eye still comes round from where you looked.
    const faced = turns[0]!
    const half = at(WITNESS.inSeconds / 2, faced).camera.yaw
    expect(Math.abs(Math.sin(half))).toBeGreaterThan(0.5)
    for (const s of [1, WITNESS.holdUntilSeconds, WITNESS.holdUntilSeconds + WITNESS.outSeconds]) expect(Math.abs(Math.cos(at(s, faced).camera.yaw) + 1)).toBeLessThan(1e-9)
    expect(turns).toHaveLength(1)
    // The next member's scene turns again; no scene, no turn.
    witness(view(null))
    expect(turns).toHaveLength(1)
    at(0.1, 0)
    expect(turns).toHaveLength(2)
  })

  it('plays his fall across the scene: in by the blow, standing under it through the hold, down by its end', () => {
    expect(fallShare(0)).toBe(0)
    expect(fallShare(1)).toBeLessThan(0.4)
    expect(fallShare(WITNESS.holdUntilSeconds)).toBe(1)
    expect(fallShare(9)).toBe(1)
  })
})
