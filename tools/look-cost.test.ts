import { expect, it } from 'vitest'
import { InstancedMesh, Mesh, type Object3D } from 'three'
import { assetSpec, type AssetName } from '../src/contract/asset-names.ts'
import { getAsset } from '../src/assets/registry.ts'
import { batchCopies, batchPack, brochure, shadowPass } from '../src/assets/looks/brochure/index.ts'

// Visible opaque submissions, including every instance. The stencil is a separate pass per patch.
function count(root: Object3D) {
  let triangles = 0, calls = 0
  root.traverseVisible((node) => {
    if (!(node instanceof Mesh)) return
    const g = node.geometry
    triangles += ((g.index?.count ?? g.getAttribute('position').count) / 3) *
      (node instanceof InstancedMesh ? node.count : 1)
    calls++
  })
  return [triangles, calls]
}

for (const look of ['builder', 'breach'] as const) {
  const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, look)
  it('holds the ' + look + ' submissions to the original brochure', () => {
    const lab = make('building.lab')
    const runner = make('animal.velociraptor')
    runner.setPose('walk', 1.14)
    const pack = Array.from({ length: 20 }, (_, i) => {
      const a = make('animal.compy')
      a.setPose('walk', i * 0.113)
      a.root.position.x = i - 10
      return a
    })
    const compys = batchPack(pack)
    const tiles = [2, 10, 10, 10, 8].map((mask, i) => {
      const asset = make('ground.water', mask)
      asset.root.position.x = 24 * i
      return { key: 'river' + mask, asset }
    })
    const river = batchCopies(tiles)
    const totals = [lab, runner, compys, river].map(({ root }) => count(root))
    console.log(look, 'lab, raptor, 20 compys, five river cells', JSON.stringify(totals))
    const limits = look === 'builder'
      ? [[4204, 1], [2236, 7], [7920, 7], [1386, 3]]
      : [[4141, 1], [2201, 7], [7280, 7], [946, 3]]
    totals.forEach((row, i) => row.forEach((n, j) => {
      expect(n).toBeGreaterThan(0)
      expect(n).toBeLessThanOrEqual(limits[i]![j]!)
    }))
    for (const a of [compys, river, lab, runner, ...pack, ...tiles.map(t => t.asset)]) a.dispose()
  })
}

// Rebuild the packet table on demand, in registry order. Count each clip at its opening pose.
// Probe every mask, every outfit and representative scatter seeds.
if (process.env.LOOK_COSTS) it('reports the per-asset maxima for the packet', () => {
  for (const { name } of [...brochure].sort((a, b) => a.name.localeCompare(b.name))) {
    const variants = name === 'ground.path' ? 32 :
      ['ground.water', 'ground.ridge'].includes(name) ? 16 :
      name.startsWith('animal.') || name.startsWith('building.') ? 1 : 7
    const rows = (['builder', 'breach'] as const).map(look => {
      let triangles = 0, draws = 0, stencil = 0
      for (let i = 0; i < variants; i++) {
        const a = getAsset(name, assetSpec(name).size, i, look)
        for (const clip of a.clips.length ? a.clips : ['']) {
          a.setPose(clip, 0)
          const [t, d] = count(a.root)
          triangles = Math.max(triangles, t!)
          draws = Math.max(draws, d!)
          if (look === 'builder') {
            const pass = shadowPass([a.root])
            stencil = Math.max(stencil, count(pass.mesh)[0]!)
            pass.dispose()
          }
        }
        a.dispose()
      }
      return { triangles, draws, stencil }
    })
    const day = rows[0]!, night = rows[1]!
    console.log(`| \`${name}\` | ${day.triangles} | ${night.triangles} | ${day.draws}/${night.draws} | ${day.stencil} |`)
  }
})
