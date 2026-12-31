/**
 * The night's look (R242): whole in every clip the rules
 * can ask of an animal, and a hunter's feet stay where they fall while its body goes over them.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import type { Does } from '../../contract/prowl.ts'
import { COPIES, bornScale, lookOf, type Genes } from '../../core/data/genes.ts'
import { CHOMP } from '../../core/data/opening.ts'
import { SPECIES } from '../../core/data/species.ts'
import { PROWL_LOOK } from '../../core/data/prowl.ts'
import { groundOf, sampleAt, surfaceAt } from '../../core/land/ground.ts'
import { coatInk } from '../../assets/looks/brochure/index.ts'
import { cellCentreWorld } from '../../core/ids.ts'
import { breachScenery, breachView } from '../../core/view/firstPersonView.ts'
import { legGaps } from '../../../tools/look/feetOf.ts'
import { nightAtTheDoor } from '../../../tools/play/night.ts'
import { beastBones } from './beast.ts'
import { HORNED } from './beasts.ts'
import { BONE, cutBody } from './body.ts'
import { earth } from './earth.ts'
import { makeHorror } from './index.ts'
import { plateSpots } from './namePlates.ts'
import { roofBy } from './rain.ts'
import { RAPTOR } from './species.ts'

const animal = (asset: AssetName, z: number, clip: EntityView['clip'], clipTime: number, facing = Math.PI): EntityView =>
  ({ key: 'actor:1', asset, at: { x: 0, y: 0, z }, facing, clip, clipTime, scale: 1, length: null, tint: 'none' })
const view = (struck: readonly string[] = []): FirstPersonView =>
  ({ camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: Math.PI, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, entities: [], lamps: [], lighting: 'breachNight', rain: true, hud: {}, sounds: [], moments: [], glints: [], struck } as unknown as FirstPersonView)

function look() {
  const camera = new T.PerspectiveCamera(52, 16 / 9, 0.09, 34)
  camera.position.set(0, 1.65, 0)
  camera.lookAt(0, 1.65, 10)
  camera.updateMatrixWorld(true)
  const root = new T.Group()
  return { root, horror: makeHorror({ camera, root, viewport: new T.Vector2(320, 180), still: [], scenery: {} }) }
}
const put = (a: AssetInstance, e: EntityView): void => {
  a.root.position.set(e.at.x, e.at.y, e.at.z)
  a.root.rotation.set(0, e.facing, 0)
  if (e.clip) a.setPose(e.clip, e.clipTime)
}
const bodyIn = (root: T.Object3D): T.SkinnedMesh => {
  let found: T.SkinnedMesh | undefined
  root.traverse((o) => void ((o as T.SkinnedMesh).isSkinnedMesh && (found = o as T.SkinnedMesh)))
  if (!found) throw new Error('no body was drawn')
  return found
}

/** One frame of an animal under the look, with what the view says of it. */
function drawn(asset: AssetName, more: Partial<FirstPersonView> = {}, genes?: Genes) {
  const { root, horror } = look()
  const kind = Object.values(SPECIES).find((k) => k.asset === asset)!.id
  const traits = genes && lookOf(kind, genes)
  const a = getAsset(asset, assetSpec(asset).size, 0, 'breach', traits)
  root.add(a.root)
  const e = { ...animal(asset, 8, 'idle', 0.3), ...(traits ? { traits, scale: bornScale(traits) } : {}) }
  horror.begin({ ...view(), ...more } as FirstPersonView, 1)
  put(a, e)
  horror.animal(e, a)
  return { root, horror, a, e }
}
const uniform = (m: T.Mesh, name: string): { x: number; y: number; z: number; w: number } => (m.material as T.ShaderMaterial).uniforms[name]!.value as never

