import { Box3, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { it, expect } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { SPECIES, SPECIES_IDS } from '../../../core/data/species.ts'
import { FODDER } from '../../../core/data/animals.ts'
import { getAsset } from '../../registry.ts'
import { WALKS_AT, penDisplay, deckPlace } from './day-pen.ts'
import { type Resident, penPlaque, plaqueResident } from './exhibits.ts'
import { penNumber, tile } from './kit.ts'

const species: Resident[] = [...SPECIES_IDS, 'compy']

// Filmed 2026-12-26: on the town's last evening all of them were moved as if one step fitted every kind, and a raptor's feet slid a quarter of the way.
it.each(Object.keys(WALKS_AT) as (keyof typeof WALKS_AT)[])('knows how fast a %s walks: its foot stands still on the ground while it bears it', (kind) => {
  const { asset } = SPECIES[kind], a = getAsset(asset, assetSpec(asset).size, 0, 'builder'), n = 48, period = a.clipLength('walk'), v = new Vector3(), m = new Matrix4(), tracks: { y: number[]; z: number[] }[] = []
  for (let k = 0; k < n; k++) {
    a.setPose('walk', (k * period) / n)
    a.root.updateMatrixWorld(true)
    let i = 0
    a.root.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const p = o.geometry.attributes.position!
      for (let c = 0; c < (o instanceof InstancedMesh ? o.count : 1); c++) {
        m.copy(o.matrixWorld)
        if (o instanceof InstancedMesh) { const own = new Matrix4(); o.getMatrixAt(c, own); m.multiply(own) }
        for (let q = 0; q < p.count; q += 3) { v.fromBufferAttribute(p, q).applyMatrix4(m); const t = (tracks[i++] ??= { y: [], z: [] }); t.y.push(v.y); t.z.push(v.z) }
      }
    })
  }
  const back: number[] = []
  for (const { y, z } of tracks) { const low = Math.min(...y); if (y.length === n && low < 0.08) y.forEach((h, k) => { const j = (k + 1) % n; if (h < low + 0.004 && y[j]! < low + 0.004) back.push(((z[k]! - z[j]!) * n) / period) }) }
  back.sort((p, q) => p - q)
  expect(back.length).toBeGreaterThan(500)
  expect(back[back.length >> 1]!).toBeCloseTo(WALKS_AT[kind], 1)
  a.dispose()
})
it.each(species)('keeps %s inside its smallest enclosure through both bends and rests', (s) => {
  const side = s === 'compy' ? 3 : SPECIES[s].builder.side
  const name = s === 'compy' ? 'animal.compy' : SPECIES[s].asset
  const a = getAsset(name, assetSpec(name).size)
  const span = side * 24
  const pen = { x: 0, z: 0, span }
  const box = new Box3()
  let margin = span,
    min = Infinity,
    max = 0
  function check(x: number, z: number, facing: number, t: number) {
    const pose = { x, z, facing }
    const d = penDisplay(s, pen, pose, 273)
    min = Math.min(min, d.scale)
    max = Math.max(max, d.scale)
    for (const clip of ['idle', 'walk']) {
      a.setPose(clip, t)
      a.root.scale.setScalar(d.scale)
      a.root.rotation.y = d.facing
      a.root.position.set(x, 0, z)
      box.setFromObject(a.root, true)
      margin = Math.min(margin, box.min.x, box.min.z, span - box.max.x, span - box.max.z)
    }
  }
  for (let i = 0; i < 144; i++) {
    const u = (i * Math.PI) / 72
    check(
      (0.5 + 0.32 * Math.sin(u)) * span,
      (0.72 + 0.16 * Math.sin(2 * u)) * span,
      Math.atan2(Math.cos(u), Math.cos(2 * u)),
      i * 0.137,
    )
  }
  // No new actors in play. Stress the corner clearances with a herd
  // or both packs at once, phase shifted around the same circuit.
  for (let i = 0; i < 2 * FODDER.packSize; i++) {
    const u = (i * Math.PI) / 3 + 0.22
    check(
      (0.5 + 0.32 * Math.sin(u)) * span,
      (0.72 + 0.16 * Math.sin(2 * u)) * span,
      Math.atan2(Math.cos(u), Math.cos(2 * u)),
      i * 0.53,
    )
  }
  if (process.env.LOOK_COSTS) console.log(s, min, max, margin)
  expect(margin).toBeGreaterThan(0)
  a.dispose()
})

function costs(root: Mesh) {
  let faces = 0,
    shadow = 0,
    draws = 0
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    faces += o.geometry.getAttribute('position').count / 3
    shadow += (o.geometry.userData.casts ?? 0) / 3
    draws++
  })
  return { faces, shadow, draws }
}

