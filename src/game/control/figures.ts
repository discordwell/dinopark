/**
 * The figures on the control screen: the game's own animals, crews and guests, seen from the builder's angle, taken off
 * the graphics card once into small still pictures and coloured by what they are on this screen (RAMP). Sixteen ways to
 * face; a handful of frames a clip. Kept for the page's life, so the second escape opens at once.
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

export type FigureName = SpeciesId | 'guest' | 'team' | 'keepers' | 'truck' | 'helicopter'
const WAYS = 16
/** Pixels of a whole sheet's side, and of one picture's: the people and their trucks are small on the screen, the animals large, and a fine screen wants more of both. */
const SHEET = 1024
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
let stage: { readonly scene: Scene; readonly camera: OrthographicCamera; readonly target: WebGLRenderTarget; readonly pixels: Uint8Array } | null = null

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

/** Takes the wanted pictures off the graphics card, a sheet at a time, those of one size together. */
function bake(renderer: WebGLRenderer, wants: readonly Want[]): void {
  for (const cell of new Set(wants.map((w) => cellOf(w.name)))) drawnWhole(() => bakeAt(renderer, wants.filter((w) => cellOf(w.name) === cell), cell))
}
function bakeAt(renderer: WebGLRenderer, wants: readonly Want[], CELL: number): void {
  const ACROSS = Math.floor(SHEET / CELL)
  if (!stage) {
    const scene = new Scene()
    scene.add(new HemisphereLight(0xffffff, 0x555555, 2.5))
    const side = SHEET
    stage = { scene, camera: new OrthographicCamera(-1, 1, 1, -1, 1, 400), target: new WebGLRenderTarget(side, side, { samples: 4 }), pixels: new Uint8Array(side * side * 4) }
  }
  const { scene, camera, target, pixels } = stage
  const side = SHEET
  const back = new Vector3(Math.SQRT1_2 * Math.cos(Math.PI / 6), 0.5, Math.SQRT1_2 * Math.cos(Math.PI / 6))
  const was = { target: renderer.getRenderTarget(), auto: renderer.autoClear, colour: renderer.getClearColor(new Color()), alpha: renderer.getClearAlpha(), shadows: renderer.shadowMap.enabled }
  renderer.shadowMap.enabled = false
  for (let from = 0; from < wants.length; from += ACROSS * ACROSS) {
    const batch = wants.slice(from, from + ACROSS * ACROSS)
    // The target's own scissor is read as it is set: all of it cleared, or a sheet keeps the one before.
    target.scissorTest = false
    target.viewport.set(0, 0, side, side)
    renderer.setRenderTarget(target)
    renderer.setClearColor(0x000000, 0)
    renderer.autoClear = false
    renderer.clear()
    const feet: number[] = [], spans: number[] = []
    batch.forEach((w, i) => {
      const it = instanceOf(w.name, w.variant)
      const x = (i % ACROSS) * CELL, y = Math.floor(i / ACROSS) * CELL
      const length = it.root.clipLength(w.clip)
      it.root.setPose(w.clip, Math.min(w.t, Math.max(0, length - 1e-3)))
      const angle = (w.way / WAYS) * Math.PI * 2
      it.root.root.rotation.y = angle
      // The kit flies it high over its own ground; here it is brought down to it, and the screen lifts it.
      it.root.root.position.set(0, w.clip === 'hover' ? -FLOWN : 0, 0)
      scene.add(it.root.root)
      camera.left = camera.bottom = -it.half
      camera.right = camera.top = it.half
      camera.position.copy(back).multiplyScalar(200).add(new Vector3(0, it.lift, 0))
      camera.lookAt(0, it.lift, 0)
      camera.updateProjectionMatrix()
      target.viewport.set(x, side - y - CELL, CELL, CELL)
      target.scissor.set(x, side - y - CELL, CELL, CELL)
      target.scissorTest = true
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      it.root.root.removeFromParent()
      feet.push(0.5 + (it.lift * Math.cos(Math.PI / 6)) / (2 * it.half))
      spans.push(it.half * 2)
    })
    renderer.readRenderTargetPixels(target, 0, 0, side, side, pixels)
    const sheet = document.createElement('canvas')
    sheet.width = ACROSS * CELL
    sheet.height = Math.ceil(batch.length / ACROSS) * CELL
    const ctx = sheet.getContext('2d')!
    const image = ctx.createImageData(sheet.width, sheet.height)
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) {
        const w = batch[Math.floor(y / CELL) * ACROSS + Math.floor(x / CELL)]
        const p = ((side - 1 - y) * side + x) * 4, q = (y * sheet.width + x) * 4
        const alpha = pixels[p + 3]!
        if (!w || alpha === 0) continue
        const light = Math.min(1, (0.3 * pixels[p]! + 0.59 * pixels[p + 1]! + 0.11 * pixels[p + 2]!) / (alpha * 0.92))
        const [low, mid, high] = RAMP[w.tint]
        const [a, b, k] = light < 0.42 ? [low, mid, light / 0.42] : [mid, high, (light - 0.42) / 0.58]
        for (let c = 0; c < 3; c++) image.data[q + c] = a[c]! + (b[c]! - a[c]!) * k
        image.data[q + 3] = alpha
      }
    }
    ctx.putImageData(image, 0, 0)
    batch.forEach((w, i) => made.set(w.key, { sheet, x: (i % ACROSS) * CELL, y: Math.floor(i / ACROSS) * CELL, side: CELL, foot: feet[i]!, metres: spans[i]! }))
  }
  target.scissorTest = false
  renderer.setRenderTarget(was.target)
  renderer.setClearColor(was.colour, was.alpha)
  renderer.autoClear = was.auto
  renderer.shadowMap.enabled = was.shadows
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
  /** The picture, taken now if it was not yet: at most a few of those a frame. */
  get(name: FigureName, pose: string, frame: number, face: { readonly x: number; readonly y: number }, tint: Tint, variant?: number): Figure
  /** Which body the animal of a pen has: the `variant` it is drawn by. */
  of(pen: number): number
  /** Screen pixels a metre of a figure at `scale` (1 at 720 high). */
  pixels(name: FigureName): number
}

