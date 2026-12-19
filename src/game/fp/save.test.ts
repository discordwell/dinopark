/**
 * Addendum 15 (the owner, 2026-12-19: "Larger threats are stunned and damaged but not killed"): the rules lay a stunned
 * animal where Astra's scene lays it (src/core/guardScene.ts stunDownAt, from GUARD_SCENE.stunDown), so it rises where it fell.
 */
import { describe, expect, it } from 'vitest'
import { Object3D } from 'three'
import { stageStun, stunTracks, type LargeAnimal } from '../../assets/looks/brochure/stun.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { GUARD_SCENE } from '../../core/data/look.ts'
import { stunDownAt } from '../../core/guardScene.ts'
import type { GuardScene } from '../../contract/view.ts'
import { placeOf, playSave } from './save.ts'

const rig = (): AssetInstance => ({ root: new Object3D(), clips: [], setPose: () => {}, clipLength: () => 0, dispose: () => {} })

describe('a stunned animal lies where the scene lays it', () => {
  it('is where the art lays it down, for each large animal, each side and any look', () => {
    for (const species of Object.keys(stunTracks) as LargeAnimal[])
      for (const mirror of [false, true])
        for (const yaw of [0, 1.1, -2.5]) {
          const you = { x: 12, z: -30 }
          const animal = rig()
          // Drawn where the screen stands the scene (save.ts placeOf: GUARD_SCENE.frame's lean and ahead).
          const placed = placeOf({ kind: 'stun', species, mirror, fits: true, holdSeconds: 16 }, you, 0, yaw)
          stageStun(rig(), animal, species, placed.mark, placed.yaw, GUARD_SCENE.beats.saveApex.down + 5, mirror, undefined, 16)
          const down = stunDownAt(you, yaw, species, mirror)
          expect(Math.hypot(animal.root.position.x - down.at.x, animal.root.position.z - down.at.z), `${species} ${mirror}`).toBeLessThan(1e-9)
          // The rules' yaw faces -Z at 0; the drawn body's front is +Z turned by its rotation.
          const off = animal.root.rotation.y - (down.facing + Math.PI)
          expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(1e-9)
        }
  })
})

// Round thirteen (R154: the striker stands in your frame when it strikes; the brief: "the scene starts there"): measured on
// the scripted players' saves over the three parks (tools/actors/framed.ts), the animal was drawn 2.1 to 4.8 m from where it
// had struck on the scene's first frame, Astra's mark standing it a step off your eye wherever it had been.
describe('the animal of a man\'s scene begins where it struck', () => {
  const struck = { x: 3.1, y: 0.2, z: -41.4, yaw: 2.2 }
  const scenes: Extract<GuardScene, { kind: 'pack' }>[] = [
    { kind: 'pack', hunter: 'animal.velociraptor', clip: 'saveSide', mirror: true, fits: true },
    { kind: 'pack', hunter: 'animal.dilophosaurus', clip: 'saveAhead', mirror: false, fits: true },
  ]
  for (const scene of scenes)
    it(`stays there until his shot, comes to Astra's track by its leap, and never jumps (${scene.hunter} ${scene.clip})`, () => {
      const placed = placeOf(scene, { x: 2, z: -40 }, 0, 0.3)
      const base = { member: 'member:1', by: 'actor:4', scene, ...placed, start: 0, guard: rig() }
      const drawn = (seconds: number, from: typeof struck | null) => {
        const animal = rig()
        playSave({ ...base, animal, struck: from }, seconds)
        return animal.root
      }
      const atHit = drawn(0, struck)
      expect(Math.hypot(atHit.position.x - struck.x, atHit.position.z - struck.z)).toBeLessThan(1e-9)
      expect(atHit.rotation.y).toBeCloseTo(struck.yaw, 9)
      expect(drawn(GUARD_SCENE.windUp, struck).position.distanceTo(atHit.position)).toBeLessThan(1e-9)
      // By its leap it is wholly on her track.
      const leap = GUARD_SCENE.windUp + GUARD_SCENE.beats[scene.clip].leap
      expect(drawn(leap, struck).position.distanceTo(drawn(leap, null).position)).toBeLessThan(1e-9)
      // A frame at 30 a second carries it no faster than a raptor's leap (12 m/s), never the metres it jumped.
      for (let t = 0; t < leap; t += 1 / 30) expect(drawn(t + 1 / 30, struck).position.distanceTo(drawn(t, struck).position)).toBeLessThan(12 / 30)
    })
})
