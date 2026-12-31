/**
 * What a scene is drawn with, taken anew for each picture by the very camera it is drawn by (R464):
 *   every cut in the form its size on the screen asks for: the whole one near by, and from where a dot is some centimetres of it, one with no more corners than that shows (coarser.ts);
 *   of what stands, seen by an eye that never turns (the builder's), and of a shadow, only the faces that look that way (facing.ts);
 *   of what is joined into one list (`byStretches`) only what is there and can be seen;
 *   of a wide cut (`byFields`) only the fields of ground that can be seen, each in its own form, in a few stretches of one list (laid.ts).
 * It is there while the picture is made and gone after it: whoever else reads what stands there, a shadow being cut, a line of sight, a step on the ground, meets the cuts as they were made. Only what says
 * it may is drawn so (`drawnPlain`), in that very material: a copy of it, as for what is held in the hand, is drawn as it is. The forms are made off the page's thread; till one is there the thing is drawn as it is.
 * It is asked of every thing in every picture, so what is known of a thing is kept with it, and nothing is made anew here that was so in the last one.
 */
import { BufferAttribute, BufferGeometry, Frustum, Group, InstancedMesh, Matrix4, Mesh, Vector3, type Camera, type Material, type Object3D, type Scene, type WebGLRenderer } from 'three'
import { StandingGroup } from '../standing.ts'
import type { Eye } from './facing.ts'
import type { V } from './fewer.ts'
import { stretches, type Field, type Stretch } from './laid.ts'
import { make, type FormAnswer, type FormAsk } from './make.ts'

/** A dot as so many metres of the thing, step by step; a thing is drawn in the last form that is no coarser than its own dot. */
export const STEPS = [0.07, 0.12, 0.2, 0.3, 0.42, 0.6, 0.9, 1.4, 2.2] as const
/** How many dots count for one before anybody can tell: on foot two, where what is far off stands behind and beside other things (tools/look/even.ts --do=forms, 2026-12-29: no patch of 8 dots differed by
 * more than 10 of 255); from above one and a quarter, where all of it lies open (seven patches in ten thousand differed by more than 12). And of a shadow, which is one tone all over, twice as many. */
const ON_FOOT = 2, FROM_ABOVE = 1.25, OF_SHADE = 2
/** Of a cut with fewer triangles than this no form is made; and one that keeps more than this share of them is not worth its place on the card. */
const FEWEST = 24, WORTH = 0.92
/** Of one form of a wide cut no more stretches than this are drawn; and so many corners between two are drawn along rather than asked for apart, for a call takes the page as long as some hundred triangles the
 * card. And on foot, where its fields lie at every distance at once, only every so manieth step of it is used: each is calls of its own. */
const MOST = 3, ALONG = 1800, APART = 3
/** A cut whose corners were written again so often after a form was made of it is one that bends, and is drawn as it is. */
const BENDS = 3
/** A thing that is seen from more sides than so many is not made for each of them. */
const SIDES = 6
/** So many answers are taken a picture, for the card is handed what is in them. */
const TAKES = 8
/** Pictures for which forms are kept that are not wanted any more: given back on trial, they may be wanted again at once, and to make them anew takes seconds. */
const KEEPS = 1800
/** The share of all corners that may still wait for their form while it is said that they are there. */
const LACKS = 0.1
/** So many corners are copied for the helper in one picture at the most, or one cut however large; and no more than so many cuts are with it at once: when he comes nearer, or a step is given up, everything asks,
 * and what is made should be what is wanted by the time it is made. */
const ASKS = 60_000, UNDER_WAY = 16

/** What a wide cut says of itself: metres on a side of its fields, and metres its drawing reaches beyond its corners, as a shadow does. */
interface ByFields { readonly square: number; readonly over: number }
export const byFields = (mesh: Mesh, square: number, over = 0): void => { mesh.geometry.userData.fields = { square, over } satisfies ByFields }
/** This cut lies otherwise than it looks (what is deep in the ground is pressed flat along the line of sight): move a corner by a hand's breadth and it is behind what it stood before. It keeps all its corners. */
export const keepsItsCorners = (mesh: Mesh): Mesh => { mesh.geometry.userData.exact = true; return mesh }
/** What is said of a material. Kept here and not in its `userData`: that goes along into every copy, written out and read again, and a set or a function comes out of it as something else. */
interface Said { readonly plain: ReadonlySet<number>; readonly sun: (() => V) | null }
const SAID = new WeakMap<object, Said>()
/** What is drawn in this may be drawn in simpler forms. `plain`: its surfaces that are one ink all over. `sun`: it is a shadow, thrown by one side of a thing; the way from there to the sun, as its corners are laid
 * on the ground. */