describe('an animal of its own in the dark (R307)', () => {
  it('wears both the colours it hatched in: a coat of two was lost at night', () => {
    for (const asset of ['animal.velociraptor', 'animal.triceratops'] as const) {
      const { root, horror, a } = drawn(asset, { coats: { 'actor:1': 'moss+rust' } })
      const body = bodyIn(root), ink = (c: { x: number; y: number; z: number }): string => new T.Color(c.x, c.y, c.z).getHexString(T.LinearSRGBColorSpace)
      expect(ink(uniform(body, 'dye'))).toBe(coatInk.moss.slice(1))
      expect(ink(uniform(body, 'dyeBack'))).toBe(coatInk.rust.slice(1))
      expect([uniform(body, 'dye').w, uniform(body, 'dyeBack').w]).toEqual([1, 1])
      horror.dispose()
      a.dispose()
    }
    // With a coat down its back alone, the rest of it is as nature made it.
    const { root, horror, a } = drawn('animal.triceratops', { coats: { 'actor:1': '+rust' } })
    expect([uniform(bodyIn(root), 'dye').w, uniform(bodyIn(root), 'dyeBack').w]).toEqual([0, 1])
    horror.dispose()
    a.dispose()
  })

  it('has a body of its own, and lends it to none of its kind', () => {
    const plain = drawn('animal.velociraptor'), frilled = drawn('animal.velociraptor', {}, { crown: ['frill', 'frill'] })
    const corners = (root: T.Object3D): number => bodyIn(root).geometry.getAttribute('position').count
    expect(corners(frilled.root)).toBeGreaterThan(corners(plain.root))
    // The same look, one after the other: the second is not cut like the first.
    const { root, horror } = look()
    const genes: (Genes | undefined)[] = [{ crown: ['plates', 'plates'] }, undefined, { crown: ['plates', 'plates'] }]
    horror.begin(view(), 1)
    const all = genes.map((g, i) => {
      const traits = g && lookOf('triceratops', g), a = getAsset('animal.triceratops', assetSpec('animal.triceratops').size, 0, 'breach', traits)
      const e = { ...animal('animal.triceratops', 8, 'idle', 0.2), key: `actor:${i}`, ...(traits ? { traits } : {}) }
      root.add(a.root)
      put(a, e)
      horror.animal(e, a)
      return a
    })
    const skins: T.BufferGeometry[] = []
    root.traverse((o) => void ((o as T.SkinnedMesh).isSkinnedMesh && skins.push((o as T.SkinnedMesh).geometry)))
    expect(skins.length).toBe(3)
    expect(skins[0]).toBe(skins[2])
    expect(skins[1]).not.toBe(skins[0])
    horror.dispose()
    for (const d of [plain, frilled]) { d.horror.dispose(); d.a.dispose() }
    for (const a of all) a.dispose()
  })

  for (const { id, asset } of Object.values(SPECIES))
    it(`draws a ${id} with every crown and all else in as many pieces as a plain one, and whole as it moves`, () => {
      const count = (root: T.Object3D): number => { let n = 0; root.traverseVisible((o) => void ((o as T.Mesh).isMesh && n++)); return n }
      const plain = drawn(asset)
      for (const crown of COPIES.crown) {
        const own = drawn(asset, {}, { crown: [crown, crown], marking: ['stripes', 'stripes'], build: ['stout', 'stout'], brood: ['red', 'red'], size: ['big', 'big'] })
        // The tyrannosaur's stands on its skull as one piece more.
        expect(count(own.root) - count(plain.root)).toBeLessThanOrEqual(id === 'tyrannosaurus' ? 1 : 0)
        let now = 1
        for (const clip of own.a.clips.filter((c) => /^(idle|walk|run|eat|warn|attack|death)$/.test(c))) for (const share of [0.1, 0.8]) {
          now += 1 / 30
          const e = { ...own.e, clip: clip as EntityView['clip'], clipTime: own.a.clipLength(clip) * share }
          own.horror.begin(view(), now)
          put(own.a, e)
          own.horror.animal(e, own.a)
          own.root.updateMatrixWorld(true)
          own.root.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) throw new Error(`${crown}, ${clip}: ${o.name || o.type} is nowhere`) })
        }
        own.horror.dispose()
        own.a.dispose()
      }
      plain.horror.dispose()
      plain.a.dispose()
    })
})

