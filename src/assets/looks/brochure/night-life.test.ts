import { describe, expect, it } from 'vitest'
import { Box3, Group, Mesh, Texture, Vector2, Vector3 } from 'three'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { EYES } from '../../../core/data/look.ts'
import { SPECIES_IDS, SPECIES } from '../../../core/data/species.ts'
import { biteOf } from '../../../core/data/opening.ts'
import { getAsset } from '../../registry.ts'
import { animalGaze, eyePairs, stageBite, stageGrab, stageHit, spoorPieces, tile } from './index.ts'
import { detail, detailStatus } from './ui/detail.ts'

const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, 'breach')
const origin = { x: 18, y: 0, z: -4 }

describe('Night life', () => {
  it('tracks all eight warning heads through placement, with the charted fallback after culling', () => {
    const batch = eyePairs(new Vector2(320, 180), new Texture())
    const eyes = Object.keys(EYES.assets).map((key) => {
      const name = key as keyof typeof EYES.assets
      const a = make(name)
      a.root.position.copy(origin)
      a.root.rotation.y = 0.85
      a.setPose('warn', 1.14)
      const pair = animalGaze(name, a.root)
      const marker = new Group()
      marker.position.copy(origin)
      marker.rotation.y = 0.85
      const remote = animalGaze(name, marker)
      for (const k of ['left', 'right'] as const) {
        expect(pair[k].distanceTo(remote[k]), name).toBeLessThan(0.34)
      }
      expect(pair.left.distanceTo(pair.right)).toBeGreaterThan(0.08)
      a.dispose()
      return pair
    })
    batch.set(eyes)
    expect(batch.object.geometry.drawRange.count).toBe(16)
    batch.set([])
    expect(batch.object.visible).toBe(false)
    batch.dispose()
  })

  it('leaves the day coat untouched and uses the existing material at night', () => {
    for (const name of ['animal.compy', 'person.detail', 'opening.claw'] as const) {
      for (const look of ['builder', 'breach'] as const) {
        const a = getAsset(name, assetSpec(name).size, 0, look)
        a.root.traverse((mesh) => {
          if (!(mesh instanceof Mesh)) return
          const u = mesh.geometry.getAttribute('uv').getX(0)
          if (look === 'breach') expect(u).toBeGreaterThanOrEqual(tile.pelt)
          else expect(u).toBeLessThanOrEqual(1)
        })
        a.dispose()
      }
    }
  })

  for (const kind of SPECIES_IDS)
    it('can seek through the grip and release of ' + kind, () => {
      const big = make(SPECIES[kind].asset)
      const small = make(biteOf(kind) === 'compy' ? 'animal.compy' : 'animal.gallimimus')
      const stage = (seconds: number) => {
        const gaze = stageBite(kind, big, small, origin, Math.PI / 2, seconds)
        const bounds = new Box3().setFromObject(small.root, true)
        expect(bounds.min.y).toBeGreaterThan(-0.1)
        return { bounds, gaze }
      }
      const hold = stage(3.97)
      if (kind === 'stegosaurus' || kind === 'triceratops') expect(hold.bounds.min.y).toBeGreaterThan(0.4)
      expect(stage(5.14).gaze).toBeTruthy()
      expect(stage(6.64).gaze).toBeNull()
      expect(stage(3.97)).toEqual(hold)
      expect(hold.bounds.max.y).toBeGreaterThan(0)
      big.dispose()
      small.dispose()
    })

  it('holds the member to the moving grip in dome space and freezes the intercept after landing', () => {
    const dome = make('opening.dome'),
      guard = make('person.detail'),
      claw = make('opening.claw')
    dome.root.position.copy(origin)
    dome.root.rotation.y = Math.PI / 2
    stageGrab(dome, guard, claw, 1.6, 0.5)
    const start = guard.root.position.clone()
    stageGrab(dome, guard, claw, 1.93, 0.775)
    expect(guard.root.position.y).toBeGreaterThan(start.y + 0.5)
    expect(claw.root.position.distanceTo(guard.root.position)).toBeCloseTo(1.29, 1)
    stageHit(guard, origin, 1.2, 1.14)
    const body = new Box3().setFromObject(guard.root, true)
    stageHit(guard, origin, 1.2, 100)
    expect(new Box3().setFromObject(guard.root, true)).toEqual(body)
    expect(body.max.y).toBeLessThan(0.8)
    for (const a of [dome, guard, claw]) a.dispose()
  })

  it('counts everyone still alive, keeping the hurt and the two kinds of loss distinct', () => {
    const states = ['culled', 'withYou', 'waiting', 'withYou', 'injured', 'dead'] as const
    const { label, faces } = detailStatus(states.map((state, member) => ({ member, state })))
    expect(label).toContain('4/6 ALIVE')
    expect(faces[0]).toEqual(detail.Okafor.lost)
    expect(faces[4]).toEqual(detail.Abara.hit)
    expect(faces[5]).toEqual(detail.Lindqvist.lost)
  })

  it('keeps spoor within a single still and respects placement reservations', () => {
    for (const [i, kind] of (['tyrannosaurus', 'velociraptor', 'triceratops', 'stegosaurus'] as const).entries()) {
      expect(spoorPieces('a', kind, origin, 0, () => false)).toEqual([])
      const [e] = spoorPieces('a', kind, origin, Math.PI / 2)
      expect(e!.variant).toBe(i)
      expect(e!.at.z).toBeCloseTo(origin.z)
      const a = make(e!.asset, i)
      expect(a.root).toBeInstanceOf(Mesh)
      expect((a.root as Mesh).geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(550)
      const bounds = new Box3().setFromObject(a.root, true).getSize(new Vector3())
      bounds.toArray().forEach((value, axis) => expect(value).toBeLessThanOrEqual(assetSpec(e!.asset).size[axis]!))
      a.dispose()
    }
  })
})
