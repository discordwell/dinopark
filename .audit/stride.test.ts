// metres a second each kind's walk goes over the ground at life size, read off its feet: node .audit/stride.ts
// A point of the body that is at its lowest and near the ground stands; how fast it goes backwards then is the speed of the walk.
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { getAsset } from '../src/assets/registry.ts'
import { assetSpec } from '../src/contract/asset-names.ts'
import { SPECIES } from '../src/core/data/species.ts'

for (const [kind, asset, clip] of [...Object.entries(SPECIES).map(([k, s]) => [k, s.asset, 'walk'] as const), ['keeper', 'person.keeper', 'walk'], ['keeper runs', 'person.keeper', 'run']] as const) {
  let one
  try { one = getAsset(asset, assetSpec(asset).size, 0, 'builder') } catch (e) { console.log(kind, (e as Error).message); continue }
  const period = one.clipLength(clip), n = 48, v = new Vector3(), m = new Matrix4(), tracks: { y: number[]; z: number[] }[] = []
  for (let k = 0; k < n; k++) {
    one.setPose(clip, (k * period) / n)
    one.root.updateMatrixWorld(true)
    let at = 0
    one.root.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const p = o.geometry.attributes.position, copies = o instanceof InstancedMesh ? o.count : 1
      for (let c = 0; c < copies; c++) {
        if (o instanceof InstancedMesh) { o.getMatrixAt(c, m); m.premultiply(o.matrixWorld) } else m.copy(o.matrixWorld)
        for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m); const t = (tracks[at++] ??= { y: [], z: [] }); t.y.push(v.y); t.z.push(v.z) }
      }
    })
  }
  const speeds: number[] = []
  for (const { y, z } of tracks) {
    if (y.length !== n) continue
    const low = Math.min(...y)
    if (low > 0.08) continue
    for (let k = 0; k < n; k++) { const j = (k + 1) % n; if (y[k]! < low + 0.004 && y[j]! < low + 0.004) speeds.push(-((z[j]! - z[k]!) * n) / period) }
  }
  speeds.sort((a, b) => a - b)
  const at = (q: number): string => (speeds[Math.floor(speeds.length * q)] ?? NaN).toFixed(2)
  console.log(`${kind}: ${at(0.5)} m/s (${at(0.2)} to ${at(0.8)}), a step of ${period.toFixed(2)} s, ${speeds.length} readings`)
}

