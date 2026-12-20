import * as T from 'three'
import { MAP_FACE as F } from '../../core/data/look.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { parkPicture } from '../../game/builder/parkPicture.ts'
import { layout, site } from '../back/layout.ts'
import { arrivalPieces, pencilBearing, pencilPlace, pencilMargin, type Projection } from '../../assets/looks/brochure/index.ts'

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  return ctx
}

const sheet = canvas(...F.sheet)
const texture = new T.CanvasTexture(sheet.canvas)
texture.colorSpace = T.SRGBColorSpace
texture.minFilter = texture.magFilter = T.NearestFilter
texture.generateMipmaps = false
const material = new T.MeshBasicMaterial({ map: texture, toneMapped: false })
let day: ReturnType<typeof prepare>

// Match the checkpoint survey, including its rounded crop, so the
// hand, the counter and the pencil can all be compared on one park.
function prepare(renderer: T.WebGLRenderer) {
  const { entities, meadow } = layout('park')
  entities.push(...arrivalPieces(144, 480, 'builder', 1))
  for (const [asset, x, z, clip, variant] of [
    ['building.strongpoint', 552, 132, 'closed', 0],
    ['opening.tunnel', 296, 210, null, 0],
    ['station.checkpoint', 300, 223.5, null, 81],
    ['gate.containment', 144, 544, 'open', 81],
  ] as const)
    entities.push({ ...entities[0]!, key: asset, asset, at: { x, y: 0, z }, clip, variant,
      facing: asset === 'gate.containment' ? Math.PI : 0, scale: 1, length: null })
  const plan = parkPicture(renderer, { site, entities: entities.filter(e => !e.asset.startsWith('animal.')), meadow },
    { width: 976, height: 602 }, { northUp: F.northUp })
  const [w,h] = F.pixels, [sw,sh] = F.sheet, m = F.margin
  const face = canvas(w, h)
  face.fillStyle = F.paper
  face.fillRect(0, 0, w, h)
  face.drawImage(plan.canvas, 24, 72, 820, 505, m, m, w - m * 2, h - m * 2)
  const at: Projection = (x, z) => {
    const { u, v } = plan.toPicture(x, z)
    return [(m + (u * 976 - 24) * (w - m * 2) / 820) * sw / w,
      (m + (v * 602 - 72) * (h - m * 2) / 505) * sh / h]
  }
  plan.dispose()
  return { face, at }
}
export function paper(renderer: T.WebGLRenderer, map: AssetInstance) {
  day ??= prepare(renderer)
  const { at, face } = day
  const mesh = map.root.getObjectByName('face') as T.Mesh
  mesh.material = material
  return (name: string, i: number) => {
    sheet.drawImage(face.canvas, 0, 0, ...F.sheet)
    texture.needsUpdate = true
    if (name === 'post' && i < 4.68) return
    const swatch = name === 'paper'
    if (swatch) {
      const ground = F.ground
      sheet.fillStyle = [ground.meadow, ground.walk, ground.water, ground.pen, ground.building][Math.floor(i / 3)]!
      sheet.fillRect(17, 15, 158, 92)
    }
    const park = name === 'park'
    const [x, z] = park ? [[180, 36], [252, 228], [498, 186], [444, 156], [144, 456]][Math.floor(i / 3)]! : [300, 226]
    const q = swatch || park ? i % 3 / 2 : name === 'ring' ? 0 : 1
    pencilBearing(sheet, at, { x: x!, z: z!, yaw: -.22, radius: 60 - 57*q, halfAngle: 90 - 82*q })
    pencilPlace(sheet, ...at(144, 544), 'go')
    pencilPlace(sheet, ...at(552, 132), 'go', 16, name === 'ring' ? i / 5 : 1)
  }
}

export async function margin(ctx: CanvasRenderingContext2D) {
  for (const [kind, x] of [['circle', 80], ['fan', 218]] as const) {
    const image = new Image()
    image.src = 'data:image/svg+xml,' + encodeURIComponent(pencilMargin(kind))
    await image.decode()
    ctx.drawImage(image, x, 50)
  }
}
