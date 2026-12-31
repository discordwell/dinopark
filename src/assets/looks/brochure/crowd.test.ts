import { Box3, InstancedMesh, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchCopies, guestOutfits, guestScale, leftPieces, shadowPass, walkPieces, walkRadius, worldLights } from './index.ts'

for (const look of ['builder', 'breach'] as const) {
  it('preserves every ' + look + ' shirt colour through six shared draws', () => {
    const key = 'person.guest', { size } = assetSpec(key)
    const copies = Array.from({ length: guestOutfits }, (_, v) => {
      const asset = getAsset(key, size, v, look)
      asset.setPose('idle', 0)
      const box = new Box3().setFromObject(asset.root, true)
      box.getSize(new Vector3()).toArray().forEach((n, i) => expect(n).toBeLessThanOrEqual(size[i]!))
      let triangles = 0
      asset.root.traverse(o => {
        if (o instanceof Mesh) triangles += o.geometry.getAttribute('position').count / 3
      })
      expect(triangles).toBeLessThanOrEqual(268)
      return { key, asset }
    })
    const group = batchCopies(copies)
    expect(group.root.children).toHaveLength(6)
    const inks = new Set<string>()
    for (const o of group.root.children) {
      if (!(o instanceof InstancedMesh) || !o.name.startsWith('shirt')) continue
      const batch = o.instanceColor!
      for (let i = 0; i < batch.count; i++) {
        const paint = (copies[Number(o.name.at(-1)) + 4 * i]!.asset.root.getObjectByName(o.name) as Mesh).geometry.getAttribute('paint')
        const rgb = new Vector3().fromBufferAttribute(batch, i)
        expect(rgb).toEqual(new Vector3().fromBufferAttribute(paint, 0))
        inks.add(rgb.toArray().join(','))
      }
    }
    if (look === 'builder') expect(inks.size).toBe(guestOutfits)
    group.dispose()
    copies.forEach(c => c.asset.dispose())
  })
}

it('draws nobody seen from above smaller than a keeper, never smaller from farther up, as large as life among them, and keeps a hat inside one walk lane at the widest zoom', () => {
  const by = [12, 27, 60, 90, 135].map(guestScale)
  expect(Math.min(...by)).toBeGreaterThan(1.7)
  expect([...by].sort((a, b) => a - b)).toEqual(by)
  expect(guestScale(0)).toBe(1)
  expect(guestScale(200)).toBeGreaterThan(3.2)
  expect(guestScale(273) * .68).toBeLessThan(4)
})

const props = ['prop.flags', 'prop.bin', 'prop.flowerbed', 'prop.parasol', 'prop.ices', 'prop.sign.pip'] as const
for (const look of ['builder', 'breach'] as const) {
  it.each(props)('%s fits its ' + look + ' footprint and only the kiosk casts light', name => {
    const { size } = assetSpec(name)
    const item = getAsset(name, size, 0, look)
    let triangles = 0, calls = 0
    item.root.traverseVisible(o => {
      if (o instanceof Mesh) {
        triangles += o.geometry.getAttribute('position').count / 3
        calls++
      }
    })
    expect(triangles).toBeLessThanOrEqual(name === 'prop.flowerbed' && look === 'breach' ? 700 : 480)
    expect(calls).toBe(name === 'prop.flags' ? 2 : 1)
    expect(worldLights(item.root)).toEqual(name === 'prop.ices' && look === 'breach'
      ? [[.22, 2.5, 1.73, 3.6, undefined, 'sodium']] : [])
    if (look === 'builder') {
      const pass = shadowPass([item.root])
      expect(pass.mesh.geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(12)
      pass.dispose()
    }
    const turns = new Set<number>()
    for (let t = 0; t < 2; t += .125) {
      item.setPose('flutter', t)
      const box = new Box3().setFromObject(item.root, true)
      // By night a planter's walls go on into the bank it stands level on (R374).
      expect(box.min.y).toBeCloseTo(name === 'prop.flowerbed' && look === 'breach' ? -.6 : 0)
      expect(box.max.y).toBeLessThanOrEqual(size[1] + .001)
      expect(Math.max(-box.min.x, box.max.x)).toBeLessThanOrEqual(size[0] / 2 + .001)
      expect(Math.max(-box.min.z, box.max.z)).toBeLessThanOrEqual(size[2] / 2 + .001)
      turns.add(box.max.z)
    }
    expect(turns.size > 1).toBe(name === 'prop.flags' && look === 'builder')
    item.dispose()
  })
}

it('dresses a return walk once, missing the gate, deck, door, seats and fallen belongings in both looks', () => {
  const p = (x: number, z = 0) => ({ x, y: .02, z })
  const path = [p(0), p(0), p(92), p(186), p(186, 24), p(0, 24), p(0), p(186)]
  const reserved = [p(24), p(90, 12), p(140, 24)]
  const dist = (a: ReturnType<typeof p>, b: ReturnType<typeof p>) => Math.hypot(a.x - b.x, a.z - b.z)
  const clear = (at: ReturnType<typeof p>, r: number) => reserved.every(b => dist(at, b) > 12 + r)
  const seats = leftPieces('a', path, 'builder', 0, clear)
  const day = walkPieces('a', path, 'builder', clear, seats)
  const night = walkPieces('a', path, 'breach', clear, seats)
  expect(day).toEqual(walkPieces('a', path, 'builder', clear, seats))
  expect(day.map(e => ({ ...e, scale: 1, clip: null, clipTime: 0 }))).toEqual(night)
  expect(new Set(day.map(e => e.asset))).toEqual(new Set(props))
  expect(new Set(day.map(e => e.key)).size).toBe(day.length)
  const party = seats.concat(leftPieces('a', path, 'breach', 0, clear))
  for (const [i, e] of day.entries()) {
    const r = walkRadius(e.asset)
    expect(clear(e.at, r)).toBe(true)
    expect(e.clip).toBe(e.asset === 'prop.flags' ? 'flutter' : null)
    for (const b of party.concat(day.slice(0, i))) expect(dist(e.at, b.at)).toBeGreaterThan(r + walkRadius(b.asset))
  }
  expect(walkPieces('a', path, 'builder', () => false, seats)).toEqual([])
  expect(walkPieces('a', [], 'builder', clear, seats)).toEqual([])
})

it('invalidates only the moved walk instances when a new doorway flips a bed across the path', () => {
  const path = [{ x: 0, y: .02, z: 0 }, { x: 0, y: .02, z: 80 }]
  const before = walkPieces('east', path, 'builder', () => true, [])
  const after = walkPieces('east', path, 'builder', p => p.x < 0 || p.z > 14, [])
  expect(after[0]!.at.x).toBe(-before[0]!.at.x)
  expect(after[0]!.key).not.toBe(before[0]!.key)
  expect(after.slice(1)).toEqual(before.slice(1))
})

it('keeps the full moving cost of 122 guest copies within the old opaque and stencil counts', () => {
  const key = 'person.guest'
  const copies = Array.from({ length: 122 }, (_, i) => ({ key,
    asset: getAsset(key, assetSpec(key).size, i % guestOutfits, 'builder') }))
  const crowd = batchCopies(copies)
  let triangles = 0
  crowd.root.traverse(o => {
    if (o instanceof InstancedMesh) triangles += o.count * o.geometry.getAttribute('position').count / 3
  })
  expect(triangles).toBeLessThanOrEqual(31828)
  const shadow = shadowPass([crowd.root])
  expect(shadow.mesh.geometry.getAttribute('position').count / 3).toBe(3904)
  shadow.dispose()
  crowd.dispose()
  for (const { asset } of copies) asset.dispose()
})
