/**
 * The figures on the control screen: the game's own animals, crews and guests, seen from the builder's angle, taken off
 * the graphics card once into small still pictures and coloured by what they are on this screen (RAMP). Sixteen ways to
 * face; a handful of frames a clip. Kept for the page's life, so the second escape opens at once. The first needs some hundreds of them: they are taken a
 * strip at a time in what the frames before it leave over (`Figures.more`), and one that is wanted sooner at once.
 */
import { Box3, Color, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { getAsset } from '../../assets/registry.ts'
import { drawnWhole } from '../tech/drawnWhole.ts'
import { responsePiece } from '../../assets/looks/brochure/response/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { cutKey, lookOf, type Genes, type Look } from '../../core/data/genes.ts'
import { SPECIES } from '../../core/data/species.ts'
import type { FbPen } from '../../core/frontback/park.ts'
import { RAMP, SIZE, type Tint } from './look.ts'
import { compiled } from '../../gfx/compiled.ts'

export type FigureName = SpeciesId | 'guest' | 'team' | 'keepers' | 'truck' | 'helicopter'
const WAYS = 16
/** Pixels of what is taken off the card at a time, a strip of pictures, and of one picture's side: the people and their trucks are small on the screen, the animals large, and a fine screen wants more of both. */
const STRIP = { w: 1024, h: 256 } as const
const cellOf = (name: FigureName): number => {
  const fine = typeof window !== 'undefined' && window.devicePixelRatio > 1.25
  return name in SPECIES ? (fine ? 256 : 204) : 128
}

export interface Figure {
  /** The sheet it is on and where; `foot`: how far down the picture its ground point is, as a share. */
  readonly sheet: HTMLCanvasElement
  readonly x: number
  readonly y: number
  /** Its side in pixels of the sheet. */
  readonly side: number
  readonly foot: number
  /** Metres the picture's side covers. */
  readonly metres: number
}

interface Want {
  readonly key: string
  readonly name: FigureName
  readonly clip: string
  readonly t: number
  readonly way: number
  readonly tint: Tint
  readonly variant: number
}

/** The clips a figure has here: the asset's clip and how many frames of it. */
const CLIPS: Readonly<Record<string, readonly [clip: string, frames: number]>> = {
  walk: ['walk', 8], run: ['run', 8], stand: ['idle', 1], sleep: ['sleep', 1], down: ['stunned', 1], eat: ['eat', 4], dead: ['death', 1],
}
const SMALL_HUNTERS: readonly FigureName[] = ['velociraptor', 'dilophosaurus']

function clipOf(name: FigureName, pose: string): { clip: string; frames: number; at: number } {
  if (name === 'team' || name === 'keepers') return pose === 'walk' || pose === 'run' ? { clip: 'walk', frames: 6, at: 0 } : pose === 'shoot' ? { clip: name === 'keepers' ? 'dart' : 'shoot', frames: 1, at: 0.05 } : { clip: 'idle', frames: 1, at: 0 }
  if (name === 'truck') return pose === 'ride' ? { clip: 'ride', frames: 1, at: 0 } : { clip: 'parked', frames: 1, at: 0 }
  if (name === 'helicopter') return pose === 'post' ? { clip: 'parked', frames: 1, at: 0 } : { clip: 'hover', frames: 6, at: 0 }
  if (name === 'guest') return pose === 'down' ? { clip: 'death', frames: 1, at: 99 } : pose === 'run' ? { clip: 'run', frames: 6, at: 0 } : pose === 'walk' ? { clip: 'walk', frames: 6, at: 0 } : { clip: 'idle', frames: 1, at: 0 }
  if (pose === 'sleep') return SMALL_HUNTERS.includes(name) ? { clip: 'sleep', frames: 1, at: 0 } : { clip: name === 'gallimimus' ? 'stunned' : 'stunHold', frames: 1, at: 0 }
  if (pose === 'dead') return { clip: 'death', frames: 1, at: 99 }
  const [clip, frames] = CLIPS[pose] ?? CLIPS.stand!
  return { clip, frames, at: 0 }
}

/** Every body an animal has been given here, by its number: 0 its kind's own, the rest somebody's of its own (genes.ts `lookOf`). */
const bodies: (Look | undefined)[] = [undefined]
const numbers = new Map<string, number>()
function bodyOf(species: SpeciesId, genes: Genes | undefined): number {
  if (!genes) return 0
  const look = lookOf(species, genes), key = species + cutKey(look)
  let n = numbers.get(key)
  if (n === undefined) { n = bodies.push(look) - 1; numbers.set(key, n) }
  return n
}

const made = new Map<string, Figure>()
const instances = new Map<string, { readonly root: AssetInstance; readonly half: number; readonly lift: number }>()
let stage: { readonly scene: Scene; readonly camera: OrthographicCamera; readonly target: WebGLRenderTarget } | null = null
const stageOf = (): NonNullable<typeof stage> => {
  if (stage) return stage
  const scene = new Scene()
  scene.add(new HemisphereLight(0xffffff, 0x555555, 2.5))
  return (stage = { scene, camera: new OrthographicCamera(-1, 1, 1, -1, 1, 400), target: new WebGLRenderTarget(STRIP.w, STRIP.h, { samples: 4 }) })
}

function instanceOf(name: FigureName, variant: number): { readonly root: AssetInstance; readonly half: number; readonly lift: number } {
  const key = `${name}#${variant}`
  const known = instances.get(key)
  if (known) return known
  const root = name === 'team' ? responsePiece('team', { count: 4 })
    : name === 'keepers' || name === 'truck' || name === 'helicopter' ? responsePiece(name)
      : name === 'guest' ? getAsset('person.guest', assetSpec('person.guest').size, variant)
        : getAsset(SPECIES[name].asset, assetSpec(SPECIES[name].asset).size, 0, 'builder', bodies[variant])
  root.setPose(clipOf(name, name === 'helicopter' ? 'post' : 'stand').clip, 0)
  root.root.updateMatrixWorld(true)
  const box = new Box3().setFromObject(root.root)
  const size = box.getSize(new Vector3())
  const long = Math.max(size.x, size.z, name === 'guest' ? 1.7 : 0)
  const out = { root, half: Math.max(long * 0.62, size.y * 0.78), lift: Math.min(size.y * 0.5, long * 0.6) }
  instances.set(key, out)
  return out
}

const across = (cell: number): number => Math.floor(STRIP.w / cell)
/** How many pictures of a size a strip holds. */
const inStrip = (cell: number): number => across(cell) * Math.floor(STRIP.h / cell)

/** Does something with the strip's own target set, and leaves the renderer as it was. */
function onStrip(renderer: WebGLRenderer, does: (at: NonNullable<typeof stage>) => void): void {
  const at = stageOf()
  const was = { target: renderer.getRenderTarget(), auto: renderer.autoClear, colour: renderer.getClearColor(new Color()), alpha: renderer.getClearAlpha(), shadows: renderer.shadowMap.enabled }
  renderer.shadowMap.enabled = false
  // The target's own scissor is read as it is set: all of it cleared, or a strip keeps the one before.
  at.target.scissorTest = false
  at.target.viewport.set(0, 0, STRIP.w, STRIP.h)
  renderer.setRenderTarget(at.target)
  renderer.setClearColor(0x000000, 0)
  renderer.autoClear = false
  does(at)
  at.target.scissorTest = false
  renderer.setRenderTarget(was.target)
  renderer.setClearColor(was.colour, was.alpha)
  renderer.autoClear = was.auto
  renderer.shadowMap.enabled = was.shadows
}

/** A strip's pictures drawn on the card, all of one size: the part of it they fill, and for each its foot and what it spans. */
interface Drawn { readonly batch: readonly Want[]; readonly cell: number; readonly w: number; readonly h: number; readonly feet: readonly number[]; readonly spans: readonly number[] }
const BACK = new Vector3(Math.SQRT1_2 * Math.cos(Math.PI / 6), 0.5, Math.SQRT1_2 * Math.cos(Math.PI / 6))
function drawStrip(renderer: WebGLRenderer, { scene, camera, target }: NonNullable<typeof stage>, batch: readonly Want[]): Drawn {
  const cell = cellOf(batch[0]!.name), n = across(cell), feet: number[] = [], spans: number[] = []
  renderer.clear()
  batch.forEach((w, i) => {
    const it = instanceOf(w.name, w.variant)
    const x = (i % n) * cell, y = Math.floor(i / n) * cell
    const length = it.root.clipLength(w.clip)
    it.root.setPose(w.clip, Math.min(w.t, Math.max(0, length - 1e-3)))
    it.root.root.rotation.y = (w.way / WAYS) * Math.PI * 2
    // The kit flies it high over its own ground; here it is brought down to it, and the screen lifts it.
    it.root.root.position.set(0, w.clip === 'hover' ? -FLOWN : 0, 0)
    scene.add(it.root.root)
    camera.left = camera.bottom = -it.half
    camera.right = camera.top = it.half
    camera.position.copy(BACK).multiplyScalar(200).add(new Vector3(0, it.lift, 0))
    camera.lookAt(0, it.lift, 0)
    camera.updateProjectionMatrix()
    target.viewport.set(x, STRIP.h - y - cell, cell, cell)
    target.scissor.set(x, STRIP.h - y - cell, cell, cell)
    target.scissorTest = true
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    it.root.root.removeFromParent()
    feet.push(0.5 + (it.lift * Math.cos(Math.PI / 6)) / (2 * it.half))
    spans.push(it.half * 2)
  })
  return { batch, cell, w: Math.min(batch.length, n) * cell, h: Math.ceil(batch.length / n) * cell, feet, spans }
}

/** The card's pixels of a strip, its lowest row first, coloured each by its own light and dark, and kept. */
function colour({ batch, cell, w: wide, h: high, feet, spans }: Drawn, pixels: Uint8Array): void {
  const sheet = document.createElement('canvas')
  sheet.width = wide
  sheet.height = high
  const ctx = sheet.getContext('2d')!, image = ctx.createImageData(wide, high), { data } = image, n = across(cell)
  batch.forEach((w, i) => {
    const x0 = (i % n) * cell, y0 = Math.floor(i / n) * cell, [[r0, g0, b0], [r1, g1, b1], [r2, g2, b2]] = RAMP[w.tint]
    for (let y = y0; y < y0 + cell; y++) for (let p = ((high - 1 - y) * wide + x0) * 4, q = (y * wide + x0) * 4, end = q + cell * 4; q < end; p += 4, q += 4) {
      const alpha = pixels[p + 3]!
      if (alpha === 0) continue
      const light = Math.min(1, (0.3 * pixels[p]! + 0.59 * pixels[p + 1]! + 0.11 * pixels[p + 2]!) / (alpha * 0.92))
      if (light < 0.42) {
        const k = light / 0.42
        data[q] = r0 + (r1 - r0) * k
        data[q + 1] = g0 + (g1 - g0) * k
        data[q + 2] = b0 + (b1 - b0) * k
      } else {
        const k = (light - 0.42) / 0.58
        data[q] = r1 + (r2 - r1) * k
        data[q + 1] = g1 + (g2 - g1) * k
        data[q + 2] = b1 + (b2 - b1) * k
      }
      data[q + 3] = alpha
    }
    made.set(w.key, { sheet, x: x0, y: y0, side: cell, foot: feet[i]!, metres: spans[i]! })
  })
  ctx.putImageData(image, 0, 0)
}

/** One picture now, waited for. */
function takeNow(renderer: WebGLRenderer, want: Want): void {
  drawnWhole(() => onStrip(renderer, (at) => {
    const drawn = drawStrip(renderer, at, [want]), { w, h } = drawn, pixels = new Uint8Array(w * h * 4)
    renderer.readRenderTargetPixels(at.target, 0, STRIP.h - h, w, h, pixels)
    colour(drawn, pixels)
  }))
}

/** Taken off the card once it has drawn them, and not waited for: what has come back and is still to be coloured. */
const back: { readonly drawn: Drawn; readonly pixels: Uint8Array }[] = []
/** Strips on their way, and the pictures in them. */
let flying = 0
const onTheWay = new Set<string>()
function take(renderer: WebGLRenderer, batch: readonly Want[]): void {
  for (const w of batch) onTheWay.add(w.key)
  flying++
  let coming: Promise<unknown> | null = null
  drawnWhole(() => onStrip(renderer, (at) => {
    const drawn = drawStrip(renderer, at, batch), { w, h } = drawn, pixels = new Uint8Array(w * h * 4)
    coming = renderer.readRenderTargetPixelsAsync(at.target, 0, STRIP.h - h, w, h, pixels).then(() => { back.push({ drawn, pixels }) })
    // Three leaves the buffer it reads into bound till the card has filled it, and a picture anybody takes at once meanwhile is refused, and
    // empty: the crews' cards had none (2026-12-24, in a person's browser as in a play-test's).
    const gl = renderer.getContext() as WebGL2RenderingContext
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  }))
  const over = (): void => { flying--; for (const w of batch) onTheWay.delete(w.key) }
  void (coming ?? Promise.resolve()).then(over, over)
}

/** Bodies that have been drawn: the first picture of one brings all of it to the card, and is taken alone. */
const drawnOnce = new Set<string>()
/** Bodies whose programs the card has been asked for, and whether it has them: asked before the first picture, nothing waits for it. */
const readied = new Map<string, boolean>()
/** Whether a body can be drawn with nothing to wait for; asks for it the first time. */
function isReady(renderer: WebGLRenderer, name: FigureName, variant: number): boolean {
  const key = `${name}#${variant}`, known = readied.get(key)
  if (known !== undefined) return known
  readied.set(key, false)
  const { root } = instanceOf(name, variant).root, done = (): void => { readied.set(key, true) }
  onStrip(renderer, ({ scene, camera }) => { void compiled(renderer, root, camera, scene).then(done, done) })
  return false
}

const wantOf = (name: FigureName, pose: string, frame: number, way: number, tint: Tint, variant: number): Want => {
  const c = clipOf(name, pose)
  const f = c.frames <= 1 ? 0 : ((frame % c.frames) + c.frames) % c.frames
  const length = instanceOf(name, variant).root.clipLength(c.clip)
  return { key: `${name}|${variant}|${c.clip}|${f}|${way}|${tint}`, name, clip: c.clip, t: c.frames <= 1 ? c.at : (f / c.frames) * length, way, tint, variant }
}
export const framesOf = (name: FigureName, pose: string): number => clipOf(name, pose).frames
/** Seconds one round of a figure's clip takes. */
export const clipSeconds = (name: FigureName, pose: string): number => Math.max(0.2, instanceOf(name, 0).root.clipLength(clipOf(name, pose).clip))

/** Which of the sixteen ways a plan direction (x east, y south) is. */
export const wayOf = (face: { readonly x: number; readonly y: number }): number => (Math.round((Math.atan2(face.x, face.y) / (Math.PI * 2)) * WAYS) + WAYS) % WAYS

export interface Figures {
  /** The picture, taken now if it was not yet. */
  get(name: FigureName, pose: string, frame: number, face: { readonly x: number; readonly y: number }, tint: Tint, variant?: number): Figure
  /** Which body the animal of a pen has: the `variant` it is drawn by. */
  of(pen: number): number
  /** Screen pixels a metre of a figure at `scale` (1 at 720 high). */
  pixels(name: FigureName): number
  /** So many milliseconds of the work of taking what will be needed. */
  more(ms: number): void
}

/** Strips asked of the card at once. */
const AT_ONCE = 3
/** The figures of one escape. Those it is sure to need are taken as there is time (`more`): of the park's `pens`, first each as it stands at home, then the people, then those `out` in every way they may turn. */
export function createFigures(renderer: WebGLRenderer, pens: readonly Pick<FbPen, 'id' | 'species' | 'genes'>[], out: readonly number[], guests: number, air: boolean): Figures {
  const body = new Map(pens.map((p) => [p.id, bodyOf(p.species, p.genes)]))
  type Many = readonly [name: FigureName, pose: string, tint: Tint, variant: number, ways: readonly number[]]
  const loose = pens.filter((p) => out.includes(p.id))
  const all: Many[] = [
    ...pens.map((p): Many => [p.species, 'stand', 'home', body.get(p.id)!, [SIDEWAYS]]),
    ...Array.from({ length: guests }, (_, v): Many => ['guest', 'stand', 'people', v, EVEN]),
    ['team', 'stand', 'crew', 0, EVEN], ['keepers', 'stand', 'crew', 0, EVEN], ['truck', 'park', 'crew', 0, EVEN], ...(air ? [['helicopter', 'fly', 'crew', 0, EVEN] satisfies Many] : []),
    ...loose.map((p): Many => [p.species, 'stand', 'out', body.get(p.id)!, EVERY]),
    ...Array.from({ length: guests }, (_, v): Many => ['guest', 'walk', 'people', v, EVEN]), ...Array.from({ length: guests }, (_, v): Many => ['guest', 'run', 'people', v, EVEN]), ['team', 'walk', 'crew', 0, EVEN], ['truck', 'ride', 'crew', 0, EVERY],
    ...loose.map((p): Many => [p.species, 'run', 'out', body.get(p.id)!, EVERY]),
  ]
  /** Of `all` those not looked at yet, and what is wanted of those that were, by its size. */
  let next = 0
  const pool = new Map<number, Want[]>()
  /** The next strip to take: a full one, or what is left at the end; null while a body is not ready, or with nothing left. */
  const strip = (): readonly Want[] | null => {
    for (;;) {
      for (const [cell, wants] of pool) if (wants.length >= inStrip(cell) || (next === all.length && wants.length > 0)) return wants.splice(0, inStrip(cell)).filter((w) => !made.has(w.key))
      if (next === all.length) return null
      const [name, pose, tint, variant, ways] = all[next]!
      if (!isReady(renderer, name, variant)) return null
      if (!drawnOnce.has(`${name}#${variant}`)) {
        drawnOnce.add(`${name}#${variant}`)
        const first = wantOf(name, pose, 0, ways[0]!, tint, variant)
        if (!made.has(first.key)) return [first]
      }
      next++
      const cell = cellOf(name), wants = pool.get(cell) ?? []
      pool.set(cell, wants)
      for (const way of ways) for (let f = 0; f < framesOf(name, pose); f++) {
        const w = wantOf(name, pose, f, way, tint, variant)
        if (!made.has(w.key) && !onTheWay.has(w.key)) wants.push(w)
      }
    }
  }
  /** The bodies whose programs are still to be asked for. */
  let asked = 0
  return {
    get(name, pose, frame, face, tint, variant = 0) {
      const way = wayOf(face)
      const w = wantOf(name, pose, frame, name === 'truck' || !COARSE.includes(name) ? way : Math.round(way / 2) * 2 % WAYS, tint, variant)
      const known = made.get(w.key)
      if (known) return known
      takeNow(renderer, w)
      return made.get(w.key)!
    },
    of: (pen) => body.get(pen) ?? 0,
    pixels: (name) => SIZE[name],
    more(ms) {
      const until = performance.now() + ms, time = (): boolean => performance.now() < until
      while (back.length > 0 && time()) { const { drawn, pixels } = back.shift()!; colour(drawn, pixels) }
      while (asked < all.length && time()) { const [name, , , variant] = all[asked++]!; isReady(renderer, name, variant) }
      while (flying < AT_ONCE && time()) {
        const batch = strip()
        if (batch === null) return
        if (batch.length > 0) take(renderer, batch)
      }
    },
  }
}
/** Metres over its ground the kit's helicopter hovers (docs/art/looks/brochure.md, "The second screen"). */
const FLOWN = 42
/** These face eight ways only: they are small. */
const COARSE: readonly FigureName[] = ['guest', 'team', 'keepers', 'helicopter']
/** Facing the screen's right (plan x east, y north). */
const SIDEWAYS = 6
const EVEN = [0, 2, 4, 6, 8, 10, 12, 14], EVERY = Array.from({ length: WAYS }, (_, i) => i)