export const drawnPlain = (material: Material, plain: Iterable<number>, sun: (() => V) | null = null): void => { SAID.set(material, { plain: new Set(plain), sun }) }
export const plainOf = (material: Material | Material[]): ReadonlySet<number> | null => SAID.get(material)?.plain ?? null
/** All copies of this stand upright, turned any way: from above none of them shows its under side. */
export const standsUpright = (mesh: InstancedMesh): void => { mesh.userData.upright = true }
/** What is joined of many things says which stretches of its list are there now and in the picture (`seen`, the scene's metres), asked after its own `onBeforeRender` has placed them. */
export const byStretches = (mesh: Mesh, now: (seen: Frustum) => readonly Stretch[]): void => { mesh.userData.stretches = now }

interface Form { readonly geometry: BufferGeometry; readonly fields: readonly Field[] | null; readonly drawn: Mesh[]; /** Of a wide cut: the boxes of its fields, of every eight of them that follow one another, and of all, six numbers each. */ readonly boxes?: Float32Array; readonly eights?: Float32Array; readonly all?: Float32Array }
/** The forms of a cut as seen from one side alone, or (`eye` null) from any: at 0 the whole one, at n that of STEPS[n - 1]. undefined: never asked for; null: asked for, or there is none worth having. */
interface Side { readonly eye: Eye | null; readonly forms: (Form | null | undefined)[]; /** How many of them are being made. */ making: number }
interface Known { readonly any: Side; readonly sides: Map<string, Side>; readonly plain: readonly number[]; /** How often its corners had been written when they were read. */ readonly version: number }
export interface BySize {
  /** Every form is made in the picture that asks for it: a tool's pictures are the same however busy its machine is. */
  atOnce: boolean
  /** How many of the picture's dots count for one: 1, and more where fewer corners are wanted than can be left out unseen. */
  per: number
  /** Off, and so from the start, everything is drawn as it was made: nothing is chosen, made or kept. The governor puts it on where the card is late and that helps (even/evenly.ts). */
  on: boolean
  /** Whether nearly all that was drawn last in another form than as it was made is there, and not still being made. */
  ready(): boolean
  /** Checks only: of what is called this alone, by its own name or that of whatever it hangs in; and what was drawn otherwise in the last picture, by name. */
  only: string | null
  names(): readonly string[]
  /** Checks only: how many forms are being made, and how many have been in all; what was drawn otherwise in the last picture: cuts, and triangles before and after; and the page's milliseconds for it. */
  told(): { readonly waits: number; readonly cuts: number; readonly before: number; readonly after: number; readonly ms: number; readonly made: number }
  /** Checks only: how many forms were made on the spot, how long that took, ms, and for whom how often. */
  makes(): { readonly times: number; readonly ms: number; readonly by: Readonly<Record<string, number>> }
}

const countOf = (g: BufferGeometry): number => { const a = g.attributes.position; return a ? Math.min(a.count, g.drawRange.start + g.drawRange.count) - Math.min(a.count, g.drawRange.start) : 0 }
const EMPTY = new Float32Array(0)
const listOf = (g: BufferGeometry, name: string): Float32Array => {
  const a = g.getAttribute(name), from = g.drawRange.start
  return a instanceof BufferAttribute && a.array instanceof Float32Array ? a.array.slice(from * a.itemSize, (from + countOf(g)) * a.itemSize) : EMPTY
}
const versionOf = (g: BufferGeometry): number => (g.attributes.position as BufferAttribute | undefined)?.version ?? 0
const nameOf = (o: Object3D): string => { for (let p: Object3D | null = o; p; p = p.parent) if (p.name) return p.name.replace(/@.*/, ''); return '' }

