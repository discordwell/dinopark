/**
 * What a scene is drawn with, taken anew for each picture by the very camera it is drawn by (R464):
 *   every cut in the form its size on the screen asks for: the whole one near by, and from where a dot is some centimetres of it, one with no more corners than that shows (coarser.ts);
 *   of what is joined into one list (`byStretches`) only what is there and can be seen;
 *   of a wide cut (`byFields`) only the fields of ground that can be seen, each in its own form, in a few stretches of one list (laid.ts).
 * It is there while the picture is made and gone after it: whoever else reads what stands there, a shadow being cut, a line of sight, a step on the ground, meets the cuts as they were made. Only what says
 * it may is drawn so: `material.userData.plain`, which of its surfaces are of one ink. The forms are made off the page's thread; till one is there the thing is drawn as it is.
 */
import { Box3, BufferAttribute, BufferGeometry, Frustum, Group, InstancedMesh, Matrix4, Mesh, type Camera, type Material, type Object3D, type Scene, type WebGLRenderer } from 'three'
import { stretches, type Field, type Stretch } from './laid.ts'
import { make, type FormAnswer, type FormAsk } from './make.ts'

/** A dot as so many metres of the thing, step by step; a thing is drawn in the last form that is no coarser than its own dot. */
export const STEPS = [0.07, 0.12, 0.2, 0.32, 0.5, 0.8] as const
/** Of a cut with fewer triangles than this no form is made; and one that keeps more than this share of them is not worth its place on the card. */
const FEWEST = 24, WORTH = 0.92
/** Of one form of a wide cut no more stretches than this are drawn; and so many corners between two are drawn along rather than asked for apart. */
const MOST = 3, ALONG = 900
/** So many answers are taken a picture, for the card is handed what is in them. */
const TAKES = 8

/** What a wide cut says of itself: metres on a side of its fields, and metres its drawing reaches beyond its corners, as a shadow does. */
interface ByFields { readonly square: number; readonly over: number }
export const byFields = (mesh: Mesh, square: number, over = 0): void => { mesh.geometry.userData.fields = { square, over } satisfies ByFields }

/** What is joined of many things says which stretches of its list are there now, asked after its own `onBeforeRender` has placed them. */
export const byStretches = (mesh: Mesh, now: () => readonly Stretch[]): void => { mesh.userData.stretches = now }

interface Form { readonly geometry: BufferGeometry; readonly fields: readonly Field[] | null; readonly drawn: Mesh[] }
/** By step; null: asked for, or there is none worth having. */
interface Known { readonly forms: Map<number, Form | null>; readonly plain: readonly number[] }
export interface BySize {
  /** Every form is made in the picture that asks for it: a tool's pictures are the same however busy its machine is. */
  atOnce: boolean
  /** How many of the picture's dots count for one: 1, and more where fewer corners are wanted than can be left out unseen. */
  per: number
  /** Checks only: everything as it was made, to compare. */
  whole: boolean
  /** Checks only: of what is called this alone, by its own name or that of whatever it hangs in; and what was drawn otherwise in the last picture, by name. */
  only: string | null
  names(): readonly string[]
  /** Checks only: how many forms are being made, and what was drawn otherwise in the last picture: cuts, and triangles before and after. */
  told(): { readonly waits: number; readonly cuts: number; readonly before: number; readonly after: number }
}

/** The corners a cut draws, of all it has. */
const drawnOf = (g: BufferGeometry): readonly [from: number, to: number] => { const n = g.getAttribute('position')?.count ?? 0; return [Math.min(n, g.drawRange.start), Math.min(n, g.drawRange.start + g.drawRange.count)] }
const EMPTY = new Float32Array(0)
const listOf = (g: BufferGeometry, name: string): Float32Array => { const a = g.getAttribute(name), [from, to] = drawnOf(g); return a instanceof BufferAttribute && a.array instanceof Float32Array ? a.array.slice(from * a.itemSize, to * a.itemSize) : EMPTY }
/** The step of a wide cut that is whole, only laid by fields. */
const WHOLE = -1
const nameOf = (o: Object3D): string => { for (let p: Object3D | null = o; p; p = p.parent) if (p.name) return p.name.replace(/@.*/, ''); return '' }