describe('the horror look', () => {
  for (const asset of ['animal.velociraptor', 'animal.dilophosaurus', 'animal.apex', 'animal.triceratops', 'animal.stegosaurus', 'animal.diplodocus', 'animal.gallimimus', 'animal.compy'] as const)
    it(`draws ${asset} whole in every clip it has, and hit in the middle of it`, () => {
      const { root, horror } = look()
      const a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
      root.add(a.root)
      let now = 0
      expect(a.clips.length).toBeGreaterThan(2)
      for (const clip of a.clips)
        for (let i = 0; i <= 12; i++) {
          now += 1 / 30
          const e = animal(asset, 8, clip as EntityView['clip'], (a.clipLength(clip) * i) / 12)
          horror.begin(view(i === 6 ? ['actor:1'] : []), now)
          put(a, e)
          horror.animal(e, a)
          horror.frame({ view: view(), seconds: now, interior: false, below: false, feet: 0, flash: 0 })
          root.updateMatrixWorld(true)
          root.traverse((o) => {
            const all = (o as T.SkinnedMesh).isSkinnedMesh ? [o.matrixWorld, ...(o as T.SkinnedMesh).skeleton.bones.map((b) => b.matrixWorld)] : [o.matrixWorld]
            for (const m of all) if (!m.elements.every(Number.isFinite)) throw new Error(`${clip} at ${i} of 12: ${o.name || o.type} is nowhere`)
          })
        }
      horror.dispose()
      a.dispose()
    })

  it("plants a walking hunter's feet: one that is down does not slide as the body goes over it", () => {
    const { root, horror } = look()
    const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    root.add(a.root)
    const last = [new T.Vector3(), new T.Vector3()]
    let planted = 0
    let slid = 0
    for (let i = 0; i < 150; i++) {
      const now = i / 30
      const e = animal('animal.velociraptor', 4 + now * 1.6, 'walk', now, 0)
      horror.begin(view(), now)
      put(a, e)
      horror.animal(e, a)
      const body = bodyIn(root)
      ;[BONE.toesL, BONE.toesR].forEach((bone, side) => {
        const at = new T.Vector3().applyMatrix4(body.skeleton.bones[bone]!.matrixWorld).applyMatrix4(body.matrixWorld)
        if (i > 30 && at.y < 0.004 && last[side]!.y < 0.004) {
          planted++
          slid = Math.max(slid, Math.hypot(at.x - last[side]!.x, at.z - last[side]!.z))
        }
        last[side]!.copy(at)
      })
    }
    // Most frames of a walk have a foot down, and it is where it was the frame before; the body went 5 cm in each.
    expect(planted).toBeGreaterThan(100)
    expect(slid).toBeLessThan(0.01)
    horror.dispose()
    a.dispose()
  })

  // Look from outside, version 336: "a hunter's foot stays standing on the floor while the leg walks off without it", by up to a metre. Every way of every kind is counted by tools/look/feet.ts.
  it("parts no hunter's foot from its leg as it sets off, runs, stops, turns back and leaps", () => {
    for (const asset of ['animal.velociraptor', 'animal.dilophosaurus', 'animal.compy'] as const) {
      const { root, horror } = look(), a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
      root.add(a.root)
      let z = 0, most = 0
      for (let i = 0; i < 150; i++) {
        const t = i / 30, clip = t < 0.5 ? 'idle' : t < 2 ? 'run' : t < 2.7 ? 'warn' : t < 3.3 ? 'leap' : t < 4 ? 'run' : 'idle', back = t >= 3.3
        z += ((clip === 'run' ? 6.5 : clip === 'leap' ? 12 : 0) * (back ? -1 : 1)) / 30
        const e = animal(asset, z, a.clips.includes(clip) ? clip : 'run', clip === 'leap' ? 3.3 - t : t, back ? Math.PI : 0)
        horror.begin(view(), 1 + t)
        put(a, e)
        horror.animal(e, a)
        root.updateMatrixWorld(true)
        for (const g of legGaps(asset, bodyIn(root))) most = Math.max(most, Math.max(g.knee, g.ankle, g.foot) / g.thick)
      }
      expect(most, asset).toBeLessThan(1)
      horror.dispose()
      a.dispose()
    }
  })

  it("plants a large plant-eater's feet too, and has two of them on the ground at the least as it walks", () => {
    const { root, horror } = look()
    const a = getAsset('animal.triceratops', assetSpec('animal.triceratops').size, 0, 'breach')
    root.add(a.root)
    const last = [0, 1, 2, 3].map(() => new T.Vector3())
    const { legs } = beastBones(HORNED)
    let [slid, mostUp, planted] = [0, 0, 0]
    for (let i = 0; i < 240; i++) {
      const now = i / 30
      const e = animal('animal.triceratops', 4 + now * 1.1, 'walk', now, 0)
      horror.begin(view(), now)
      put(a, e)
      horror.animal(e, a)
      const body = bodyIn(root)
      let up = 0
      last.forEach((was, k) => {
        const at = new T.Vector3().applyMatrix4(body.skeleton.bones[legs + 3 * k + 2]!.matrixWorld).applyMatrix4(body.matrixWorld)
        if (at.y > 0.02) up++
        if (i > 30 && at.y < 0.004 && was.y < 0.004) {
          planted++
          slid = Math.max(slid, Math.hypot(at.x - was.x, at.z - was.z))
        }
        was.copy(at)
      })
      if (i > 30) mostUp = Math.max(mostUp, up)
    }
    expect(planted).toBeGreaterThan(300)
    expect(slid).toBeLessThan(0.02)
    expect(mostUp).toBeLessThan(3)
    horror.dispose()
    a.dispose()
  })

  it('has every animal of his wear the coat he painted it, and no other', () => {
    for (const asset of ['animal.stegosaurus', 'animal.triceratops', 'animal.diplodocus', 'animal.gallimimus', 'animal.velociraptor'] as const) {
      const { root, horror } = look()
      const a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
      root.add(a.root)
      const e = animal(asset, 8, 'idle', 0)
      put(a, e)
      const worn = (coats: Record<string, string>): readonly number[] => {
        horror.begin({ ...view(), coats } as FirstPersonView, 0)
        horror.animal(e, a)
        return ((bodyIn(root).material as T.ShaderMaterial).uniforms.dye!.value as T.Vector4).toArray()
      }
      const slate = new T.Color().setStyle(coatInk.slate, T.LinearSRGBColorSpace)
      expect(worn({ 'actor:1': 'slate' })).toEqual([slate.r, slate.g, slate.b, 1])
      expect(worn({ 'actor:2': 'slate' })[3]).toBe(0)
      horror.dispose()
      a.dispose()
    }
  })

  it('hangs the name he gave each animal on its pen: its deck, and its gate where that still stands, as the printed map calls it', () => {
    for (const park of ['compact', 'sprawling', 'exposed'] as const) {
      const { act } = nightAtTheDoor(park, undefined, { way: 'map', night: 'one' })
      const { pens } = act.level.paper!
      const { entities } = breachScenery(act.level, act.park, act.risk)
      const spots = plateSpots(entities, pens)
      for (const p of pens.filter((x) => x.kind === 'pen' && x.name !== null)) {
        const mine = spots.filter((s) => s.name === p.name)
        expect([park, p.name, mine.filter((s) => s.on === 'gate').map((s) => s.by.key)]).toEqual([park, p.name, entities.some((e) => e.key === `pen:${p.id}:gate`) ? [`pen:${p.id}:gate`] : []])
        // (A deck the houses or the land took away has no board to hang one over.)
        expect(mine.filter((s) => s.on === 'board').length).toBeLessThanOrEqual(p.front === null ? 0 : 1)
      }
      expect(spots.filter((s) => s.on === 'board').length).toBeGreaterThan(pens.filter((x) => x.kind === 'pen' && x.front !== null).length / 2)
      // No board says two names.
      expect(new Set(spots.filter((s) => s.on === 'board').map((s) => s.by.key)).size).toBe(spots.filter((s) => s.on === 'board').length)
    }
  }, 180_000)

  /** How far a hunter's face is turned from the way its body lies, in radians, over ten seconds. */
  const faceOff = (e: (seconds: number) => EntityView, seen: (seconds: number) => FirstPersonView, seconds: number): number => {
    const { root, horror } = look()
    const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    root.add(a.root)
    let most = 0
    for (let i = 0; i < seconds * 30; i++) {
      const now = i / 30
      horror.begin(seen(now), now)
      put(a, e(now))
      horror.animal(e(now), a)
      const body = bodyIn(root)
      const way = new T.Vector3(0, 0, 1).transformDirection(body.skeleton.bones[BONE.head]!.matrixWorld)
      most = Math.max(most, Math.abs(Math.atan2(way.x, way.z)))
    }
    horror.dispose()
    a.dispose()
    return most
  }

  it('watches you from side on without turning its face round over its own back', () => {
    for (const side of [1, -1])
      expect(faceOff((s) => animal('animal.velociraptor', 8, 'watch', s, (side * Math.PI) / 2), () => ({ ...view(), glints: [{ key: 'actor:1', kind: 'watching' }] }) as unknown as FirstPersonView, 10)).toBeLessThan(Math.PI / 2)
  })

  it("keeps its face to the small one while its jaws are shut on it, in the opening's kill", () => {
    const from = CHOMP.biteSeconds + 0.1
    const killing = (s: number) => ({ ...view(), opening: { beat: 'outside', bite: { seconds: from + s } } }) as unknown as FirstPersonView
    const large = (s: number): EntityView => ({ ...animal('animal.velociraptor', 8, 'attack', s, -Math.PI / 2), key: 'opening:large' })
    expect(faceOff(large, killing, 0.8)).toBeLessThan(0.6)
  })

  it('backs off from you a step at a time, and turns to run', () => {
    // Seen in play: one that kept its distance ahead of a running player slid backwards at a sprint, its face to him, its legs out sideways.
    const goes = (metresASecond: number): number => {
      const { root, horror } = look()
      const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
      root.add(a.root)
      for (let i = 0; i < 45; i++) {
        const e = animal('animal.velociraptor', 6 + (metresASecond * i) / 30, metresASecond > 2 ? 'run' : 'walk', i / 30)
        horror.begin(view(), i / 30)
        put(a, e)
        horror.animal(e, a)
      }
      const along = new T.Vector3(0, 0, 1).transformDirection(bodyIn(root).matrixWorld).z
      horror.dispose()
      a.dispose()
      return along
    }
    expect(goes(1)).toBeLessThan(-0.7)
    expect(goes(5)).toBeGreaterThan(0.7)
  })

  it('lies on the ground when it is down, not over it', () => {
    const { root, horror } = look()
    const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    root.add(a.root)
    const length = a.clipLength('death')
    for (let i = 0; i < 45; i++) {
      // The rules' clock runs a death as time remaining: 0 is down.
      const e = animal('animal.velociraptor', 6, 'death', Math.max(0, length - i / 30), 0)
      horror.begin(view(), i / 30)
      put(a, e)
      horror.animal(e, a)
    }
    const body = bodyIn(root)
    body.skeleton.update()
    // Its thickest part, on the ground or a hand above it: half of it is under the line through its hips.
    const heights = Array.from({ length: body.geometry.getAttribute('position').count }, (_, i) => body.getVertexPosition(i, new T.Vector3()).applyMatrix4(body.matrixWorld).y).sort((x, y) => x - y)
    expect(heights[0]).toBeGreaterThan(-0.05)
    expect(heights[heights.length >> 1]).toBeLessThan(0.32)
    horror.dispose()
    a.dispose()
  })
})

