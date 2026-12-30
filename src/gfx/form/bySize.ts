/**
 * Everything is drawn in the form its size on the screen asks for (R464): the whole one near by, and from where a dot is some centimetres of it, one with no more corners than that shows (coarser.ts).
 * Taken as a scene is about to be drawn, by the very camera it is drawn with, and given back as it is done: whoever else reads what stands there, a shadow being cut, a line of sight, a step on the
 * ground, has never heard of it. Only what says it may (`material.userData.plain`: which of its surfaces are of one ink).
 */
import { BufferAttribute, BufferGeometry, InstancedMesh, Mesh, type Camera, type Material, type Object3D, type Scene, type WebGLRenderer } from 'three'
import { coarser, type Lists } from './coarser.ts'

/** A dot as so many metres of the thing, step by step; a thing is drawn in the last form that is no coarser than its own dot. */
export const STEPS = [0.06, 0.09, 0.13, 0.19, 0.27, 0.38, 0.54, 0.76] as const
/** Of a cut with fewer triangles than this nothing is made; and one that keeps more than this share of them is not worth its place on the card. */
const FEWEST = 24, WORTH = 0.92
/** The page's milliseconds a picture for making them. */
const MAKES_MS = 2

type Forms = (BufferGeometry | null | undefined)[]
export interface BySize {
  /** Every form is made in the picture that asks for it: a tool's pictures are the same however busy its machine is. */
  atOnce: boolean
  /** How many of the picture's dots count for one: 1, and more where fewer corners are wanted than can be left out unseen. */
  per: number
  /** Checks only: whole for everything, to compare. */
  whole: boolean
  /** Checks only: of what is called this alone, by its own name or that of whatever it hangs in; and what was drawn in another form in the last picture, by name. */
  only: string | null
  names(): readonly string[]
  /** Checks only: how many wait to be made, and what was drawn in another form in the last picture: cuts, and triangles before and after. */
  told(): { readonly waits: number; readonly cuts: number; readonly before: number; readonly after: number }
}

/** The corners a cut draws, of all it has. */
const drawnOf = (g: BufferGeometry): readonly [from: number, to: number] => { const n = g.getAttribute('position')?.count ?? 0; return [Math.min(n, g.drawRange.start), Math.min(n, g.drawRange.start + g.drawRange.count)] }
const listOf = (g: BufferGeometry, name: string): Float32Array | null => { const a = g.getAttribute(name), [from, to] = drawnOf(g); return a instanceof BufferAttribute && a.array instanceof Float32Array ? a.array.subarray(from * a.itemSize, to * a.itemSize) : null }
function facesOf(p: Float32Array): Float32Array {
  const out = new Float32Array(p.length)
  for (let t = 0; t < p.length; t += 9) {
    const ax = p[t + 3]! - p[t]!, ay = p[t + 4]! - p[t + 1]!, az = p[t + 5]! - p[t + 2]!, bx = p[t + 6]! - p[t]!, by = p[t + 7]! - p[t + 1]!, bz = p[t + 8]! - p[t + 2]!, x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1
    for (let k = 0; k < 9; k += 3) { out[t + k] = x / l; out[t + k + 1] = y / l; out[t + k + 2] = z / l }
  }
  return out
}
/** The other form of a cut; null when it has none worth having. */
function made(g: BufferGeometry, dot: number, plain: ReadonlySet<number>): BufferGeometry | null {
  const position = listOf(g, 'position'), paint = listOf(g, 'paint')
  if (!position) return null
  // A shadow is told by nothing but where its corners are: one ink all over.
  const n = position.length / 3, lists: Lists = { position, normal: listOf(g, 'normal') ?? facesOf(position), paint: paint ?? new Float32Array(n * 4), uv: listOf(g, 'uv') ?? new Float32Array(n * 2) }, c = coarser(lists, dot, (s) => plain.has(Math.round(s)))
  if (c.position.length > position.length * WORTH) return null
  const out = new BufferGeometry()
  for (const [name, list, n] of [['position', c.position, 3], ['normal', c.normal, 3], ['paint', c.paint, 4], ['uv', c.uv, 2]] as const) if (paint || name === 'position') out.setAttribute(name, new BufferAttribute(list, n))
  // Culled by where the whole one reaches, which is no less.
  out.boundingSphere = g.boundingSphere
  out.boundingBox = g.boundingBox
  return out
}

