import { Group, InstancedMesh, Matrix4, Mesh, Vector3, type BufferAttribute, type DataTexture, type ShaderMaterial } from 'three'
import { describe, expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import { getAsset } from '../../registry.ts'
import { joinMovers, movingShadows, shadowPass } from './index.ts'

const asset = (name: AssetName, variant = 0): AssetInstance => getAsset(name, assetSpec(name).size, variant, 'builder')
/** A zone that stands somewhere, with these in it, each somewhere and in some pose. */
function zone(...names: readonly AssetName[]): { readonly root: Group; readonly moves: Group; readonly all: readonly AssetInstance[] } {
  const root = new Group(), moves = new Group(), all = names.map((n) => asset(n))
  root.position.set(-240, 0, 480)
  root.add(moves)
  all.forEach((a, i) => { a.root.position.set(20 + i * 9, 0, 30 - i * 4); a.root.rotation.y = i; a.setPose(a.clips.includes('walk') ? 'walk' : a.clips[0] ?? 'idle', 0.3 + i / 7); moves.add(a.root) })
  root.updateMatrixWorld(true)
  return { root, moves, all }
}
/** Where the card puts every corner of a mesh whose things are told by a picture of places, in the metres of the zone. */
function drawn(mesh: Mesh): readonly Vector3[] {
  mesh.updateWorldMatrix(true, false)
  mesh.onBeforeRender(null as never, null as never, null as never, null as never, null as never, null as never)
  const p = mesh.geometry.getAttribute('position') as BufferAttribute, of = mesh.geometry.getAttribute('of') as BufferAttribute, all = ((mesh.material as ShaderMaterial).uniforms.places!.value as DataTexture).image.data as Float32Array
  return Array.from({ length: p.count }, (_, k) => new Vector3().fromBufferAttribute(p, k).applyMatrix4(new Matrix4().fromArray(all, of.getX(k) * 16)))
}
/** And where three would have put them, each part by itself. */
const alone = (moves: Group, root: Group, take: (m: Mesh) => BufferAttribute | null): readonly Vector3[] => {
  const out: Vector3[] = [], home = root.matrixWorld.clone().invert(), at = new Matrix4()
  moves.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    const p = take(o)
    for (let i = 0; p && i < (o instanceof InstancedMesh ? o.count : 1); i++) {
      if (o instanceof InstancedMesh) { o.getMatrixAt(i, at); at.premultiply(o.matrixWorld) } else at.copy(o.matrixWorld)
      at.premultiply(home)
      for (let k = 0; k < p.count; k++) out.push(new Vector3().fromBufferAttribute(p, k).applyMatrix4(at))
    }
  })
  return out
}
const same = (a: readonly Vector3[], b: readonly Vector3[]): void => {
  expect(a.length).toBe(b.length)
  expect(a.length).toBeGreaterThan(100)
  expect(Math.max(...a.map((v, i) => v.distanceTo(b[i]!)))).toBeLessThan(1e-3)
}
const corners = (m: Mesh): BufferAttribute => m.geometry.getAttribute('position') as BufferAttribute

describe('what moves, joined into one call', () => {
  it('draws every part where it would have been drawn by itself, and no part twice', () => {
    const { root, moves, all } = zone('person.keeper', 'gate.pen', 'animal.triceratops'), joined = joinMovers(moves)!
    root.add(joined.mesh)
    expect(joined.update()).toBe(true)
    same(drawn(joined.mesh), alone(moves, root, corners))
    let left = 0
    moves.traverse((o) => { if (o instanceof Mesh && o.layers.mask !== 0) left++ })
    expect(left).toBe(0)
    // They have gone on: nothing is made again for that.
    all.forEach((a) => { a.root.position.x += 3; a.setPose(a.clips[0] ?? 'idle', 1.1) })
    root.updateMatrixWorld(true)
    if (joined.update()) same(drawn(joined.mesh), alone(moves, root, corners))
  })
  it('draws nothing of who is hidden, or is no longer there', () => {
    const { root, moves, all } = zone('person.keeper', 'person.keeper'), joined = joinMovers(moves)!, half = (): number => drawn(joined.mesh).filter((v) => v.length() < 1e-9).length / corners(joined.mesh).count
    root.add(joined.mesh)
    expect(half()).toBe(0)
    all[0]!.root.visible = false
    expect(half()).toBeCloseTo(0.5, 2)
    all[1]!.root.removeFromParent()
    expect(half()).toBe(1)
  })
  it('gives them back as they were', () => {
    const { root, moves } = zone('person.keeper', 'gate.keeper'), joined = joinMovers(moves)!
    root.add(joined.mesh)
    joined.dispose()
    expect(joined.mesh.parent).toBeNull()
    moves.traverse((o) => { if (o instanceof Mesh) expect(o.layers.mask).toBe(1) })
  })
  it('leaves by itself what turns to whoever looks', () => {
    const { moves } = zone('person.keeper', 'prop.sign.gate'), joined = joinMovers(moves)!, left: Mesh[] = []
    moves.traverse((o) => { if (o instanceof Mesh && o.layers.mask !== 0) left.push(o) })
    expect(left.length).toBeGreaterThan(0)
    for (const m of left) expect(Object.hasOwn(m, 'onBeforeRender')).toBe(true)
    joined.dispose()
  })
})

describe('the shadows of what moves', () => {
  it('are cut from where each thing is, as those of what stands are', () => {
    const { root, moves } = zone('person.keeper', 'animal.triceratops', 'gate.pen'), pass = movingShadows([moves])
    root.add(pass.mesh)
    pass.update()
    const its = drawn(pass.mesh)
    // What stands is cut with its zone at the world's corner.
    root.position.set(0, 0, 0)
    const still = shadowPass([moves]).mesh.geometry.getAttribute('position') as BufferAttribute
    same(its, Array.from({ length: still.count }, (_, k) => new Vector3().fromBufferAttribute(still, k)))
  })
  it('of who cannot be seen are none, and are there again when he can', () => {
    const { root, moves, all } = zone('person.keeper', 'person.keeper'), pass = movingShadows([moves]), x = all[0]!.root.position.x, there = (): number => drawn(pass.mesh).filter((v) => v.length() > 1e-9).length / corners(pass.mesh).count
    root.add(pass.mesh)
    pass.update((at) => at < x + 4)
    expect(there()).toBeLessThan(0.9)
    pass.update()
    expect(there()).toBe(1)
  })
})
