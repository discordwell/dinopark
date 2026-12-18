/**
 * The night's animals (actors.ts, docs/art/looks/brochure.md "### Night life"): each animal looking
 * at you shows its own pair at its own head, a neighbour that is not looking shows none, and one
 * warning you is drawn back from the lens while the rules keep its place.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { Vector3, type Mesh, type MeshBasicMaterial } from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, Glint } from '../../contract/view.ts'
import { HUNTER_EDGE, WITNESS } from '../../core/data/look.ts'
import { createActors, spoorStills } from './actors.ts'
import { cellAt, penId } from '../../core/ids.ts'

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
    // Found playing (seed 2 careful, r8-p-c14): a leaper a member shot lay dead at 1.2 m, facing you, the eye inside its head.
    const shot = place(actors, { ...animal('actor:3', 'animal.dilophosaurus', 0, 1.2, Math.PI, 'death'), clipTime: 0 })
    expect(shot.root.position.z).toBeGreaterThan(1.2 + 2.5)
  })

  // Lane/actors round two: a corpse eased back from the lens as it fell on you slid on along the ground as
  // you walked up to it again, since the ease followed your gap.
  it('keeps a corpse where it was drawn as it fell, however you pass it again, and leaves one first seen lying where it lies', () => {
    const actors = createActors()
    const at = (you: { x: number; z: number }, key: string, z: number, clipTime: number) => {
      actors.begin({ ...view([]), camera: { ...view([]).camera, at: { x: you.x, y: 1.65, z: you.z } } })
      return place(actors, { ...animal(key, 'animal.dilophosaurus', 0, z, Math.PI, 'death'), clipTime }).root.position.clone()
    }
    const fell = at({ x: 0, z: 0 }, 'actor:3', 1.2, 0)
    for (const you of [{ x: 0, z: -5 }, { x: 3, z: 0 }, { x: 0, z: 0.5 }, { x: -2, z: 4 }]) expect(at(you, 'actor:3', 1.2, 30).distanceTo(fell)).toBeLessThan(1e-9)
    // First seen lying, ten seconds after it died: it stays where the rules lay it as you walk right up to it.
    for (const z of [-20, -3, 0.2]) expect(at({ x: 0, z }, 'actor:4', 1.2, 10).distanceTo(new Vector3(0, 0, 1.2))).toBeLessThan(1e-9)
  })

  // lane/actors round two (tools/actors/seen.ts): the rules keep most animals 50 to 150 m off the route,
  // past the 34 m far plane, so a whole night showed one in a few dozen of its seconds.
  it('draws an animal past the fog\'s first metres as a shape, past the far plane on its own line of sight, and gives its colours back when it comes in', () => {
    const actors = createActors()
    const eye = new Vector3(0, 1.65, 0)
    const mats = (a: AssetInstance) => {
      const out: unknown[] = []
      a.root.traverse((o) => 'material' in o && out.push(o.material))
      return out
    }
    actors.begin(view([]))
    const e = animal('actor:0', 'animal.stegosaurus', 30, 70, 0, 'walk')
    const steg = getAsset(e.asset, assetSpec(e.asset).size, 0, 'breach')
    made.push(steg)
    const own = mats(steg)
    const at = (x: number, z: number) => {
      steg.root.position.set(x, 0, z)
      steg.root.scale.setScalar(1)
      actors.placed({ ...e, at: { x, y: 0, z } }, steg)
    }
    at(30, 70)
    const where = steg.root.position.clone()
    // Inside the far plane, on the line from the eye to where the rules stand it, scaled to cover what it would there.
    expect(where.distanceTo(eye)).toBeLessThan(34)
    const along = new Vector3(30, 0, 70).sub(eye).normalize()
    expect(where.clone().sub(eye).normalize().distanceTo(along)).toBeLessThan(1e-9)
    expect(steg.root.scale.x).toBeCloseTo(where.distanceTo(eye) / new Vector3(30, 0, 70).distanceTo(eye), 9)
    expect(mats(steg)).not.toEqual(own)
    // Come in to 12 m: where the rules stand it, at its own size, in its own colours.
    at(0, 12)
    expect(steg.root.position.distanceTo(new Vector3(0, 0, 12))).toBeLessThan(1e-9)
    expect(mats(steg)).toEqual(own)
    // At 28 m, where the fog has begun to eat it, it is a shape where it stands, lit pool or not.
    actors.begin({ ...view([]), lamps: [{ key: 'lamp:9', at: { x: 0, y: 6.07, z: 30 }, colour: 0xffffff, on: true }] })
    at(0, 28)
    expect(steg.root.position.distanceTo(new Vector3(0, 0, 28))).toBeLessThan(1e-9)
    expect(mats(steg)).not.toEqual(own)
  })

  it('stages the bite on the mark at scale 1, its large one taking the small one, lit by the one post', () => {
    const actors = createActors()
    const mark = { x: 40, y: 0, z: 60 }
    const bite = { large: 'tyrannosaurus' as const, mark, facing: Math.PI, seconds: 3.1 + 0.62 }
    actors.begin({ ...view([]), opening: { beat: 'outside', doorShut: null, caught: 0, mapRaised: false, moments: [], bite } })
    // The view's own placement (an enlarged prey far off) is replaced by the kit's.
    const large = place(actors, { ...animal('opening:large', 'animal.apex', 0, 0, 0, 'attack'), clipTime: 0.6 })
    const small = place(actors, { ...animal('opening:small', 'animal.gallimimus', 9, 9, 0, 'death'), scale: 2.5 })
    for (const a of [large, small]) {
      expect(a.root.scale.x).toBe(1)
      expect(Math.hypot(a.root.position.x - mark.x, a.root.position.z - mark.z)).toBeLessThan(8)
    }
    // In its jaws: within a body's length of the large one's head.
    const head = large.root.getObjectByName('skull') ?? large.root.getObjectByName('head')!
    expect(head.getWorldPosition(new Vector3()).distanceTo(small.root.position)).toBeLessThan(4)
    const post = place(actors, { ...animal('opening:post', 'prop.lamp', mark.x + 3.2, mark.z + 1.35, Math.PI * 1.5, 'on'), asset: 'prop.lamp' })
    expect(post).toBeDefined()
    const lights = actors.lights()
    expect(lights.length).toBeGreaterThan(0)
    for (const [x, , z] of lights) expect(Math.hypot(x - mark.x, z - mark.z)).toBeLessThan(5)
    // The large one looks up at you after the bite: its eyes join the batch.
    actors.begin({ ...view([]), opening: { beat: 'map', doorShut: null, caught: 0, mapRaised: false, moments: [], bite: { ...bite, seconds: 3.1 + 1.6 } } })
    place(actors, { ...animal('opening:large', 'animal.apex', 0, 0, 0, 'eat'), clipTime: 0 })
    place(actors, animal('opening:small', 'animal.gallimimus', 9, 9, 0, 'death'))
    expect(actors.pairs()).toHaveLength(1)
  })

  // Found playing (lane/actors, seed 2 careful, r8-p-c14): the tick a dilophosaurus' leap landed, the member
  // killed it and it was drawn standing dead 1.2 m from the eye, so the frame was the inside of its head.
  // R123: the scene holds about two seconds of the rules' clock: the leaper stays on him through the hold, and he goes down by its end.
  it('holds the leaper at the shoulder of the guard who steps into it, off the lens, through the scene\'s hold, and lets it go after', () => {
    const actors = createActors()
    const stage = (seconds: number) => {
      actors.begin({ ...view([]), intercept: { member: 'member:2', by: 'actor:7', seconds } })
      // You at the origin looking +Z; the leaper landed dead 1.2 m ahead; the guard falls 3.5 m ahead, facing you.
      const raptor = place(actors, { ...animal('actor:7', 'animal.velociraptor', 0, 1.2, Math.PI, 'death'), clipTime: seconds })
      place(actors, { ...animal('member:2', 'person.detail', 0, 3.5, Math.PI, 'death'), asset: 'person.detail', clipTime: seconds })
      return raptor.root.position
    }
    const early = stage(0.1)
    expect(Math.hypot(early.x, early.z)).toBeGreaterThan(3.5)
    for (const held of [0.45, 1, 1.25]) {
      const contact = stage(held)
      expect(Math.hypot(contact.x, contact.z - 3.5)).toBeLessThan(2.2)
    }
    // After the kit's strike it lies on its own line from you, drawn back off the lens.
    const after = stage(WITNESS.holdUntilSeconds)
    expect(after.x).toBeCloseTo(0)
    expect(after.z).toBeGreaterThan(2)
  })

  // Round three, step 2 (strangers C and D: "raptor packs were never seen alive before they hit"): the
  // striker waited 8 to 12 m off in the dark, eyes only. Out of any pool, the body under the eyes is a pale shape.
  it('draws an animal whose eyes are on you a pale shape at the edge of the light, and gives its own colours back in a pool, close in or calm', () => {
    const actors = createActors()
    const colours = (a: AssetInstance) => {
      const out = new Set<number>()
      a.root.traverse((o) => {
        const m = (o as Mesh).material as MeshBasicMaterial | undefined
        if ((o as Mesh).isMesh && m && !Array.isArray(m)) out.add(m.color?.getHex() ?? -1)
      })
      return out
    }
    const raptor = animal('actor:3', 'animal.velociraptor', 0, 10, Math.PI, 'attack')
    const hunting = (lamps: FirstPersonView['lamps'] = []) => actors.begin({ ...view([{ key: 'actor:3', kind: 'marked' }]), lamps })
    hunting()
    const a = place(actors, raptor)
    expect(colours(a)).toEqual(new Set([HUNTER_EDGE.colour]))
    // A post's pool over it: its own colours.
    hunting([{ key: 'lamp:1', at: { x: 2, y: 4, z: 10 }, colour: 0xffffff, on: true }])
    actors.placed(raptor, a)
    expect(colours(a).has(HUNTER_EDGE.colour)).toBe(false)
    // In the eye's own light, and calm, too.
    hunting()
    a.root.position.set(0, 0, 4)
    actors.placed({ ...raptor, at: { x: 0, y: 0, z: 4 } }, a)
    expect(colours(a).has(HUNTER_EDGE.colour)).toBe(false)
    a.root.position.set(0, 0, 10)
    actors.begin(view([]))
    actors.placed(raptor, a)
    expect(colours(a).has(HUNTER_EDGE.colour)).toBe(false)
  })

  it('leaves spoor once at a clear broken side bay of each loose pen, never on the gate\'s edge, and lets a pushed-out grille take its bay', () => {
    const still = (key: string, asset: AssetName, x: number, z: number, facing = 0): EntityView => ({ ...animal(key, asset, x, z, facing, null) })
    // A pen from x 0 to 24, z 0 to 24: gate and a broken bay on the south edge (+Z out), broken bays north and east.
    const stills = [
      still('pen:1:gate', 'gate.pen', 12, 24, 0),
      still('pen:1:broken:south:0', 'fence.broken', 4, 24, 0),
      still('pen:1:broken:north:0', 'fence.broken', 4, 0, Math.PI),
      still('pen:1:broken:east:0', 'fence.broken', 24, 4, Math.PI / 2),
      // A palm right outside the north bay.
      still('tree:a', 'plant.areca', 4, -3),
      still('ground:a', 'ground.park', 4, -3),
    ]
    const pens = (species: 'velociraptor' | 'triceratops' | 'gallimimus', state: 'loose' | 'held' = 'loose') =>
      [{ pen: penId(1), species, state, cause: { kind: 'fence' as const, pen: penId(1) }, cells: [cellAt(0, 0)!] }]
    const raptor = spoorStills(stills, pens('velociraptor')).filter((e) => e.asset === 'prop.spoor')
    expect(raptor).toHaveLength(1)
    // Not the gate's edge, not the north bay the palm blocks: the east one, 3.3 m out.
    expect(raptor[0]).toMatchObject({ key: 'spoor:pen:1', variant: 1, at: { x: expect.closeTo(27.3), z: expect.closeTo(4) } })
    const trike = spoorStills(stills, pens('triceratops'))
    expect(trike.some((e) => e.key === 'pen:1:broken:east:0')).toBe(false)
    expect(trike.find((e) => e.asset === 'prop.spoor')).toMatchObject({ variant: 2, at: { x: 24, z: 4 } })
    expect(spoorStills(stills, pens('gallimimus')).some((e) => e.asset === 'prop.spoor')).toBe(false)
    expect(spoorStills(stills, pens('velociraptor', 'held')).some((e) => e.asset === 'prop.spoor')).toBe(false)
  })

})