export function drawsBySize(scene: Scene): BySize {
  const forms = new Map<BufferGeometry, Forms>(), waits = new Map<BufferGeometry, { readonly step: number; readonly plain: ReadonlySet<number> }>(), swapped: [Mesh, BufferGeometry][] = []
  let cuts = 0, before = 0, after = 0
  const forget = (e: { target: BufferGeometry }): void => { e.target.removeEventListener('dispose', forget); for (const f of forms.get(e.target) ?? []) f?.dispose(); forms.delete(e.target); waits.delete(e.target) }
  const makes = (g: BufferGeometry, step: number, plain: ReadonlySet<number>): void => {
    let all = forms.get(g)
    if (!all) { forms.set(g, (all = [])); g.addEventListener('dispose', forget) }
    all[step] = made(g, STEPS[step]!, plain)
  }
  const nameOf = (o: Object3D): string => { for (let p: Object3D | null = o; p; p = p.parent) if (p.name) return p.name.replace(/@.*/, ''); return '' }
  let names = new Set<string>()
  const it: BySize = { atOnce: false, per: 1, whole: false, only: null, names: () => [...names], told: () => ({ waits: waits.size, cuts, before, after }) }
  /** How large a cut is laid, by its first copy that is anywhere. */
  const scaleOf = (m: Mesh): number => {
    const e = m.matrixWorld.elements, own = Math.hypot(e[0]!, e[1]!, e[2]!)
    if (!(m instanceof InstancedMesh)) return own
    const a = m.instanceMatrix.array
    for (let i = 0; i < m.count; i++) { const s = Math.hypot(a[i * 16]!, a[i * 16 + 1]!, a[i * 16 + 2]!); if (s > 0) return own * s }
    return 0
  }
  /** Metres to the nearest of it, by the camera. */
  const awayOf = (m: Mesh, to: readonly number[]): number => {
    const e = m.matrixWorld.elements, g = m.geometry, deep = (x: number, y: number, z: number): number => -(to[2]! * x + to[6]! * y + to[10]! * z + to[14]!)
    if (!g.boundingSphere) g.computeBoundingSphere()
    const s = g.boundingSphere!, r = s.radius * scaleOf(m)
    if (!(m instanceof InstancedMesh)) { const { x, y, z } = s.center; return deep(e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, e[2]! * x + e[6]! * y + e[10]! * z + e[14]!) - r }
    // A crowd says nothing of where it is; each of its copies stands about its own foot.
    const a = m.instanceMatrix.array, reach = r + s.center.length() * scaleOf(m)
    let near = Infinity
    for (let i = 0; i < m.count; i++) { const k = i * 16; if (a[k] !== 0 || a[k + 1] !== 0 || a[k + 2] !== 0) { const x = a[k + 12]!, y = a[k + 13]!, z = a[k + 14]!; near = Math.min(near, deep(e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, e[2]! * x + e[6]! * y + e[10]! * z + e[14]!)) } }
    return near - reach
  }
  scene.onBeforeRender = (renderer: WebGLRenderer, _scene: Scene, camera: Camera) => {
    if (it.whole) return
    cuts = before = after = 0
    names = new Set()
    const p = camera.projectionMatrix.elements, high = renderer.getRenderTarget()?.height ?? renderer.domElement.height, flat = p[15] === 1, dotAt = (2 * it.per) / (p[5]! * high), to = camera.matrixWorldInverse.elements
    const look = (o: Object3D): void => {
      if (!o.visible) return
      if (o instanceof Mesh && o.layers.test(camera.layers)) {
        const g = o.geometry as BufferGeometry, plain = (o.material as Material).userData?.plain as ReadonlySet<number> | undefined, n = g.index ? 0 : drawnOf(g)[1] - drawnOf(g)[0]
        if (plain && n >= FEWEST * 3 && !g.userData.bends && !Object.hasOwn(o, 'onBeforeRender')) {
          const scale = scaleOf(o), dot = scale > 0 ? (flat ? dotAt : dotAt * Math.max(0, awayOf(o, to))) / scale : 0
          let step = -1
          while (step + 1 < STEPS.length && STEPS[step + 1]! <= dot) step++
          if (step >= 0) {
            if (it.atOnce && forms.get(g)?.[step] === undefined) makes(g, step, plain)
            const all = forms.get(g), form = all?.[step]
            if (form === undefined) waits.set(g, { step, plain })
            else if (form && (it.only === null || nameOf(o) === it.only)) { names.add(nameOf(o)); swapped.push([o, g]); o.geometry = form; const many = o instanceof InstancedMesh ? o.count : 1; cuts++; before += (n / 3) * many; after += (form.getAttribute('position').count / 3) * many }
          }
        }
      }
      for (const c of o.children) look(c)
    }
    look(scene)
  }
  scene.onAfterRender = () => {
    for (const [m, g] of swapped) m.geometry = g
    swapped.length = 0
    const from = performance.now()
    for (const [g, { step, plain }] of waits) { if (performance.now() - from > MAKES_MS) break; waits.delete(g); makes(g, step, plain) }
  }
  return it
}
