import * as T from 'three'
import { byStretches } from '../../../gfx/form/bySize.ts'
import type { Stretch } from '../../../gfx/form/laid.ts'
import { createPlaces } from './places.ts'
import { lookStock } from './press.ts'

/** Whether anything within `r` metres of a place on the ground can be seen now, in the metres of the zone it stands in. */
export type Sees = (x: number, z: number, r: number) => boolean

/** Every how manieth picture somebody at a place is posed anew in: 1, each. */
export type Often = (x: number, z: number) => number

/** Metres of ground a shadow goes out for each metre of height, at the most (the shadow's own shader, with the sun as it stands by day). */
const FALL = 0.8

interface Caster {
  readonly source: T.Mesh
  /** The corners its shadow is cut from, and how often they had been changed when they were last taken over: a long neck bends its own. */
  readonly from: T.BufferAttribute
  version: number
  /** Its first corner in the pass, and how many each of its copies has; its first place, and how many copies there are. */
  readonly at: number
  readonly casts: number
  readonly first: number
  readonly copies: number
}

/**
 * The shadows of all that moves under `roots`, in one submission as `shadowPass` lays those of what stands, and to look at the same. There every corner of every shadow is worked out by the page; here the
 * corners lie on the card from the start, and in a picture the page says only where each thing is. Asked for as the picture is drawn, when three has just placed everything, so nothing is placed twice.
 * Made again when who is under the roots changes; `update` after they were posed. `sees`: whose shadow falls out of sight has none in this picture.
 */
export function movingShadows(roots: readonly T.Object3D[]) {
  const casters: Caster[] = []
  let corners = 0, count = 0
  for (const root of roots) root.traverseVisible((o) => {
    if (!(o instanceof T.Mesh) || !o.geometry.userData.casts) return
    const casts: number = o.geometry.userData.casts, copies = o instanceof T.InstancedMesh ? o.instanceMatrix.count : 1, from = (o.geometry.userData.silhouette ?? o.geometry.getAttribute('position')) as T.BufferAttribute
    casters.push({ source: o, from, version: from.version, at: corners, casts, first: count, copies })
    corners += casts * copies
    count += copies
  })
  const geometry = new T.BufferGeometry(), position = new T.BufferAttribute(new Float32Array(corners * 3), 3), of = new T.BufferAttribute(new Float32Array(corners), 1)
  geometry.setAttribute('position', position)
  geometry.setAttribute('of', of)
  const take = ({ from, at, casts, copies }: Caster): void => { const own = (from.array as Float32Array).subarray(0, casts * 3); for (let i = 0; i < copies; i++) (position.array as Float32Array).set(own, (at + i * casts) * 3) }
  for (const c of casters) { take(c); for (let i = 0; i < c.copies; i++) (of.array as Float32Array).fill(c.first + i, c.at + i * c.casts, c.at + (i + 1) * c.casts) }
  const places = createPlaces(count), material = lookStock('builder').shadowAt!(places.picture), mesh = new T.Mesh(geometry, material)
  mesh.renderOrder = 2
  mesh.frustumCulled = false
  const at = new T.Matrix4(), one = new T.Matrix4(), reach = new T.Sphere(), now: Stretch[] = []
  // Of a shadow that falls out of sight no corner is worked out.
  byStretches(mesh, () => now)
  let sees: Sees | undefined
  mesh.onBeforeRender = () => {
    const from = places.from(mesh)
    now.length = 0
    for (const { source, first, copies, at: begins, casts } of casters) {
      from(at, source.matrixWorld)
      if (source instanceof T.InstancedMesh) {
        for (let i = 0; i < copies; i++) if (i < source.count) { source.getMatrixAt(i, one); places.set(first + i, one.premultiply(at)) } else places.none(first + i)
        if (source.count) now.push({ from: begins, count: casts * source.count })
        continue
      }
      if (sees) {
        const g = source.geometry
        if (!g.boundingSphere) g.computeBoundingSphere()
        reach.copy(g.boundingSphere!).applyMatrix4(at)
        if (!sees(reach.center.x, reach.center.z, reach.radius + FALL * (Math.max(0, reach.center.y) + reach.radius))) { places.none(first); continue }
      }
      now.push({ from: begins, count: casts })
      places.set(first, at)
    }
    places.told()
  }
  return {
    mesh,
    update(who?: Sees): void {
      sees = who
      for (const c of casters) if (c.version !== c.from.version) {
        c.version = c.from.version
        take(c)
        position.addUpdateRange(c.at * 3, c.casts * c.copies * 3)
        position.needsUpdate = true
      }
    },
    dispose(): void { geometry.dispose(); material.dispose(); places.dispose() },
  }
}
