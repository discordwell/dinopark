/** What tools/look/high-figures.ts asks: run inside vite, for the art is not a program of its own. */
import { Matrix4, Mesh, Vector3, InstancedMesh } from 'three'
import { getAsset } from '../../src/assets/registry.ts'
import '../../src/assets/looks/brochure/index.ts'
import { assetSpec, type AssetName } from '../../src/contract/asset-names.ts'

const KINDS = { gallimimus: 'animal.gallimimus', velociraptor: 'animal.velociraptor', triceratops: 'animal.triceratops', tyrannosaurus: 'animal.apex', dilophosaurus: 'animal.dilophosaurus', stegosaurus: 'animal.stegosaurus', diplodocus: 'animal.diplodocus' } as const
type P = readonly [number, number]
/** Cells of the grid along the longest side, and by how many of them a corner may be off. */
const FINE = 200, OFF = 2.4

function simple(all: readonly P[], off: number): P[] {
  const keep = new Set<number>([0]), n = all.length
  let far = 0, at = 0
  all.forEach((p, i) => { const d = Math.hypot(p[0] - all[0]![0], p[1] - all[0]![1]); if (d > far) { far = d; at = i } })
  keep.add(at)
  const cut = (a: number, b: number): void => {
    const [p, q] = [all[a]!, all[b % n]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    let most = off, k = -1
    for (let i = a + 1; i < b; i++) { const r = all[i]!, d = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / l; if (d > most) { most = d; k = i } }
    if (k >= 0) { keep.add(k); cut(a, k); cut(k, b) }
  }
  cut(0, at); cut(at, n)
  return [...keep].sort((a, b) => a - b).map((i) => all[i]!)
}

/** Follows the edge of what is set, the longest one there is. */
function edge(on: (x: number, y: number) => boolean, w: number, h: number): P[] {
  const next = new Map<string, P[]>(), key = (p: P): string => p.join()
  const add = (a: P, b: P): void => { const k = key(a); next.set(k, [...(next.get(k) ?? []), b]) }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) {
    if (!on(x, y - 1)) add([x, y], [x + 1, y])
    if (!on(x + 1, y)) add([x + 1, y], [x + 1, y + 1])
    if (!on(x, y + 1)) add([x + 1, y + 1], [x, y + 1])
    if (!on(x - 1, y)) add([x, y + 1], [x, y])
  }
  let best: P[] = []
  while (next.size) {
    const start = next.keys().next().value!, line: P[] = []
    let k = start
    while (next.has(k)) { const to = next.get(k)!, p = to.pop()!; if (!to.length) next.delete(k); line.push(p); k = key(p) }
    if (line.length > best.length) best = line
  }
  return best
}

export function figures(): { text: string; svg: string } {
  const rows: string[] = [], pictures: string[] = []
  const roots = [...Object.entries(KINDS).map(([kind, asset]) => { const a = getAsset(asset as AssetName, assetSpec(asset as AssetName).size, 0, 'builder'); return [kind, a.root] as const })]
  for (const [kind, root] of roots) {
    root.updateMatrixWorld(true)
    const v = new Vector3(), m = new Matrix4(), tris: [P, P, P][] = []
    root.traverseVisible((o) => {
      if (!(o instanceof Mesh)) return
      const pos = o.geometry.getAttribute('position'), index = o.geometry.index, count = index?.count ?? pos.count
      for (let i = 0; i < (o instanceof InstancedMesh ? o.count : 1); i++) {
        if (o instanceof InstancedMesh) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld) } else m.copy(o.matrixWorld)
        for (let j = 0; j + 2 < count; j += 3) tris.push([0, 1, 2].map((k) => { v.fromBufferAttribute(pos, index ? index.getX(j + k) : j + k).applyMatrix4(m); return [v.z, v.y] as const }) as unknown as [P, P, P])
      }
    })
    const all = tris.flat(), x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0])), y1 = Math.max(...all.map((p) => p[1])), step = Math.max(x1 - x0, y1) / FINE
    const w = Math.ceil((x1 - x0) / step) + 1, h = Math.ceil(y1 / step) + 1, grid = new Uint8Array(w * h)
    for (const [a, b, c] of tris) {
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
      if (Math.abs(area) < 1e-9) continue
      const lo = (k: 0 | 1, o: number): number => Math.max(0, Math.floor((Math.min(a[k], b[k], c[k]) - o) / step)), hi = (k: 0 | 1, o: number, n: number): number => Math.min(n - 1, Math.ceil((Math.max(a[k], b[k], c[k]) - o) / step))
      for (let y = lo(1, 0); y <= hi(1, 0, h); y++) for (let x = lo(0, x0); x <= hi(0, x0, w); x++) {
        const p: P = [x0 + (x + 0.5) * step, (y + 0.5) * step], s = (q: P, r: P): number => ((r[0] - q[0]) * (p[1] - q[1]) - (r[1] - q[1]) * (p[0] - q[0])) / area
        if (s(a, b) >= -0.02 && s(b, c) >= -0.02 && s(c, a) >= -0.02) grid[y * w + x] = 1
      }
    }
    // Gaps and hairs thinner than a few cells are closed or left out: from high up they are neither.
    const near = (of: Uint8Array, want: number, r: number): Uint8Array => { const out = new Uint8Array(of.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let hit = false; for (let j = -r; j <= r && !hit; j++) for (let i = -r; i <= r && !hit; i++) if (i * i + j * j <= r * r) { const at = x + i >= 0 && y + j >= 0 && x + i < w && y + j < h ? of[(y + j) * w + x + i]! : 0; hit = at === want } out[y * w + x] = hit ? want : 1 - want } return out }
    grid.set(near(near(grid, 1, 2), 0, 2)); grid.set(near(near(grid, 0, 1), 1, 1))
    const line = simple(edge((x, y) => x >= 0 && y >= 0 && x < w && y < h && grid[y * w + x] === 1, w, h), OFF), long = w - 1
    // By its own length: 1 from tail to nose, from its middle; up from its feet.
    const pts = line.map(([x, y]) => [Math.round((x / long - 0.5) * 1000) / 1000, Math.round((y / long) * 1000) / 1000] as const)
    rows.push(`  ${kind}: '${pts.map((p) => p.join(' ')).join(' ')}',`)
    pictures.push(`<g transform="translate(${20 + (pictures.length % 4) * 230},${200 + Math.floor(pictures.length / 4) * 200})"><path fill="#ff7014" stroke="#123849" stroke-width="3" d="M${pts.map(([x, y]) => `${((x + 0.5) * 200).toFixed(1)} ${(-y * 200).toFixed(1)}`).join('L')}Z"/><text y="20" font-size="14">${kind} ${pts.length} corners, ${(x1 - x0).toFixed(1)} m</text></g>`)
  }
  return { text: `${rows.join('\n')}\n`, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="440"><rect width="960" height="440" fill="#dcebb4"/>${pictures.join('')}</svg>` }
}
