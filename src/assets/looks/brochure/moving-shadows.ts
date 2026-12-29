import * as T from 'three'
import { lookStock } from './press.ts'

/** Whether anything within `r` metres of a place on the ground can be seen now, in the metres of the zone it stands in. */
export type Sees = (x: number, z: number, r: number) => boolean

/** Metres of ground a shadow goes out for each metre of height, at the most (the shadow's own shader, with the sun as it stands by day). */
const FALL = 0.8
/** Places in one row of the picture that tells the card where each thing is: four dots of it a place. */
const ROW = 64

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
    const casts: number = o.geometry.userData.casts, copies = o instanceof T.InstancedMesh ? o.count : 1, from = (o.geometry.userData.silhouette ?? o.geometry.getAttribute('position')) as T.BufferAttribute
    casters.push({ source: o, from, version: from.version, at: corners, casts, first: count, copies })
    corners += casts * copies
    count += copies
  })
  const geometry = new T.BufferGeometry(), position = new T.BufferAttribute(new Float32Array(corners * 3), 3), of = new T.BufferAttribute(new Float32Array(corners), 1)
  geometry.setAttribute('position', position)
  geometry.setAttribute('of', of)
  const take = ({ from, at, casts, copies }: Caster): void => { const own = (from.array as Float32Array).subarray(0, casts * 3); for (let i = 0; i < copies; i++) (position.array as Float32Array).set(own, (at + i * casts) * 3) }
  for (const c of casters) { take(c); for (let i = 0; i < c.copies; i++) (of.array as Float32Array).fill(c.first + i, c.at + i * c.casts, c.at + (i + 1) * c.casts) }
  const rows = Math.max(1, Math.ceil(count / ROW)), places = new Float32Array(ROW * rows * 16), picture = new T.DataTexture(places, ROW * 4, rows, T.RGBAFormat, T.FloatType)
  const material = lookStock('builder').shadowAt!(picture), mesh = new T.Mesh(geometry, material)
  mesh.renderOrder = 2
  mesh.frustumCulled = false
  const at = new T.Matrix4(), one = new T.Matrix4(), reach = new T.Sphere()
  let sees: Sees | undefined
  mesh.onBeforeRender = () => {
    // By the metres of whatever the shadow hangs in, which stands somewhere and is not turned.
    const home = mesh.matrixWorld.elements, x = home[12]!, z = home[14]!
    for (const { source, first, copies } of casters) {
      at.copy(source.matrixWorld)
      at.elements[12]! -= x
      at.elements[14]! -= z
      if (source instanceof T.InstancedMesh) {
        for (let i = 0; i < copies; i++) { source.getMatrixAt(i, one); one.premultiply(at).toArray(places, (first + i) * 16) }
        continue
      }
      if (sees) {
        const g = source.geometry
        if (!g.boundingSphere) g.computeBoundingSphere()
        reach.copy(g.boundingSphere!).applyMatrix4(at)
        if (!sees(reach.center.x, reach.center.z, reach.radius + FALL * (Math.max(0, reach.center.y) + reach.radius))) { places.fill(0, first * 16, first * 16 + 16); continue }
      }
      at.toArray(places, first * 16)
    }
    picture.needsUpdate = true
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
    dispose(): void { geometry.dispose(); material.dispose(); picture.dispose() },
  }
}
