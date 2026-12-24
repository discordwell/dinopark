/**
 * The park's own animals held still: one of them cast as a statue, in its coat, or cut from a hedge. The rig is posed
 * once and its meshes are made one, so a statue costs what a tree does and can be laid, lifted and shadowed as one.
 */
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, type Object3D } from 'three'
import type { AssetInstance } from '../../../../contract/assets.ts'
import { assetSpec } from '../../../../contract/asset-names.ts'
import { SPECIES } from '../../../../core/data/species.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import { setCoat } from '../coats.ts'
import { tile, type Press } from '../ink.ts'
import type { LitDef } from '../lights.ts'

const NAMES = ['position', 'normal', 'paint', 'uv'] as const

/** How each kind holds itself when it is to be looked at: a clip and its moment. */
const HOLDS: Readonly<Partial<Record<SpeciesId, readonly [string, number]>>> = {
  tyrannosaurus: ['roar', 0.9], velociraptor: ['warn', 0.6], dilophosaurus: ['warn', 0.6], gallimimus: ['run', 0.2],
}

export interface Cast {
  readonly geometry: BufferGeometry
  /** Corners, three to a triangle. */
  readonly count: number
}

/** Every mesh under `root` that shows, as it stands, each corner written out: position, normal, paint and lettering. */
export function pressed(root: Object3D): Record<(typeof NAMES)[number], number[]> {
  const out: Record<(typeof NAMES)[number], number[]> = { position: [], normal: [], paint: [], uv: [] }
  const m = new Matrix4(), one = new Matrix4()
  root.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return
    const g = o.geometry as BufferGeometry, index = g.getIndex(), n = index ? index.count : g.getAttribute('position').count
    for (let c = 0; c < (o instanceof InstancedMesh ? o.count : 1); c++) {
      m.copy(o.matrixWorld)
      if (o instanceof InstancedMesh) { o.getMatrixAt(c, one); m.multiply(one) }
      for (const name of NAMES) {
        const a = g.getAttribute(name) as BufferAttribute | undefined
        if (!a) continue
        const e = m.elements
        for (let j = 0; j < n; j++) {
          const i = index ? index.getX(j) : j
          if (name === 'position' || name === 'normal') {
            const x = a.getX(i), y = a.getY(i), z = a.getZ(i), w = name === 'position' ? 1 : 0
            const v = [e[0]! * x + e[4]! * y + e[8]! * z + e[12]! * w, e[1]! * x + e[5]! * y + e[9]! * z + e[13]! * w, e[2]! * x + e[6]! * y + e[10]! * z + e[14]! * w]
            const len = w ? 1 : Math.hypot(v[0]!, v[1]!, v[2]!) || 1
            out[name].push(v[0]! / len, v[1]! / len, v[2]! / len)
          } else for (let q = 0; q < a.itemSize; q++) out[name].push(a.getComponent(i, q))
        }
      }
    }
  })
  return out
}
/** What `pressed` gives, as one geometry. */
export function solid(out: ReturnType<typeof pressed>): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(out.position, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(out.normal, 3))
  geometry.setAttribute('paint', new Float32BufferAttribute(out.paint, 4))
  geometry.setAttribute('uv', new Float32BufferAttribute(out.uv, 2))
  return geometry
}

/** The animal, as it was born (`press.traits`), posed and made one piece of `long` metres at most, standing at y `up`; `paint` may change each triangle's ink. */
export function cast(press: Press, defs: ReadonlyMap<string, LitDef>, species: SpeciesId, coat: string | null, long: number, tall: number, up: number, paint?: (rgb: readonly [number, number, number], tri: number) => readonly [number, number, number], hold?: readonly [string, number]): Cast {
  const asset = SPECIES[species].asset
  const animal: AssetInstance = defs.get(asset)!.make(0, press.night ? 'breach' : 'builder', press.traits)
  const [clip, t] = hold && animal.clips.includes(hold[0]) ? hold : HOLDS[species] ?? ['roar', 0.8]
  const held = animal.clips.includes(clip) ? clip : 'idle'
  animal.setPose(held, t)
  setCoat(animal, coat)
  const [, h, l] = assetSpec(asset).size, k = Math.min(long / l, tall / h)
  animal.root.scale.setScalar(k)
  animal.root.position.set(0, up, 0)
  animal.root.updateMatrixWorld(true)
  const out = pressed(animal.root)
  animal.dispose()
  const count = out.position.length / 3
  if (paint) {
    for (let v = 0; v < count; v += 3) {
      const rgb = paint([out.paint[v * 4]!, out.paint[v * 4 + 1]!, out.paint[v * 4 + 2]!], v / 3)
      for (let q = 0; q < 3; q++) {
        for (let c = 0; c < 3; c++) out.paint[(v + q) * 4 + c] = rgb[c]!
        out.paint[(v + q) * 4 + 3] = tile.enamel
        out.uv[(v + q) * 2] = 0
        out.uv[(v + q) * 2 + 1] = 0
      }
    }
  }
  const geometry = solid(out)
  if (!press.night) geometry.userData.casts = count
  return { geometry, count }
}
