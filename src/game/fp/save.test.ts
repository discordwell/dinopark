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
import { placeOf } from './save.ts'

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