// R267: in the fog a hunter is a shape, and what it is doing is told by where its head is. The day's clips had none of these.
it("a prowling hunter's body says what it is doing: head level as it walks, up to listen, low on your track, at the ground on your scent", () => {
  const hinge = cutBody(RAPTOR).bind[BONE.head]!
  const headOf = (does: Does): number => {
    const { root, horror } = look()
    const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    root.add(a.root)
    const [clip, speed] = [PROWL_LOOK.clips[does], does === 'walks' ? 1.7 : does === 'goes' ? 3 : 0]
    let y = 0
    for (let i = 0; i <= 90; i++) {
      const e = { ...animal('animal.velociraptor', 8 - speed * (i / 30), clip, (i / 30) % a.clipLength(clip)) }
      horror.begin({ ...view(), prowls: { [e.key]: does } }, i / 30)
      put(a, e)
      horror.animal(e, a)
      root.updateMatrixWorld(true)
      // The skull's middle, over the last second.
      const mesh = bodyIn(root)
      const at = hinge.clone().applyMatrix4(mesh.skeleton.bones[BONE.head]!.matrixWorld).applyMatrix4(mesh.matrixWorld)
      if (i > 60) y += at.y / 30
    }
    horror.dispose()
    a.dispose()
    return y
  }
  // Woken it is up in under half a second, and at no frame somewhere else; and lies down more slowly than that.
  const { root, horror } = look(), a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach'), was: T.Vector3[] = [], far: number[] = []
  root.add(a.root)
  for (let i = 0; i <= 150; i++) {
    const does: Does = i < 40 || i > 90 ? 'sleeps' : 'listens', clip = PROWL_LOOK.clips[does], e = { ...animal('animal.velociraptor', 8, clip, (i / 30) % a.clipLength(clip)) }
    horror.begin({ ...view(), prowls: { [e.key]: does } }, i / 30)
    put(a, e)
    horror.animal(e, a)
    root.updateMatrixWorld(true)
    const mesh = bodyIn(root), at = [BONE.pelvis, BONE.head, BONE.tail4].map((bone) => new T.Vector3(0, 0, bone === BONE.tail4 ? -1.9 : bone === BONE.head ? 1 : 0).applyMatrix4(mesh.skeleton.bones[bone]!.matrixWorld).applyMatrix4(mesh.matrixWorld))
    if (was.length > 0) far.push(Math.max(...at.map((p, k) => p.distanceTo(was[k]!))))
    was.splice(0, 3, ...at)
    if (i === 39 || i === 150) expect(at[0]!.y, 'asleep its hips are on the ground').toBeLessThan(0.32)
    if (i === 60) expect(at[0]!.y, 'and awake it stands').toBeGreaterThan(0.85)
  }
  horror.dispose()
  a.dispose()
  expect(Math.max(...far), 'metres in one frame').toBeLessThan(0.6)
  const [walks, goes, listens, looks, sniffs, guards, calls] = (['walks', 'goes', 'listens', 'looks', 'sniffs', 'guards', 'calls'] as const).map(headOf) as [number, number, number, number, number, number, number]
  expect(listens).toBeGreaterThan(walks + 0.15)
  expect(calls).toBeGreaterThan(listens)
  expect(goes).toBeLessThan(walks - 0.1)
  expect(looks).toBeLessThan(walks - 0.05)
  // Of its skull this is the hinge: the snout is on the ground then (trueShot.test.ts), and was a foot under it when the hinge was lower.
  expect(sniffs).toBeLessThan(goes - 0.1)
  expect(guards).toBeLessThan(looks)
})