/** What is known of a thing from the last picture it was in. */
interface Thing { g: BufferGeometry; material: Material; plain: ReadonlySet<number> | null; own: boolean; exact: boolean; by: ByFields | null; now: ((seen: Frustum) => readonly Stretch[]) | null; many: InstancedMesh | null; corners: number; range: number; known: Known | null; side: Side | null; flat: boolean; turn0: number; turn2: number; turn5: number; /** Of what stands: how large it is laid; and, from above, the form it was drawn in, by the dot that was chosen for, and how many forms there had been made by then. */ scale: number; form: Form | null; dot: number; made: number; stood: boolean; from: number }
/** Kept on the thing itself, where to ask for it costs nothing. */
const KEPT = Symbol('drawn by size')
type Keeps = Mesh & { [KEPT]?: Thing }
/** Metres he goes before what stands is asked again how far off it is. */
const GOES = 2
/** The box of some fields. */
function boxOf(fields: readonly Field[], from: number, to: number, into: Float32Array, at: number): void {
  for (let k = 0; k < 3; k++) { into[at + k] = Infinity; into[at + 3 + k] = -Infinity }
  for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) { into[at + k] = Math.min(into[at + k]!, fields[i]!.box[k]!); into[at + 3 + k] = Math.max(into[at + 3 + k]!, fields[i]!.box[k + 3]!) }
}

