/**
 * home/paper-map, 2026-12-22 (R240): the park's own models as pictures for its printed map: an animal seen from its side,
 * a building from the front and above, in the builder's day inks, each on clear paper. So what is printed is what the
 * player built and will meet. Drawn once, when the sheet is.
 */
import { DirectionalLight, HemisphereLight, OrthographicCamera, Box3, Color, Euler, Group, Scene, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { lookStock, setCoat } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { assetSpec, type AssetName, type ClipName } from '../../contract/asset-names.ts'
import type { Look } from '../../core/data/genes.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'

export interface PictureOf {
  readonly asset: AssetName
  readonly variant?: number
  readonly clip?: ClipName
  readonly clipTime?: number
  /** An animal's coat, as the player painted it or as it hatched, of one colour or two. */
  readonly coat?: string
  /** What its genes show of it: the picture is of that animal and no other. */
  readonly traits?: Look
  /** Degrees the model is turned about its upright before it is seen: 0 shows its front (+Z), 90 its left side, its head to the right of the picture. */
  readonly turn?: number
  /** Degrees the eye looks down: 0 level from the side, 90 from straight above. */
  readonly pitch?: number
  /** Pixels of the picture to a metre. */
  readonly scale: number
}

export interface Picture {
  /** The picture on clear paper, trimmed to the model. */
  readonly canvas: HTMLCanvasElement
  readonly scale: number
  /** Where the model's base middle lies on it, pixels from the top left. */
  readonly foot: { readonly x: number; readonly y: number }
}

export interface Pictures {
  take(of: PictureOf): Picture
  /** The same shape in one flat colour. */
  shape(of: PictureOf, colour: string): Picture
  /** How wide and how tall a model is as it would be seen, metres, without drawing it. */
  measure(of: Omit<PictureOf, 'scale'>): { readonly wide: number; readonly tall: number }
}

const LIGHT = PLAN_LOOK.light

/** A model stood before the eye, its picture's size known and its picture not yet drawn. */
interface Posed {
  readonly width: number
  readonly height: number
  readonly foot: Picture['foot']
  readonly metres: { readonly wide: number; readonly tall: number }
  forget(): void
  draw(renderer: WebGLRenderer): HTMLCanvasElement
}

const canvasOf = (width: number, height: number): HTMLCanvasElement => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

/** The model a picture is of: that animal and no other, in the coat it wears. */
export function modelOf({ asset, variant = 0, clip, clipTime = 0, coat, traits }: PictureOf): AssetInstance {
  const model = getAsset(asset, assetSpec(asset).size, variant, 'builder', traits)
  if (coat !== undefined) setCoat(model, coat)
  if (clip !== undefined) model.setPose(clip, clipTime)
  return model
}

function pose(of: PictureOf): Posed {
  const { turn = 0, pitch = 0, scale } = of
  const scene = new Scene()
  const sun = new DirectionalLight(LIGHT.sun, LIGHT.sunIntensity)
  sun.position.set(...LIGHT.sunFrom)
  scene.add(new HemisphereLight(LIGHT.sky, LIGHT.ground, LIGHT.skyIntensity), sun)
  const model = modelOf(of)
  const turned = new Group()
  turned.setRotationFromEuler(new Euler(0, (turn * Math.PI) / 180, 0))
  turned.add(model.root)
  scene.add(turned)
  scene.updateMatrixWorld(true)
  const box = new Box3().setFromObject(turned, true)
  // The eye looks north and down from the south, as the sheet is read.
  const tilt = (pitch * Math.PI) / 180
  const [up, back] = [new Vector3(0, Math.cos(tilt), -Math.sin(tilt)), new Vector3(0, Math.sin(tilt), Math.cos(tilt))]
  const corners = [box.min.x, box.max.x].flatMap((x) => [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => new Vector3(x, y, z))))
  const ups = corners.map((c) => c.dot(up))
  const pad = 2 / scale
  const [left, right, low, high] = [box.min.x - pad, box.max.x + pad, Math.min(...ups) - pad, Math.max(...ups) + pad]
  const camera = new OrthographicCamera(left, right, high, low, 1, 2000)
  camera.position.copy(back).multiplyScalar(1000)
  camera.up.copy(pitch >= 89 ? new Vector3(0, 0, -1) : new Vector3(0, 1, 0))
  camera.lookAt(0, 0, 0)
  const [width, height] = [Math.max(1, Math.round((right - left) * scale)), Math.max(1, Math.round((high - low) * scale))]
  return {
    width,
    height,
    foot: { x: -left * scale, y: high * scale },
    metres: { wide: right - left - 2 * pad, tall: high - low - 2 * pad },
    forget: () => model.dispose(),
    draw(renderer) {
      lookStock('builder').setLights({ sun: [...PLAN_LOOK.kitSun], time: PLAN_LOOK.pictureWaterSeconds, wind: 0 })
      // Drawn at twice its size and brought down, beside the target's own samples: a clean edge at any size.
      const canvas = canvasOf(width, height)
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(render(renderer, scene, camera, width * 2, height * 2), 0, 0, width, height)
      model.dispose()
      return canvas
    },
  }
}