export function drawsBySize(scene: Scene): BySize {
  const known = new Map<BufferGeometry, Known>(), asked = new Map<number, { readonly g: BufferGeometry; readonly step: number }>(), answers: FormAnswer[] = [], swapped: [Mesh, BufferGeometry][] = [], hidden: Mesh[] = []
  /** What wide cuts are drawn with: in the scene only while it is drawn. */
  const stands = new Group()
  stands.matrixWorldAutoUpdate = false
  let ids = 0, cuts = 0, before = 0, after = 0, names = new Set<string>(), worker: Worker | null | undefined
  const forget = (e: { target: BufferGeometry }): void => {
    e.target.removeEventListener('dispose', forget)
    for (const f of known.get(e.target)?.forms.values() ?? []) if (f) { for (const m of f.drawn) m.geometry.dispose(); if (f.geometry !== e.target) f.geometry.dispose() }
    known.delete(e.target)
  }
  const takes = ({ id, lists, fields }: FormAnswer): void => {
    const { g, step } = asked.get(id)!, k = known.get(g)
    asked.delete(id)
    if (!k) return
    // Against the next finer one, where there is one.
    const finer = [...k.forms].filter(([s, f]) => f && s < step).sort((a, b) => b[0] - a[0])[0]?.[1], corners = finer ? finer.geometry.getAttribute('position').count : drawnOf(g)[1] - drawnOf(g)[0]
    if (step !== WHOLE && lists.position.length / 3 > corners * WORTH) return
    const out = new BufferGeometry()
    for (const [name, list, wide] of [['position', lists.position, 3], ['normal', lists.normal, 3], ['paint', lists.paint, 4], ['uv', lists.uv, 2]] as const) if (g.getAttribute(name)) out.setAttribute(name, new BufferAttribute(list, wide))
    if (g.boundingSphere) out.boundingSphere = g.boundingSphere
    if (g.boundingBox) out.boundingBox = g.boundingBox
    k.forms.set(step, { geometry: out, fields, drawn: [] })
  }
  const newWorker = (): Worker | null => {
    try {
      const w = new Worker(new URL('./forms.worker.ts', import.meta.url), { type: 'module' })
      w.onmessage = ({ data }: MessageEvent<FormAnswer>) => { answers.push(data) }
      // Without it everything is drawn as it was made.
      w.onerror = () => { w.terminate(); worker = null }
      return w
    } catch { return null }
  }
  /** The last form there is that is no coarser than `step`; and that one asked for, if it never was. */
  function formOf(g: BufferGeometry, step: number, plain: ReadonlySet<number>, by: ByFields | null): Form | null {
    let k = known.get(g)
    if (!k) { known.set(g, (k = { forms: new Map(), plain: [...plain] })); g.addEventListener('dispose', forget) }
    if (!k.forms.has(step)) {
      // A wide one is laid by its fields first, and its other forms are made from that.
      if (by && step !== WHOLE && !k.forms.get(WHOLE)) { const w = formOf(g, WHOLE, plain, by); if (!w || !it.atOnce) return w }
      const from = by && step !== WHOLE ? k.forms.get(WHOLE)! : null, source = from?.geometry ?? g
      const ask: FormAsk = { id: ids++, lists: { position: listOf(source, 'position'), normal: listOf(source, 'normal'), paint: listOf(source, 'paint'), uv: listOf(source, 'uv') }, square: by && !from ? by.square : null, fields: from?.fields ?? null, dot: step === WHOLE ? null : STEPS[step]!, plain: k.plain }
      k.forms.set(step, null)
      if (it.atOnce) { asked.set(ask.id, { g, step }); takes(make(ask)) }
      else {
        worker = worker === undefined ? newWorker() : worker
        if (worker) { asked.set(ask.id, { g, step }); worker.postMessage(ask, [ask.lists.position, ask.lists.normal, ask.lists.paint, ask.lists.uv].filter((l) => l.length).map((l) => l.buffer as ArrayBuffer)) }
      }
    }
    for (let s = step; s >= (by ? WHOLE : 0); s--) { const f = k.forms.get(s); if (f) return f }
    return null
  }
  const it: BySize = { atOnce: false, per: 1, whole: false, only: null, names: () => [...names], told: () => ({ waits: asked.size, cuts, before, after }) }

  /** How large a cut is laid, by its first copy that is anywhere. */
  const scaleOf = (m: Mesh): number => {
    const e = m.matrixWorld.elements, own = Math.hypot(e[0]!, e[1]!, e[2]!)
    if (!(m instanceof InstancedMesh)) return own
    const a = m.instanceMatrix.array
    for (let i = 0; i < m.count; i++) { const s = Math.hypot(a[i * 16]!, a[i * 16 + 1]!, a[i * 16 + 2]!); if (s > 0) return own * s }
    return 0
  }
  /** Metres to the nearest of it, into the picture, by the camera. */
  const awayOf = (m: Mesh, to: readonly number[], scale: number): number => {
    const e = m.matrixWorld.elements, g = m.geometry, deep = (x: number, y: number, z: number): number => -(to[2]! * x + to[6]! * y + to[10]! * z + to[14]!)
    const at = (x: number, y: number, z: number): number => deep(e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, e[2]! * x + e[6]! * y + e[10]! * z + e[14]!)
    if (!g.boundingSphere) g.computeBoundingSphere()
    const s = g.boundingSphere!, r = s.radius * scale
    if (!(m instanceof InstancedMesh)) return at(s.center.x, s.center.y, s.center.z) - r
    // A crowd says nothing of where it is; each of its copies stands about its own foot.
    const a = m.instanceMatrix.array, reach = r + s.center.length() * scale
    let near = Infinity
    for (let i = 0; i < m.count; i++) { const k = i * 16; if (a[k] !== 0 || a[k + 1] !== 0 || a[k + 2] !== 0) near = Math.min(near, at(a[k + 12]!, a[k + 13]!, a[k + 14]!)) }
    return near - reach
  }
  const stepOf = (dot: number): number => { let s = -1; while (s + 1 < STEPS.length && STEPS[s + 1]! <= dot) s++; return s }

  /** These stretches of a form are drawn, for `o`, which is not. */
  function drawn(o: Mesh, form: Form, these: readonly Stretch[]): void {
    these.forEach(({ from, count }, k) => {
      let m = form.drawn[k]
      if (!m) {
        const part = new BufferGeometry()
        for (const [name, a] of Object.entries(form.geometry.attributes)) part.setAttribute(name, a)
        form.drawn[k] = m = new Mesh(part, o.material)
        m.frustumCulled = false
        m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false
      }
      m.name = o.name
      m.renderOrder = o.renderOrder
      m.matrixWorld.copy(o.matrixWorld)
      m.geometry.setDrawRange(from, count)
      stands.children.push(m)
      m.parent = stands
      after += count / 3
    })
  }
  const instead = (o: Mesh, g: BufferGeometry): void => { o.layers.mask = 0; hidden.push(o); cuts++; before += (drawnOf(g)[1] - drawnOf(g)[0]) / 3 }
  function drawStretches(o: Mesh, g: BufferGeometry, now: () => readonly Stretch[], renderer: WebGLRenderer, camera: Camera): void {
    let k = known.get(g)
    if (!k) { known.set(g, (k = { forms: new Map([[WHOLE, { geometry: g, fields: null, drawn: [] }]]), plain: [] })); g.addEventListener('dispose', forget) }
    o.onBeforeRender(renderer, scene, camera, g, o.material as Material, null as never)
    instead(o, g)
    drawn(o, k.forms.get(WHOLE)!, stretches(now(), MOST, ALONG))
  }

  const lens = new Matrix4(), seen = new Frustum(), box = new Box3()
  /** A wide cut: which of its fields can be seen, each in which form, and the stretches that draw them. */
  function drawFields(o: Mesh, g: BufferGeometry, by: ByFields, plain: ReadonlySet<number>, camera: Camera, dotAt: number, flat: boolean): void {
    const whole = formOf(g, WHOLE, plain, by)
    if (!whole) return
    lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(o.matrixWorld)
    seen.setFromProjectionMatrix(lens)
    const e = lens.elements, scale = scaleOf(o), those = new Map<Form, Field[]>()
    whole.fields!.forEach((f, i) => {
      const [x0, y0, z0, x1, y1, z1] = f.box
      box.min.set(x0 - by.over, Math.min(y0, 0), z0 - by.over)
      box.max.set(x1 + by.over, y1, z1 + by.over)
      if (!seen.intersectsBox(box)) return
      // The nearest of its corners, into the picture.
      const away = flat ? 1 : Math.max(0, e[3]! * (e[3]! > 0 ? box.min.x : box.max.x) + e[7]! * (e[7]! > 0 ? box.min.y : box.max.y) + e[11]! * (e[11]! > 0 ? box.min.z : box.max.z) + e[15]!), step = stepOf((dotAt * away) / scale), form = step < 0 ? whole : formOf(g, step, plain, by) ?? whole
      const had = those.get(form)
      if (had) had.push(form.fields![i]!); else those.set(form, [form.fields![i]!])
    })
    instead(o, g)
    for (const [form, fields] of those) drawn(o, form, stretches(fields, MOST, ALONG))
  }

  scene.onBeforeRender = (renderer: WebGLRenderer, _scene: Scene, camera: Camera) => {
    if (it.whole) return
    for (const a of answers.splice(0, TAKES)) takes(a)
    cuts = before = after = 0
    names = new Set()
    const p = camera.projectionMatrix.elements, high = renderer.getRenderTarget()?.height ?? renderer.domElement.height, flat = p[15] === 1, dotAt = (2 * it.per) / (p[5]! * high), to = camera.matrixWorldInverse.elements
    const look = (o: Object3D): void => {
      if (!o.visible) return
      if (o instanceof Mesh && o.layers.test(camera.layers)) {
        const g = o.geometry as BufferGeometry, plain = (o.material as Material).userData?.plain as ReadonlySet<number> | undefined, n = g.index ? 0 : drawnOf(g)[1] - drawnOf(g)[0]
        const now = o.userData.stretches as (() => readonly Stretch[]) | undefined
        if (now) { if (it.only === null || nameOf(o) === it.only) { names.add(nameOf(o)); drawStretches(o, g, now, renderer, camera) } }
        else if (plain && n >= FEWEST * 3 && !g.userData.bends && !Object.hasOwn(o, 'onBeforeRender') && (it.only === null || nameOf(o) === it.only)) {
          const by = (g.userData.fields as ByFields | undefined) ?? null
          if (by) { names.add(nameOf(o)); drawFields(o, g, by, plain, camera, dotAt, flat) }
          else {
            const scale = scaleOf(o), step = scale > 0 ? stepOf((flat ? dotAt : dotAt * Math.max(0, awayOf(o, to, scale))) / scale) : -1, form = step < 0 ? null : formOf(g, step, plain, null)
            if (form) { const many = o instanceof InstancedMesh ? o.count : 1; names.add(nameOf(o)); swapped.push([o, g]); o.geometry = form.geometry; cuts++; before += (n / 3) * many; after += (form.geometry.getAttribute('position').count / 3) * many }
          }
        }
      }
      for (const c of o.children) look(c)
    }
    look(scene)
    if (stands.children.length) { stands.parent = scene; scene.children.push(stands) }
  }
  scene.onAfterRender = () => {
    for (const [m, g] of swapped) m.geometry = g
    for (const m of hidden) m.layers.mask = 1
    swapped.length = hidden.length = 0
    if (scene.children.at(-1) === stands) { scene.children.pop(); stands.parent = null; stands.children.length = 0 }
  }
  return it
}