export function drawsBySize(scene: Scene): BySize {
  const known = new Map<BufferGeometry, Known>(), asked = new Map<number, { readonly g: BufferGeometry; readonly of: Known; readonly side: Side; readonly at: number }>(), answers: FormAnswer[] = []
  const swapped: Mesh[] = [], theirs: BufferGeometry[] = [], hidden: Mesh[] = [], masks: number[] = []
  /** What is drawn instead: in the scene only while it is drawn. */
  const stands = new Group()
  stands.matrixWorldAutoUpdate = false
  /** Corners copied in this picture; and whether something would have been asked for and was not. */
  let copied = 0, later = false
  /** Corners of all that may be drawn otherwise in this picture, and of those that have nothing yet but are to; and whether it has failed once. */
  let asks = 0, lacks = 0, broken = false, off = 0
  let made = 0, got = 0, ids = 0, cuts = 0, before = 0, after = 0, ms = 0, worker: Worker | null | undefined
  const names = new Set<string>(), making = { times: 0, ms: 0, by: new Map<string, number>() }
  /** For whom a form is asked for just now. */
  let whose: Mesh | null = null
  const it: BySize = { atOnce: false, per: 1, on: false, ready: () => broken || lacks <= asks * LACKS, only: null, names: () => [...names], told: () => ({ waits: asked.size, cuts, before, after, ms, made: got }), makes: () => ({ times: making.times, ms: making.ms, by: Object.fromEntries(making.by) }) }

  const drops = (g: BufferGeometry): void => {
    g.removeEventListener('dispose', forget)
    const k = known.get(g)
    made++
    if (k) for (const side of [k.any, ...k.sides.values()]) for (const f of side.forms) if (f) { for (const m of f.drawn) m.geometry.dispose(); if (f.geometry !== g) f.geometry.dispose() }
    known.delete(g)
  }
  /** Nothing of it is wanted now: the card has its room back. What stands is asked anew when it is. */
  function letsGo(): void { for (const g of [...known.keys()]) drops(g); cuts = before = after = asks = lacks = 0 }
  const forget = (e: { target: BufferGeometry }): void => drops(e.target)
  const knows = (g: BufferGeometry, k: Known): Known => { known.set(g, k); g.addEventListener('dispose', forget); return k }
  /** What is known of a cut; null for one that is written again and again. */
  function knownOf(g: BufferGeometry, plain: ReadonlySet<number>): Known | null {
    const k = known.get(g), version = versionOf(g)
    if (k?.version === version) return k
    if (k) { drops(g); if ((g.userData.written = ((g.userData.written as number | undefined) ?? 0) + 1) >= BENDS) g.userData.bends = true }
    return g.userData.bends ? null : knows(g, { any: { eye: null, forms: [], making: 0 }, sides: new Map(), plain: [...plain], version })
  }
  /** The last form there is up to that step: of that side, or else the whole one of a wide cut. */
  function finest(k: Known, side: Side, at: number): Form | null {
    for (let s = at; s >= 0; s--) { const f = side.forms[s]; if (f) return f }
    return side === k.any ? null : k.any.forms[0] ?? null
  }
  const takes = ({ id, lists, fields }: FormAnswer): void => {
    const for_ = asked.get(id)
    // From a helper that has failed since.
    if (!for_) return
    const { g, of: k, side, at } = for_
    asked.delete(id)
    side.making--
    // Done with, or written again meanwhile.
    if (known.get(g) !== k) return
    // Against what would be drawn without it.
    const finer = finest(k, side, at - 1), corners = finer ? finer.geometry.attributes.position!.count : countOf(g)
    if (!(fields && side === k.any && at === 0) && lists.position.length / 3 > corners * WORTH) return
    const out = new BufferGeometry()
    for (const [name, list, wide] of [['position', lists.position, 3], ['normal', lists.normal, 3], ['paint', lists.paint, 4], ['uv', lists.uv, 2]] as const) if (g.getAttribute(name)) out.setAttribute(name, new BufferAttribute(list, wide))
    if (g.boundingSphere) out.boundingSphere = g.boundingSphere
    if (g.boundingBox) out.boundingBox = g.boundingBox
    const boxes = new Float32Array((fields?.length ?? 0) * 6), eights = new Float32Array(Math.ceil((fields?.length ?? 0) / 8) * 6), all = new Float32Array(6)
    if (fields) {
      for (let i = 0; i < fields.length; i++) boxOf(fields, i, i + 1, boxes, i * 6)
      for (let i = 0; i < fields.length; i += 8) boxOf(fields, i, Math.min(i + 8, fields.length), eights, (i / 8) * 6)
      boxOf(fields, 0, fields.length, all, 0)
    }
    side.forms[at] = { geometry: out, fields, drawn: [], ...(fields ? { boxes, eights, all } : {}) }
    made++
    got++
  }
  const newWorker = (): Worker | null => {
    try {
      const w = new Worker(new URL('./forms.worker.ts', import.meta.url), { type: 'module' })
      w.onmessage = ({ data }: MessageEvent<FormAnswer>) => { answers.push(data) }
      // Without it everything is drawn as it was made; and nothing is being made any more, so that it can be told that this is no help.
      w.onerror = () => { w.terminate(); worker = null; for (const { side } of asked.values()) side.making--; asked.clear() }
      return w
    } catch { return null }
  }
  function ask(g: BufferGeometry, k: Known, side: Side, at: number, by: ByFields | null): void {
    // A wide one is laid by its fields first, and its other forms are made from that.
    const first = side === k.any && at === 0, laid = by && !first ? k.any.forms[0] : null
    if (by && !first && !laid) return
    const source = laid?.geometry ?? g, corners = countOf(source)
    if (!it.atOnce) {
      if (asked.size >= UNDER_WAY || (copied > 0 && copied + corners > ASKS)) { later = true; return }
      copied += corners
    }
    side.forms[at] = null
    const id = ids++, lists = { position: listOf(source, 'position'), normal: listOf(source, 'normal'), paint: listOf(source, 'paint'), uv: listOf(source, 'uv') }
    const to: FormAsk = { id, lists, square: by && !laid ? by.square : null, fields: laid?.fields ?? null, dot: at ? STEPS[at - 1]! : 0, eye: side.eye, plain: k.plain }
    if (it.atOnce) {
      asked.set(id, { g, of: k, side, at })
      side.making++
      const from = performance.now(), name = whose ? nameOf(whose) : ''
      takes(make(to))
      making.times++; making.ms += performance.now() - from; making.by.set(name, (making.by.get(name) ?? 0) + 1)
      return
    }
    worker = worker === undefined ? newWorker() : worker
    if (!worker) return
    asked.set(id, { g, of: k, side, at })
    side.making++
    worker.postMessage(to, Object.values(lists).filter((l) => l.length).map((l) => l.buffer as ArrayBuffer))
  }
  /** The last form there is that is no coarser than that step, seen from there; and that one asked for, if it never was. */
  function formOf(g: BufferGeometry, k: Known, side: Side, at: number, by: ByFields | null): Form | null {
    if (side.forms[at] === undefined && (by || at || side !== k.any)) { if (by && k.any.forms[0] === undefined) ask(g, k, k.any, 0, by); if (side.forms[at] === undefined) ask(g, k, side, at, by) }
    return finest(k, side, at)
  }

  const turned = new Matrix4(), way = new Vector3()
  /** From where a thing is seen, if from one side alone: by the sun, or by an eye that looks straight down one way at what never turns. */
  function sideOf(o: Mesh, k: Known, stood: boolean, camera: Camera, flat: boolean, many: InstancedMesh | null, by: ByFields | null): Side {
    const sun = SAID.get(o.material)?.sun
    if ((!sun && (!flat || !(stood || by))) || (many && !many.userData.upright)) return k.any
    if (sun) way.set(...sun()); else way.setFromMatrixColumn(camera.matrixWorld, 2)
    // In its own metres: its turn taken back.
    way.applyMatrix4(turned.extractRotation(o.matrixWorld).invert()).normalize()
    const to: V = [way.x, way.y, way.z], key = many ? `any ${to[1].toFixed(2)}` : to.map((v) => v.toFixed(2)).join()
    let side = k.sides.get(key)
    if (!side) { if (k.sides.size >= SIDES) return k.any; k.sides.set(key, (side = { eye: { to, turns: many !== null }, forms: [], making: 0 })) }
    return side
  }

  /** How large a cut is laid, by its first copy. */
  function scaleOf(m: Mesh, many: InstancedMesh | null): number {
    const e = m.matrixWorld.elements, own = Math.sqrt(e[0]! * e[0]! + e[1]! * e[1]! + e[2]! * e[2]!)
    if (!many) return own
    const a = many.instanceMatrix.array
    return many.count ? own * Math.sqrt(a[0]! * a[0]! + a[1]! * a[1]! + a[2]! * a[2]!) : 0
  }
  /** The eye: the way into the picture as three numbers and how far, so that depth is x * eye0 + y * eye1 + z * eye2 + eye3. */
  let eye0 = 0, eye1 = 0, eye2 = 0, eye3 = 0
  /** Metres to the nearest of it, into the picture. */
  function awayOf(m: Mesh, g: BufferGeometry, scale: number, many: InstancedMesh | null): number {
    const e = m.matrixWorld.elements
    // The depth of a place of its own metres.
    const x = eye0 * e[0]! + eye1 * e[1]! + eye2 * e[2]!, y = eye0 * e[4]! + eye1 * e[5]! + eye2 * e[6]!, z = eye0 * e[8]! + eye1 * e[9]! + eye2 * e[10]!, w = eye0 * e[12]! + eye1 * e[13]! + eye2 * e[14]! + eye3
    if (many?.userData.upright && many.boundingSphere) { const { center: c, radius } = many.boundingSphere; return x * c.x + y * c.y + z * c.z + w - radius * Math.hypot(e[0]!, e[1]!, e[2]!) }
    if (!g.boundingSphere) g.computeBoundingSphere()
    const { center: c, radius } = g.boundingSphere!, r = radius * scale
    if (!many) return x * c.x + y * c.y + z * c.z + w - r
    // A crowd says nothing of where it is; each of its copies stands about its own foot.
    const a = many.instanceMatrix.array
    let near = Infinity
    for (let k = 0, n = many.count * 16; k < n; k += 16) { const d = x * a[k + 12]! + y * a[k + 13]! + z * a[k + 14]!; if (d < near) near = d }
    return near + w - r - c.length() * scale
  }
  const atOf = (dot: number): number => { let s = 0; while (s < STEPS.length && STEPS[s]! <= dot) s++; return s }

  /** These stretches of a form are drawn, for `o`, which is not. */
  function drawn(o: Mesh, form: Form, these: readonly Stretch[]): void {
    for (let k = 0; k < these.length; k++) {
      const { from, count } = these[k]!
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
      m.layers.mask = layers
      m.matrixWorld.copy(o.matrixWorld)
      m.geometry.drawRange.start = from
      m.geometry.drawRange.count = count
      stands.children.push(m)
      m.parent = stands
      after += count / 3
    }
  }
  /** On whichever layers it is itself: signs are drawn a second time by one of their own (below.ts). */
  let layers = 1
  const instead = (o: Mesh, corners: number): void => { layers = o.layers.mask; masks.push(layers); o.layers.mask = 0; hidden.push(o); cuts++; before += corners / 3 }

  const OUT = 0, PARTLY = 1, IN = 2, six = new Float64Array(24)
  /** Whether a box, `over` metres wider than it says and down to the ground, is in the picture whose six planes these are. */
  function lies(b: Float32Array, i: number, over: number): number {
    const x0 = b[i]! - over, y0 = Math.min(b[i + 1]!, 0), z0 = b[i + 2]! - over, x1 = b[i + 3]! + over, y1 = b[i + 4]!, z1 = b[i + 5]! + over
    let is = IN
    for (let j = 0; j < 24; j += 4) {
      const x = six[j]!, y = six[j + 1]!, z = six[j + 2]!, w = six[j + 3]!
      if (x * (x > 0 ? x1 : x0) + y * (y > 0 ? y1 : y0) + z * (z > 0 ? z1 : z0) + w < 0) return OUT
      if (x * (x > 0 ? x0 : x1) + y * (y > 0 ? y0 : y1) + z * (z > 0 ? z0 : z1) + w < 0) is = PARTLY
    }
    return is
  }
  const lens = new Matrix4(), seen = new Frustum(), picture = new Frustum(), forms: (Form | null | undefined)[] = [], those: Field[][] = Array.from({ length: STEPS.length + 1 }, () => [])
  /** A wide cut: which of its fields can be seen, each in which form, and the stretches that draw them. */
  function drawFields(o: Mesh, t: Thing, by: ByFields, side: Side, camera: Camera, each: number, flat: boolean): void {
    const dotAt = SAID.get(t.material)?.sun ? each * OF_SHADE : each
    const k = t.known!, whole = formOf(t.g, k, side, 0, by)
    if (!whole) { if (k.any.making || later) lacks += t.corners; return }
    // In its own metres: a wide cut stands somewhere and is as good as never turned.
    const m = o.matrixWorld.elements, tx = m[12]!, ty = m[13]!, tz = m[14]!, straight = m[0] === 1 && m[5] === 1 && m[10] === 1
    if (!straight) seen.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(o.matrixWorld))
    for (let j = 0; j < 6; j++) { const { normal: n, constant } = (straight ? picture : seen).planes[j]!; six[j * 4] = n.x; six[j * 4 + 1] = n.y; six[j * 4 + 2] = n.z; six[j * 4 + 3] = straight ? constant + n.x * tx + n.y * ty + n.z * tz : constant }
    instead(o, t.corners)
    // All of it first, then eight fields at once, and only where the picture's edge goes through those, one by one.
    const over = by.over, boxes = whole.boxes!, n = whole.fields!.length, whether = lies(whole.all!, 0, over)
    if (whether === OUT) return
    // How deep a place of its lies in the picture.
    const e3 = eye0 * m[0]! + eye1 * m[1]! + eye2 * m[2]!, e7 = eye0 * m[4]! + eye1 * m[5]! + eye2 * m[6]!, e11 = eye0 * m[8]! + eye1 * m[9]! + eye2 * m[10]!, e15 = eye0 * tx + eye1 * ty + eye2 * tz + eye3, scale = straight ? 1 : scaleOf(o, null), one = atOf(dotAt / scale)
    forms.length = 0
    for (let from = 0, q = 0; from < n; from += 8, q += 6) {
      const those8 = whether === IN ? IN : lies(whole.eights!, q, over)
      if (those8 === OUT) continue
      for (let i = from, end = Math.min(n, from + 8), b = from * 6; i < end; i++, b += 6) {
        if (those8 === PARTLY && lies(boxes, b, over) === OUT) continue
        // The nearest of its corners, into the picture.
        const step = flat ? one : atOf((dotAt * Math.max(0, e3 * (e3 > 0 ? boxes[b]! - over : boxes[b + 3]! + over) + e7 * (e7 > 0 ? Math.min(boxes[b + 1]!, 0) : boxes[b + 4]!) + e11 * (e11 > 0 ? boxes[b + 2]! - over : boxes[b + 5]! + over) + e15)) / scale), at = flat ? step : step - (step % APART)
        const form = (forms[at] ??= formOf(t.g, k, side, at, by) ?? whole)
        those[at]!.push(form.fields![i]!)
      }
    }
    // Steps that have to do with the same form are drawn with it once.
    for (let at = 0; at <= STEPS.length; at++) {
      const list = those[at]!
      if (!list.length) continue
      const form = forms[at]!
      let mixed = false
      for (let up = at + 1; up <= STEPS.length; up++) if (forms[up] === form && those[up]!.length) { list.push(...those[up]!); those[up]!.length = 0; mixed = true }
      if (mixed) list.sort((a, b) => a.from - b.from)
      drawn(o, form, stretches(list, MOST, ALONG))
      list.length = 0
    }
  }

  /** What there is to know of a thing, as it was in the last picture or, where it is another now, anew. */
  function thingOf(o: Mesh, g: BufferGeometry): Thing {
    const was = (o as Keeps)[KEPT]
    if (was && was.g === g && was.material === o.material && was.range === g.drawRange.count) return was
    const plain = plainOf(o.material)
    const t: Thing = { g, material: o.material as Material, plain, own: Object.hasOwn(o, 'onBeforeRender'), exact: g.userData.exact === true, by: (g.userData.fields as ByFields | undefined) ?? null, now: (o.userData.stretches as Thing['now'] | undefined) ?? null, many: o instanceof InstancedMesh ? o : null, corners: g.index ? 0 : countOf(g), range: g.drawRange.count, known: null, side: null, flat: false, turn0: NaN, turn2: NaN, turn5: NaN, scale: 0, form: null, dot: NaN, made: -1, stood: false, from: -1 }
    ;(o as Keeps)[KEPT] = t
    return t
  }
  let renderer_: WebGLRenderer, camera_: Camera, dotAt = 0, flat = false, goes = 0, wentX = NaN, wentY = NaN, wentZ = NaN
  /** This form instead of its own, for this picture. */
  function swaps(o: Mesh, g: BufferGeometry, t: Thing, form: Form): void {
    const copies = t.many?.count ?? 1
    swapped.push(o)
    theirs.push(g)
    o.geometry = form.geometry
    cuts++
    before += (t.corners / 3) * copies
    after += (form.geometry.attributes.position!.count / 3) * copies
  }
  function thing(o: Mesh, stood: boolean): void {
    const g = o.geometry as BufferGeometry, t = thingOf(o, g)
    whose = o
    if (it.only !== null && nameOf(o) !== it.only) return
    if (t.now) {
      const k = known.get(g) ?? knows(g, { any: { eye: null, forms: [{ geometry: g, fields: null, drawn: [] }], making: 0 }, sides: new Map(), plain: [], version: 0 })
      o.onBeforeRender(renderer_, scene, camera_, g, t.material, null as never)
      instead(o, t.corners)
      return drawn(o, k.any.forms[0]!, stretches(t.now(picture), MOST, ALONG))
    }
    if (!t.plain || t.own || t.corners < FEWEST * 3) return
    // What stands is as it was in the last picture, till he has gone some way or a form was made.
    if (t.stood && t.from === goes && t.made === made && t.dot === dotAt && t.flat === flat && t.known!.version === versionOf(g)) { const all = t.corners * (t.many?.count ?? 1); asks += all; if (t.form) swaps(o, g, t, t.form); else if (t.side!.making) lacks += all; return }
    const k = knownOf(g, t.plain), e = o.matrixWorld.elements
    if (!k) return
    if (t.known !== k || t.flat !== flat || t.turn0 !== e[0] || t.turn2 !== e[2] || t.turn5 !== e[5]) { t.known = k; t.flat = flat; t.turn0 = e[0]!; t.turn2 = e[2]!; t.turn5 = e[5]!; t.side = sideOf(o, k, stood, camera_, flat, t.many, t.by); t.scale = scaleOf(o, t.many) }
    later = false
    const all = t.corners * (t.many?.count ?? 1)
    asks += all
    if (t.by) return drawFields(o, t, t.by, t.side!, camera_, dotAt, flat)
    const scale = stood || !t.many ? t.scale : scaleOf(o, t.many)
    if (!(scale > 0)) return
    const form = formOf(g, k, t.side!, t.exact ? 0 : atOf((flat ? dotAt : dotAt * Math.max(0, awayOf(o, g, scale, t.many) - (stood ? GOES : 0))) / scale), null)
    t.stood = stood; t.from = goes; t.form = form; t.dot = dotAt; t.made = later ? -1 : made
    if (form) swaps(o, g, t, form); else if (t.side!.making || later) lacks += all
  }
  /** Of what stands together, the cuts there is anything to choose for: kept till something in it is another, for most of a scene's nodes are among them and most of those are none of these. */
  const lists = new WeakMap<StandingGroup, { readonly times: number; readonly many: number; readonly cuts: readonly Mesh[] }>()
  function listOfCuts(group: StandingGroup): readonly Mesh[] {
    const had = lists.get(group)
    if (had && had.times === group.times && had.many === group.children.length) return had.cuts
    const all: Mesh[] = []
    group.traverse((o) => { if (o instanceof Mesh && (plainOf(o.material) || o.userData.stretches)) all.push(o) })
    lists.set(group, { times: group.times, many: group.children.length, cuts: all })
    return all
  }
  function look(o: Object3D, stood: boolean): void {
    if (!o.visible || o.userData.drawnElsewhere === true) return
    if (o instanceof StandingGroup) {
      const all = listOfCuts(o)
      for (let i = 0; i < all.length; i++) {
        const m = all[i]!
        if (!m.layers.test(camera_.layers)) continue
        let p: Object3D | null = m
        while (p && p !== o && p.visible) p = p.parent
        if (p === o) thing(m, true)
      }
      return
    }
    if ((o as Mesh).isMesh && o.layers.test(camera_.layers)) thing(o as Mesh, stood)
    const all = o.children, n = all.length
    if (!n) return
    for (let i = 0; i < n; i++) look(all[i]!, stood)
  }

  scene.onBeforeRender = (renderer: WebGLRenderer, _scene: Scene, camera: Camera) => {
    if (!it.on || broken) { if (known.size && ++off > KEEPS) letsGo(); return }
    off = 0
    const from = performance.now(), p = camera.projectionMatrix.elements, to = camera.matrixWorldInverse.elements
    for (const a of answers.splice(0, TAKES)) takes(a)
    cuts = before = after = copied = asks = lacks = 0
    renderer_ = renderer
    camera_ = camera
    flat = p[15] === 1
    dotAt = (2 * it.per * (flat ? FROM_ABOVE : ON_FOOT)) / (p[5]! * (renderer.getRenderTarget()?.height ?? renderer.domElement.height))
    // From above how far off a thing is changes nothing, however he goes.
    const at = camera.matrixWorld.elements
    if (!(flat || Math.abs(at[12]! - wentX) + Math.abs(at[13]! - wentY) + Math.abs(at[14]! - wentZ) < GOES)) { goes++; wentX = at[12]!; wentY = at[13]!; wentZ = at[14]! }
    eye0 = -to[2]!; eye1 = -to[6]!; eye2 = -to[10]!; eye3 = -to[14]!
    picture.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    try { look(scene, false) } catch (error) {
      // Whatever is wrong here, the picture goes on: all of it as it was made, from now on. A tool is to hear of it.
      gives()
      broken = true
      letsGo()
      if (it.atOnce) throw error
      console.error('Drawn as it was made from now on:', error)
      return
    }
    if (stands.children.length) { stands.parent = scene; scene.children.push(stands) }
    ms = performance.now() - from
  }
  /** Everything stands there again as it did. */
  function gives(): void {
    for (let i = 0; i < swapped.length; i++) swapped[i]!.geometry = theirs[i]!
    for (let i = 0; i < hidden.length; i++) hidden[i]!.layers.mask = masks[i]!
    swapped.length = theirs.length = hidden.length = masks.length = 0
    if (scene.children.at(-1) === stands) scene.children.pop()
    stands.parent = null
    stands.children.length = 0
  }
  scene.onAfterRender = () => {
    if (it.only === null && it.atOnce && swapped.length + hidden.length) { names.clear(); for (const o of swapped) names.add(nameOf(o)); for (const o of hidden) names.add(nameOf(o)) }
    gives()
  }
  return it
}
