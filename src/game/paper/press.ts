/**
 * What the sheets are printed with (print.ts), wherever that is done: in its own worker (print.worker.ts), or on the page where a browser gives a worker no card. While he plays no bit of the work may
 * hold the card for longer than a part of a frame, for the night draws with the same card: the printing goes on in steps, each waited for to its end, and rests between them. The coordinating session,
 * 2026-12-27: on a loaded Mac the first ten seconds of a night had frames of 250 and 650 ms.
 */
import { Color, Frustum, InstancedMesh, Matrix4, Mesh, type BufferAttribute, type Material, type Object3D, type OrthographicCamera, type Scene, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import type { GroundOf } from '../../core/areas/relief.ts'
import type { DayGround } from '../builder/dayGround.ts'

export interface Press {
  readonly renderer: WebGLRenderer
  /** The ground with height of an area, once (builder/dayGround.ts). */
  ground(of: GroundOf): Promise<(DayGround & { dispose(): void }) | null>
  /** Nobody plays yet: it may take the card whole. */
  alone(): boolean
  /** What each step took, milliseconds, and what it was, for the tools. */
  told?(ms: number, what: string): void
}

const STEP = {
  /** What a step is to take of the card, milliseconds, and the least it rests after one. */
  ms: 3, rest: 8,
  /** What the first is let do: triangles, and bytes the card has not had yet; and the least and the most any is. */
  first: 60_000, least: 8_000, most: 400_000,
  /** So many bytes new to the card cost what one triangle does. */
  bytes: 24,
} as const

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))

/** Waits until the card has done all it was given; how long that was. */
async function landed(renderer: WebGLRenderer): Promise<number> {
  const gl = renderer.getContext() as WebGL2RenderingContext, from = performance.now(), sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
  if (sync === null) return 0
  for (;;) {
    const now = gl.clientWaitSync(sync, 0, 0)
    if (now !== gl.TIMEOUT_EXPIRED) break
    await sleep(1)
  }
  gl.deleteSync(sync)
  return performance.now() - from
}

/** The things of a scene that are drawn one by one, in the order they have to be: what is solid, then what lies over it. */
export interface Pile { readonly solid: readonly Mesh[]; readonly over: readonly Mesh[] }
export function pileOf(root: Object3D): Pile {
  const solid: Mesh[] = [], over: Mesh[] = []
  root.updateMatrixWorld(true)
  const visit = (o: Object3D): void => {
    if (!o.visible) return
    if (o instanceof Mesh) ([o.material].flat() as Material[]).some((m) => m.transparent) || o.renderOrder > 0 ? over.push(o) : solid.push(o)
    o.children.forEach(visit)
  }
  visit(root)
  return { solid, over }
}

const sent = new WeakSet<object>()
/** What it is to draw one: its triangles, and what of it the card has yet to be given. */
function costOf(mesh: Mesh): number {
  const { index, attributes, drawRange } = mesh.geometry, count = Math.min(drawRange.count, index?.count ?? attributes.position?.count ?? 0), copies = mesh instanceof InstancedMesh ? mesh.count : 1
  let bytes = 0
  for (const a of [index, ...Object.values(attributes), ...(mesh instanceof InstancedMesh ? [mesh.instanceMatrix] : [])] as (BufferAttribute | null)[]) if (a?.array !== undefined && !sent.has(a.array)) bytes += a.array.byteLength
  return (count / 3) * copies + bytes / STEP.bytes
}
const give = (mesh: Mesh): void => { for (const a of [mesh.geometry.index, ...Object.values(mesh.geometry.attributes), ...(mesh instanceof InstancedMesh ? [mesh.instanceMatrix] : [])] as (BufferAttribute | null)[]) if (a?.array !== undefined) sent.add(a.array) }

/** How much a step is let do: found out by what the last ones took. */
let let_: number = STEP.first
/** Of a scene only what is on this layer is drawn; a step puts its own there. */
const HIDDEN = 30

/** One step of the card's work: done whole while nobody plays, else waited for and rested after. */
export async function step(press: Press, what: string, work: () => void): Promise<number> {
  const programs = press.renderer.info.programs?.length ?? 0
  work()
  const made = (press.renderer.info.programs?.length ?? 0) - programs
  if (press.alone()) return 0
  const ms = await landed(press.renderer)
  press.told?.(ms, made > 0 ? `${what}, ${made} programs new to it: ${press.renderer.info.programs!.slice(-made).map((p) => (p as unknown as { name: string; cacheKey: string }).name).join(', ')}` : what)
  await sleep(Math.max(STEP.rest, ms))
  return ms
}

/** What is drawn goes into `target`, over what is there; the night, which may draw with the same renderer, finds it as it left it. */
export function into(renderer: WebGLRenderer, target: WebGLRenderTarget, draw: () => void): void {
  const was = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), colour: renderer.getClearColor(new Color()), clears: renderer.autoClear }
  renderer.autoClear = false
  renderer.setClearColor(0x000000, 0)
  renderer.setRenderTarget(target)
  draw()
  renderer.setRenderTarget(was.target)
  renderer.setClearColor(was.colour, was.alpha)
  renderer.autoClear = was.clears
}

/** The scene drawn into `target`, over what is there already, a few things at a time. */
export async function drawnIn(press: Press, target: WebGLRenderTarget, studio: Scene, lens: OrthographicCamera, pile: Pile): Promise<void> {
  const { renderer } = press
  if (press.alone()) return into(renderer, target, () => renderer.render(studio, lens))
  const seen = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)), here = (o: Mesh): boolean => o.visible && (!o.frustumCulled || seen.intersectsObject(o))
  const all = [...pile.solid, ...pile.over], solid = pile.solid.filter(here), over = pile.over.filter(here)
  const layers = all.map((o) => o.layers.mask)
  for (const o of all) o.layers.set(HIDDEN)
  const draw = async (few: readonly Mesh[]): Promise<void> => {
    for (const o of few) o.layers.set(0)
    const cost = few.reduce((s, o) => s + costOf(o), 0)
    const ms = await step(press, `${few.length} things of ${Math.round(cost)}${few.length === 1 ? ` ${few[0]!.name || few[0]!.parent?.name}` : ''}`, () => { into(renderer, target, () => renderer.render(studio, lens)); few.forEach(give) })
    for (const o of few) o.layers.set(HIDDEN)
    if (ms > 0 && cost > STEP.least) let_ = Math.max(STEP.least, Math.min(STEP.most, let_ * Math.max(0.4, Math.min(1.6, STEP.ms / ms))))
  }
  for (let i = 0; i < solid.length;) {
    let sum = 0, j = i
    while (j < solid.length && (j === i || sum + costOf(solid[j]!) <= let_)) sum += costOf(solid[j++]!)
    await draw(solid.slice(i, j))
    i = j
  }
  // What is seen through is laid over all the rest together, as its order is.
  if (over.length > 0) await draw(over)
  all.forEach((o, i) => { o.layers.mask = layers[i]! })
}