it.each(species)('paints the %s gate and its pennant without an extra draw', (s) => {
  for (const unseen of [false, true]) {
    // The 8 has the most strokes of any of the lintel numbers.
    const variant = penPlaque(s, 88, unseen)
    expect(penNumber(variant)).toBe(88)
    expect(plaqueResident(variant)).toBe(s)
    const a = getAsset('gate.pen', assetSpec('gate.pen').size, variant)
    const root = a.root as Mesh
    const paint = root.geometry.getAttribute('paint')
    const surfaces = Array.from({ length: paint.count }, (_, i) => paint.getW(i))
    expect(surfaces).toContain(tile.gateSign)
    expect(surfaces).not.toContain(tile.number)
    const { faces, shadow, draws } = costs(root)
    if (process.env.LOOK_COSTS) console.log('plaque', s, unseen, faces, shadow)
    expect(draws).toBe(3)
    expect(faces).toBeLessThanOrEqual(538)
    expect(shadow).toBeLessThanOrEqual(524)
    a.setPose('closed', 0)
    const box = new Box3().setFromObject(root, true)
    expect(box.max.y).toBeCloseTo(5.93)
    expect(Math.max(-box.min.x, box.max.x)).toBeLessThan(4.061)
    a.setPose('open', 0)
    expect(new Box3().setFromObject(root, true).max.z).toBeGreaterThan(box.max.z)
    a.dispose()
  }
})

it('sets both menus beneath the canopy and the front row on the planks', () => {
  for (const variant of [0, 1]) {
    const a = getAsset('platform.deck', assetSpec('platform.deck').size, variant)
    const { faces, shadow, draws } = costs(a.root as Mesh)
    if (process.env.LOOK_COSTS) console.log('deck', variant, faces, shadow)
    expect(draws).toBe(1)
    expect(faces).toBeLessThanOrEqual(2444)
    expect(shadow).toBeLessThanOrEqual(144)
    expect(new Box3().setFromObject(a.root, true).max.y).toBeLessThanOrEqual(5.001)
    a.dispose()
  }
  const deck = { at: { x: 300, y: 1, z: 192 }, facing: Math.PI / 2, scale: 1.72 }
  const row = ([0, 1, 2, 3] as const).map((i) => deckPlace(deck, i))
  expect(new Set(row.map((g) => g.z)).size).toBe(4)
  for (const g of row) {
    expect(g.facing).toBe(deck.facing)
    expect(g.y).toBeCloseTo(1 + 2.69 * deck.scale)
    expect(g.x).toBeCloseTo(300 + 1.66 * deck.scale)
    expect(Math.abs(g.z - 192)).toBeLessThan(5 * deck.scale)
  }
})

it.each(species)('keeps the distant %s silhouette, clips and moving stencil in one draw', (s) => {
  const key = s === 'compy' ? 'animal.compy' : SPECIES[s].asset
  const size = assetSpec(key).size
  const pen = { x: 0, z: 0, span: 120 },
    at = { x: 60, z: 60, facing: 0 }
  expect(penDisplay(s, pen, at, 134).variant).toBe(0)
  const variant = penDisplay(s, pen, at, 135).variant
  const a = getAsset(key, size, variant)
  const b = getAsset(key, size)
  const n = getAsset(key, size, variant, 'breach')
  expect(variant).toBe(81)
  expect(a.clips).toEqual(b.clips)
  expect(costs(n.root as Mesh).draws).toBeGreaterThan(1)
  const root = a.root as Mesh
  const { faces, draws, shadow } = costs(root)
  if (process.env.LOOK_COSTS) console.log('far', s, faces, shadow)
  expect(faces).toBeLessThanOrEqual(900)
  expect(draws).toBe(1)
  expect(shadow).toBeLessThanOrEqual(128)
  const far = new Box3(),
    native = new Box3()
  let error = 0
  for (let i = 0; i < 24; i++) {
    const clip = i % 2 ? 'walk' : 'idle'
    a.setPose(clip, i * 0.103)
    b.setPose(clip, i * 0.103)
    far.setFromObject(root, true)
    native.setFromObject(b.root, true)
    for (const e of ['min', 'max'] as const)
      for (const axis of ['x', 'y', 'z'] as const)
        error = Math.max(error, Math.abs(far[e][axis] - native[e][axis]) / size[2])
  }
  expect(error).toBeLessThan(0.04)
  const points = root.geometry.getAttribute('position').array
  const proxy = root.geometry.userData.silhouette.array as Float32Array
  const snapshot = () => Buffer.concat([Buffer.from(points.buffer), Buffer.from(proxy.buffer)])
  a.setPose('walk', 0.25)
  const sample = snapshot()
  for (const clip of b.clips) {
    expect(a.clipLength(clip)).toBe(b.clipLength(clip))
    a.setPose(clip, 0.1)
    expect(points.every(Number.isFinite)).toBe(true)
  }
  expect(snapshot().equals(sample)).toBe(false)
  a.setPose('walk', 0.25)
  expect(snapshot().equals(sample)).toBe(true)
  a.dispose()
  b.dispose()
  n.dispose()
})