/** `from`, and its flat shapes, by what was asked for. */
function album(from: (of: PictureOf) => Picture, tint: (canvas: HTMLCanvasElement, colour: string) => HTMLCanvasElement): Pictures {
  const kept = new Map<string, Picture>()
  const once = (key: string, make: () => Picture): Picture => {
    const known = kept.get(key)
    if (known) return known
    const made = make()
    kept.set(key, made)
    return made
  }
  const take = (of: PictureOf): Picture => once(JSON.stringify(of), () => from(of))
  const sizes = new Map<string, Posed['metres']>()
  const measure = (of: Omit<PictureOf, 'scale'>): Posed['metres'] => {
    const key = JSON.stringify(of)
    const known = sizes.get(key)
    if (known) return known
    const posed = pose({ ...of, scale: 1 })
    posed.forget()
    sizes.set(key, posed.metres)
    return posed.metres
  }
  return { take, measure, shape: (of, colour) => once(JSON.stringify([of, colour]), () => ({ ...take(of), canvas: tint(take(of).canvas, colour) })) }
}

const flat = (from: HTMLCanvasElement, colour: string): HTMLCanvasElement => {
  const canvas = canvasOf(from.width, from.height)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(from, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = colour
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return canvas
}

/** Pictures drawn as they are asked for. */
export function createPictures(renderer: WebGLRenderer): Pictures {
  return album((of) => {
    const p = pose(of)
    return { canvas: p.draw(renderer), scale: of.scale, foot: p.foot }
  }, flat)
}

/**
 * The pictures `plan` will ask for, drawn one at a time with `pause` between them, so the night goes on while its map is
 * printed: `plan` runs once with blank pictures of the right sizes, then each is drawn.
 */
export async function drawAhead(renderer: WebGLRenderer, plan: (pictures: Pictures) => void, pause: () => Promise<void>): Promise<Pictures> {
  const wanted = new Map<string, { readonly of: PictureOf; readonly posed: Posed }>()
  plan(
    album((of) => {
      const posed = pose(of)
      wanted.set(JSON.stringify(of), { of, posed })
      return { canvas: canvasOf(posed.width, posed.height), scale: of.scale, foot: posed.foot }
    }, (canvas) => canvasOf(canvas.width, canvas.height)),
  )
  const drawn = new Map<string, Picture>()
  for (const [key, { of, posed }] of wanted) {
    await pause()
    drawn.set(key, { canvas: posed.draw(renderer), scale: of.scale, foot: posed.foot })
  }
  await pause()
  const late = createPictures(renderer)
  return album((of) => drawn.get(JSON.stringify(of)) ?? late.take(of), flat)
}

/** One picture read back from the graphics card, its paper clear, in the pixels the builder's canvas would show. */
function render(renderer: WebGLRenderer, scene: Scene, camera: OrthographicCamera, width: number, height: number): HTMLCanvasElement {
  const target = new WebGLRenderTarget(width, height, { depthBuffer: true, stencilBuffer: true, samples: 4 })
  const before = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), colour: renderer.getClearColor(new Color()) }
  renderer.setRenderTarget(target)
  renderer.setClearColor(0x000000, 0)
  renderer.clear()
  renderer.render(scene, camera)
  const written = new Uint8Array(width * height * 4)
  renderer.readRenderTargetPixels(target, 0, 0, width, height, written)
  renderer.setRenderTarget(before.target)
  renderer.setClearColor(before.colour, before.alpha)
  target.dispose()
  const canvas = canvasOf(width, height)
  const image = new ImageData(width, height)
  // The target's rows run from the bottom up, and an edge's colour comes mixed with its clear paper.
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const from = ((height - 1 - row) * width + col) * 4
      const to = (row * width + col) * 4
      const a = written[from + 3]!
      for (let i = 0; i < 3; i++) image.data[to + i] = a === 0 ? 0 : Math.min(255, (written[from + i]! * 255) / a)
      image.data[to + 3] = a
    }
  canvas.getContext('2d')!.putImageData(image, 0, 0)
  return canvas
}