it('the look reads the ground the feet walk on, and knows its roofs', () => {
  const { act } = nightAtTheDoor('compact', undefined, { way: 'map', night: 'one' })
  const scenery = breachScenery(act.level, act.park, act.risk)
  const ground = earth(scenery)
  const land = groundOf(act.level.land!)
  const data = ground.map.value.image.data as Uint16Array
  const { width, height } = ground.map.value.image
  const frame = ground.frame.value
  /** The height the last pass reads at a place: the picture through its frame, smoothed between texels as the card does it. */
  const read = (x: number, z: number): number => {
    const [u, v] = [(x - frame.x) * frame.z * width - 0.5, (z - frame.y) * frame.w * height - 0.5]
    const [i, j] = [Math.floor(u), Math.floor(v)]
    const at = (a: number, b: number): number => T.DataUtils.fromHalfFloat(data[(b * width + a) * 4]!)
    return (at(i, j) * (1 - u + i) + at(i + 1, j) * (u - i)) * (1 - v + j) + (at(i, j + 1) * (1 - u + i) + at(i + 1, j + 1) * (u - i)) * (v - j)
  }
  // 2026-12-23: a blue patch lay on the crest of a lit bank, where the look read the ground a hand off its place and took it for no ground.
  const { min, max } = act.level.land!.bounds
  let banks = 0
  for (let z = min.z + 3.5; z < max.z - 3; z += 3.25) for (let x = min.x + 3.5; x < max.x - 3; x += 3.25) {
    // Beside a cut's wall the ground steps, and no picture of its height is true.
    if (sampleAt(land, x, z).out < 2) continue
    if (surfaceAt(land, x, z) > 0.4) banks++
    expect(Math.abs(read(x, z) - surfaceAt(land, x, z)), `${x}, ${z}`).toBeLessThan(0.05)
  }
  expect(banks).toBeGreaterThan(100)
  const roof = scenery.roofs!.find((r) => r.max.x - r.min.x > 6 && r.max.z - r.min.z > 6)!
  expect(ground.roofOver((roof.min.x + roof.max.x) / 2, (roof.min.z + roof.max.z) / 2)).toBeGreaterThanOrEqual(roof.top)
  expect(ground.roofOver(600, 200)).toBeNull()
  ground.dispose()
})

