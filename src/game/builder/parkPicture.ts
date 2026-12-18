/**
 * Unit `park-screens`. The park as the builder draws it by day, whole and from above, rendered once
 * offscreen: the breach prints it on the map in the player's hands (R42, R56). No cursor, panels,
 * labels or people; the shared stage's scene and camera are left as they were.
 */
import { CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, LinearSRGBColorSpace, Scene, SRGBColorSpace, Vector3, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three'
import { lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import type { EntityView, MeadowView } from '../../contract/view.ts'
import { PLAN_COLOUR, PLAN_LOOK } from '../../core/data/planLook.ts'
import { isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { createEntityLayer } from '../render/entities.ts'
import { INSTANCED } from '../render/instanced.ts'
import { splitStill } from './still.ts'
import { dayGround, islandForms } from './island.ts'
import { besideLife, isScatter, WALK_LIFE_INSTANCED } from './walkLife.ts'
import { hallOf, wayIn } from './wayIn.ts'

export interface ParkPicture {
  /** The picture's pixels as the builder's canvas shows them (sRGB). */
  readonly canvas: HTMLCanvasElement
  /** The same canvas as a texture, in sRGB as three samples colour maps. */
  readonly texture: Texture
  /** Where a ground point in world metres (as cellCentreWorld gives them) lies on the picture: 0 to 1 across, from the top left. */
  toPicture(x: number, z: number): { u: number; v: number }
  dispose(): void
}

const LIGHT = PLAN_LOOK.light

/**
 * Draws `park` (a builder or console view: its site and entities) into a picture `pixels` in size,
 * the whole site fitted at the builder's angle. Call it once; it renders, reads the picture back and keeps only that.
 * `northUp` turns the same drawing to look due north at the builder's pitch, so the site's edges run
 * across and straight up the paper (offered to the breach's held map; the builder's own view never turns).
 */
export function parkPicture(
  renderer: WebGLRenderer,
  park: { readonly site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }; readonly entities: readonly EntityView[]; readonly meadow?: MeadowView },
  pixels: { readonly width: number; readonly height: number },
  { northUp = false }: { readonly northUp?: boolean } = {},
): ParkPicture {
  const M = park.site.cellWorldMetres
  const site = { min: { x: 0, z: 0 }, max: { x: park.site.width * M, z: park.site.height * M } }
  const camera = isoPictureCamera(site, pixels.width / pixels.height, undefined, northUp)

  const scene = new Scene()
  // The look's shaders write their inks as the screen shows them, and the picture is read back as written:
  // the sea beyond the island is written the same way, its hex as it stands.
  scene.background = new Color().setHex(Number.parseInt(PLAN_COLOUR.sea.slice(1), 16), LinearSRGBColorSpace)
  const sun = new DirectionalLight(LIGHT.sun, LIGHT.sunIntensity)
  sun.position.set(...LIGHT.sunFrom)
  scene.add(new HemisphereLight(LIGHT.sky, LIGHT.ground, LIGHT.skyIntensity), sun)
  // The water held still at one moment of its motion (art/land); the builder's next frame sets its own clock again.
  lookStock('builder').setLights({ sun: [...PLAN_LOOK.kitSun], time: PLAN_LOOK.pictureWaterSeconds })
  const root = new Group()
  scene.add(root)
  // Everything still, as the builder lays it, its shores and forest edges formed; animals stand where the view puts them.
  const { still: plan, moving } = splitStill(park.entities)
  const day = dayGround(park.site)(park.meadow)
  // The flags held at their first phase: one still picture (brochure.md 'The ice cream walk').
  const still = day.life.length === 0 ? plan : [...besideLife(plan.filter(isScatter), day.life), ...plan.filter((e) => !isScatter(e)), ...day.life.filter((e) => e.clip === null)]
  moving.push(...day.flags)
  // The verge and the way in, the same still pieces the builder draws round the site; the coast and the meadow's flowers cast no shadow.
  const ring = wayIn(park.site, hallOf(park.entities))
  const stillLayer = createEntityLayer(root, { shareStill: true, instanced: new Set([...INSTANCED, ...WALK_LIFE_INSTANCED]) })
  const movers = createEntityLayer(root)
  stillLayer.sync([...islandForms(still), ...ring.filter((e) => e.asset !== 'ground.coast')])
  movers.sync(moving)
  const shadows = shadowPass([root])
  scene.add(shadows.mesh)
  const islandRoot = new Group()
  scene.add(islandRoot)
  const island = createEntityLayer(islandRoot, { shareStill: true, instanced: new Set(['plant.meadow']), patchMetres: PLAN_LOOK.meadowPatchMetres })
  island.sync([...ring.filter((e) => e.asset === 'ground.coast'), ...day.flowers])

  const { width, height } = pixels
  const target = new WebGLRenderTarget(width, height, { depthBuffer: true, stencilBuffer: true, samples: 4 })
  const before = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  const written = new Uint8Array(width * height * 4)
  renderer.readRenderTargetPixels(target, 0, 0, width, height, written)
  renderer.setRenderTarget(before)
  target.dispose()

  // The target's rows run from the bottom up.
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const image = new ImageData(width, height)
  for (let row = 0; row < height; row++) image.data.set(written.subarray((height - 1 - row) * width * 4, (height - row) * width * 4), row * width * 4)
  canvas.getContext('2d')!.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace

  shadows.mesh.removeFromParent()
  shadows.dispose()
  stillLayer.dispose()
  movers.dispose()
  island.dispose()

  return {
    canvas,
    texture,
    toPicture(x, z) {
      const p = new Vector3(x, 0, z).project(camera)
      return { u: (p.x + 1) / 2, v: (1 - p.y) / 2 }
    },
    dispose: () => texture.dispose(),
  }
}
