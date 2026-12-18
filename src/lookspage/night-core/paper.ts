import * as T from 'three'
import { layout, site } from '../back/layout.ts'
import { parkPicture } from '../../game/builder/parkPicture.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { jobInk, type JobShape } from '../../assets/looks/brochure/index.ts'

let plan: ReturnType<typeof parkPicture>
export function paper(renderer: T.WebGLRenderer, root: T.Object3D, crossed: boolean) {
  if (!plan) {
    const { entities, meadow } = layout('park')
    entities.push({
      asset: 'station.security',
      at: { x: 540, y: 0, z: 300 },
      key: 'station:1',
      variant: 12,
      facing: 0,
      clip: null,
      clipTime: 0,
      tint: 'none',
      length: null,
      scale: 2.41,
    })
    plan = parkPicture(renderer, { site, entities, meadow }, { width: 976, height: 602 })
    plan.texture.dispose()
  }
  const page = document.createElement('canvas')
  page.width = MAP_FACE.sheet[0]
  page.height = MAP_FACE.sheet[1]
  const c = page.getContext('2d')!
  c.imageSmoothingEnabled = false
  c.fillStyle = MAP_FACE.paper
  c.fillRect(0, 0, 192, 122)
  const places: [JobShape, number, number][] = [
    ['lab', 96, 456],
    ['station', 540, 300],
    ['yard', 516, 108],
    ['stegosaurus', 228, 264],
    ['diplodocus', 468, 384],
    ['velociraptor', 324, 120],
    ['gallimimus', 204, 120],
  ]
  const crop = { left: 24, top: 72, width: 820, height: 505 }
  c.drawImage(plan.canvas, crop.left, crop.top, crop.width, crop.height, 3, 3, 186, 116)
  for (const [i, [s, x, z]] of places.entries()) {
    const { u, v } = plan.toPicture(x, z)
    jobInk(
      c,
      s,
      3 + ((u * 976 - crop.left) * 186) / crop.width,
      3 + ((v * 602 - crop.top) * 116) / crop.height,
      16,
      crossed && i < 2,
    )
  }
  const t = new T.CanvasTexture(page)
  t.minFilter = t.magFilter = T.NearestFilter
  t.generateMipmaps = false
  // Sheet already holds display values in the offscreen night print.
  const face = root.getObjectByName('face') as T.Mesh
  const material = new T.MeshBasicMaterial({ map: t, toneMapped: false })
  face.material = material
  return {
    dispose() {
      material.dispose()
      t.dispose()
    },
  }
}