/** The figures of one escape, those it is sure to need taken at once: of the park's `pens`, those `out` in every way they may turn. */
export function createFigures(renderer: WebGLRenderer, pens: readonly Pick<FbPen, 'id' | 'species' | 'genes'>[], out: readonly number[], guests: number, air: boolean): Figures {
  const body = new Map(pens.map((p) => [p.id, bodyOf(p.species, p.genes)]))
  const wants = new Map<string, Want>()
  const add = (name: FigureName, pose: string, tint: Tint, variant = 0, ways: readonly number[] = Array.from({ length: WAYS }, (_, i) => i)): void => {
    for (const way of ways) for (let f = 0; f < framesOf(name, pose); f++) {
      const w = wantOf(name, pose, f, way, tint, variant)
      if (!made.has(w.key)) wants.set(w.key, w)
    }
  }
  for (const p of pens) {
    if (out.includes(p.id)) for (const pose of ['run', 'stand']) add(p.species, pose, 'out', body.get(p.id))
    add(p.species, 'stand', 'home', body.get(p.id), [SIDEWAYS])
  }
  for (let v = 0; v < guests; v++) { add('guest', 'walk', 'people', v, EVEN); add('guest', 'stand', 'people', v, EVEN) }
  add('team', 'walk', 'crew', 0, EVEN)
  add('team', 'stand', 'crew', 0, EVEN)
  add('keepers', 'stand', 'crew', 0, EVEN)
  add('truck', 'ride', 'crew')
  add('truck', 'park', 'crew', 0, EVEN)
  if (air) add('helicopter', 'fly', 'crew', 0, EVEN)
  bake(renderer, [...wants.values()])
  return {
    get(name, pose, frame, face, tint, variant = 0) {
      const way = wayOf(face)
      const w = wantOf(name, pose, frame, name === 'truck' || !COARSE.includes(name) ? way : Math.round(way / 2) * 2 % WAYS, tint, variant)
      const known = made.get(w.key)
      if (known) return known
      bake(renderer, [w])
      return made.get(w.key)!
    },
    of: (pen) => body.get(pen) ?? 0,
    pixels: (name) => SIZE[name],
  }
}
/** Metres over its ground the kit's helicopter hovers (docs/art/looks/brochure.md, "The second screen"). */
const FLOWN = 42
/** These face eight ways only: they are small. */
const COARSE: readonly FigureName[] = ['guest', 'team', 'keepers', 'helicopter']
/** Facing the screen's right (plan x east, y north). */
const SIDEWAYS = 6
const EVEN = [0, 2, 4, 6, 8, 10, 12, 14]