it('finds the roof you stand under among what the night draws, so no rain falls inside a station', () => {
  // Seen in play on compact: streaks in front of a station's inside wall.
  const { act } = nightAtTheDoor('compact', undefined, { way: 'map', night: 'one' })
  expect(act.level.stations.length).toBeGreaterThan(0)
  for (const { cell } of act.level.stations) {
    const { x, z } = cellCentreWorld(cell, act.level.cellWorldMetres)
    const inside = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x, z } } } }
    const roof = roofBy(breachView(inside, []).entities, { x, z })
    expect(roof, `station:${cell}`).not.toBeNull()
    expect(Math.hypot(roof!.at.x - x, roof!.at.z - z)).toBeLessThan(assetSpec(roof!.asset).size[2] / 2)
  }
})

it('has a gallimimus asleep lift its head and no more of itself', () => {
  const at = (headUp: number): readonly [head: number, hips: number] => {
    const { root, horror } = look(), a = getAsset('animal.gallimimus', assetSpec('animal.gallimimus').size, 0, 'breach'), e: EntityView = { ...animal('animal.gallimimus', 8, 'sleep', 0), headUp }
    root.add(a.root)
    horror.begin(view(), 1)
    put(a, e)
    horror.animal(e, a)
    root.updateMatrixWorld(true)
    const mesh = bodyIn(root), high = (bone: number, y: number, z: number): number => new T.Vector3(0, y, z).applyMatrix4(mesh.skeleton.bones[bone]!.matrixWorld).applyMatrix4(mesh.matrixWorld).y
    const out = [high(BONE.head, 2.9, 1.2), high(BONE.pelvis, 1.68, 0)] as const
    horror.dispose()
    a.dispose()
    return out
  }
  const [down, up] = [at(0), at(1)]
  expect(up[0]).toBeGreaterThan(down[0] + 0.3)
  expect(up[1]).toBeCloseTo(down[1], 3)
})
