/**
 * The night's animals (actors.ts, docs/art/looks/brochure.md "### Night life"): each animal looking
 * at you shows its own pair at its own head, a neighbour that is not looking shows none, and one
 * warning you is drawn back from the lens while the rules keep its place.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, Glint } from '../../contract/view.ts'
import { createActors } from './actors.ts'

const made: AssetInstance[] = []
afterEach(() => made.splice(0).forEach((a) => a.dispose()))

const animal = (key: string, asset: AssetName, x: number, z: number, facing: number, clip: EntityView['clip']): EntityView =>
  ({ key, asset, at: { x, y: 0, z }, facing, clip, clipTime: 1.14, scale: 1, length: null, tint: 'none' })
const view = (glints: readonly Glint[]): FirstPersonView =>
  ({ camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, entities: [], lamps: [], lighting: 'breachNight', rain: false, hud: {} as FirstPersonView['hud'], sounds: [], moments: [], glints, opening: null })

/** Places and poses an entity as the entity layer does, then hands it to the actors. */
function place(actors: ReturnType<typeof createActors>, e: EntityView): AssetInstance {
  const a = getAsset(e.asset, assetSpec(e.asset).size, 0, 'breach')
  made.push(a)
  a.root.position.set(e.at.x, e.at.y, e.at.z)
  a.root.rotation.set(0, e.facing, 0)
  if (e.clip) a.setPose(e.clip, e.clipTime)
  actors.placed(e, a)
  return a
}

describe('the night animals', () => {
  it('reads each pair from its own head, so two neighbours cannot trade eyes', () => {
    const actors = createActors()
    // Two raptors side by side 10 m ahead (+Z), both facing you; only the right one has noticed you.
    const left = animal('actor:0', 'animal.velociraptor', -0.8, 10, Math.PI, 'idle')
    const right = animal('actor:1', 'animal.velociraptor', 0.8, 10, Math.PI, 'warn')
    actors.begin(view([{ key: 'actor:1', kind: 'marked' }]))
    place(actors, left)
    place(actors, right)
    const pairs = actors.pairs()
    expect(pairs).toHaveLength(1)
    const [pair] = pairs
    expect(pair!.marked).toBe(true)
    // Both eyes at the right raptor's head: right of the middle, at a raptor's head height, level.
    for (const eye of [pair!.left, pair!.right]) {
      expect(eye.x).toBeGreaterThan(0.3)
      expect(eye.y).toBeGreaterThan(1.2)
    }
    expect(Math.abs(pair!.left.y - pair!.right.y)).toBeLessThan(0.05)
    // A new frame starts with none until the view names one again.
    actors.begin(view([]))
    place(actors, right)
    expect(actors.pairs()).toEqual([])
  })

  it('draws a warning animal back from the lens close in, and leaves one far off and one turned away where the rules stand them', () => {
    const actors = createActors()
    actors.begin(view([]))
    const near = place(actors, animal('actor:0', 'animal.dilophosaurus', 0, 3, Math.PI, 'warn'))
    expect(near.root.position.z).toBeGreaterThan(3.5)
    const far = place(actors, animal('actor:1', 'animal.dilophosaurus', 0, 20, Math.PI, 'warn'))
    expect(far.root.position.distanceTo(new Vector3(0, 0, 20))).toBeLessThan(1e-9)
    const away = place(actors, animal('actor:2', 'animal.dilophosaurus', 0, 3, 0, 'warn'))
    expect(away.root.position.distanceTo(new Vector3(0, 0, 3))).toBeLessThan(1e-9)
  })
})
