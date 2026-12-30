// What a simpler form (src/gfx/form/coarser.ts) leaves of the triangles of each asset, by how many metres a dot of the screen is there; and what the ones that are left are. Run by tools/look/forms.ts.
import { InstancedMesh, Mesh, type BufferAttribute } from 'three'
import { assetSpec, type AssetName } from '../../src/contract/asset-names.ts'
import { getAsset } from '../../src/assets/registry.ts'
import { tile } from '../../src/assets/looks/brochure/ink.ts'
import { coarser } from '../../src/gfx/form/coarser.ts'

const plain: ReadonlySet<number> = new Set([tile.enamel, tile.hide, tile.skin, tile.brush, tile.leaflet, tile.tooth, tile.cap, tile.enamelRed])
export function formsOf(names: readonly string[], dots: readonly number[]): string[] {
  return (names as readonly AssetName[]).map((name) => {
    const root = getAsset(name, assetSpec(name).size, 0, 'builder').root, cuts: Mesh[] = []
    root.traverseVisible((o) => { if (o instanceof Mesh) cuts.push(o) })
    let whole = 0, dead = 0
    const rows = dots.map(() => ({ n: 0, left: 0, sticks: 0, specks: 0, boards: 0, leaves: 0, fewer: 0, ms: 0 }))
    for (const m of cuts) {
      const get = (k: string): Float32Array => (m.geometry.getAttribute(k) as BufferAttribute).array as Float32Array, lists = { position: get('position'), normal: get('normal'), paint: get('paint'), uv: get('uv') }, many = m instanceof InstancedMesh ? m.count : 1
      whole += (lists.position.length / 9) * many
      const p = lists.position, same = (a: number, b: number): boolean => [0, 1, 2].every((k) => Math.abs(p[a + k]! - p[b + k]!) < 5e-4)
      for (let i = 0; i < p.length; i += 9) if (same(i, i + 3) || same(i + 3, i + 6) || same(i, i + 6)) dead += many
      dots.forEach((d, i) => { const t = performance.now(), c = coarser(lists, d, (s) => plain.has(s)), r = rows[i]!; r.ms += performance.now() - t; r.n += (c.position.length / 9) * many; for (const k of ['left', 'sticks', 'specks', 'boards', 'leaves', 'fewer'] as const) r[k] += c.kinds[k] * many })
    }
    return `${name.padEnd(20)} ${String(whole).padStart(6)} (${dead} without surface) in ${cuts.length} cuts: ${rows.map((r, i) => `${dots[i]} m ${r.n} (${(['left', 'sticks', 'specks', 'boards', 'leaves', 'fewer'] as const).filter((k) => r[k]).map((k) => `${k} ${r[k]}`).join(', ')}; ${r.ms.toFixed(0)} ms)`).join(' | ')}`
  })
}
