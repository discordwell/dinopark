import { Color, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { batchCopies, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { islandPiece, type IslandPiece, type IslandVariant } from '../../assets/looks/brochure/island/index.ts'
import { responsePiece, type ResponsePiece, type ResponseVariant } from '../../assets/looks/brochure/response/index.ts'
import { lastWall } from '../../assets/looks/brochure/response/last.ts'
import { isoGroundAt, isoPictureCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'

export const W = 1280,
  H = 800
const renderer = new WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
const night = createNightPrint(renderer)
const canvas = renderer.domElement
export const cost = { triangles: 0, calls: 0 }
function snapshot() {
  const c = document.createElement('canvas')
  c.width = canvas.width
  c.height = canvas.height
  c.getContext('2d')!.drawImage(canvas, 0, 0)
  c.style.cssText = 'width:100%;height:100%;image-rendering:pixelated'
  return c
}
export function view(w = 360, d = 240, margin = 0.3) {
  const camera = isoPictureCamera({ min: { x: -w / 2, z: -d / 2 }, max: { x: w / 2, z: d / 2 } }, 1.6, margin)
  const place = (x: number, z: number, y = 0) => isoScreenAt(camera, W, H, x, z, y)
  const ground = (x: number, y: number) => isoGroundAt(camera, W, H, x, y)!
  const list: { asset: AssetInstance; key: string }[] = []
  const far = camera.top > 500
  const put = (a: AssetInstance, key: string, x: number, z: number, y = 0.1, yaw = 0, scale = 1, clip = '', t = 0) => {
    if (clip) a.setPose(clip, t)
    a.root.position.set(x, y, z)
    a.root.rotation.y = yaw
    a.root.scale.multiplyScalar(scale)
    list.push({ asset: a, key })
    return a.root
  }
  function land(
    name: IslandPiece,
    x: number,
    z: number,
    v: IslandVariant = {},
    yaw = 0,
    scale = 1,
    y = 0.07,
    clip = '',
    t = 0,
  ) {
    return put(islandPiece(name, { far, ...v }), name + JSON.stringify(v) + clip, x, z, y, yaw, scale, clip, t)
  }
  function unit(
    name: ResponsePiece,
    x: number,
    z: number,
    clip = '',
    t = 0,
    yaw = 0,
    v: ResponseVariant = {},
    scale = 1,
    y = 0.24,
  ) {
    return put(
      responsePiece(name, { far, ...v }),
      name === 'guest' ? 'person.guest' : name + JSON.stringify(v) + clip,
      x,
      z,
      y,
      yaw,
      scale,
      clip,
      t,
    )
  }
  function render() {
    const scene = new Scene()
    scene.background = new Color('#20b9cc')
    const batch = batchCopies(list)
    const shadow = shadowPass([batch.root])
    scene.add(batch.root, shadow.mesh)
    lookStock('builder').setLights({ sun: [-0.49, 0.55, 0.71], time: 3.8 })
    renderer.setSize(W, H, false)
    renderer.render(scene, camera)
    const { triangles, calls } = renderer.info.render
    Object.assign(cost, { triangles, calls })
    const frame = snapshot()
    batch.dispose()
    shadow.dispose()
    list.forEach((a) => a.asset.dispose())
    return frame
  }
  return { place, ground, put, land, unit, render, px: H / (2 * camera.top), far }
}
export function dark(kind: string, seconds = 0) {
  const scene = new Scene()
  night.fit(W, H)
  let camera = new PerspectiveCamera(P.fovDegrees, W / H, P.near, P.far)
  const stock = lookStock('breach')
  scene.add(stock.atmosphere())
  const parts: AssetInstance[] = []
  function put(name: AssetName, x: number, z: number, yaw = 0, variant = 0, clip = '') {
    const a = getAsset(name, assetSpec(name).size, variant, 'breach')
    a.root.position.set(x, 0, z)
    a.root.rotation.y = yaw
    if (clip) a.setPose(clip, 0)
    scene.add(a.root)
    parts.push(a)
    return a.root
  }
  let lamps: ReturnType<typeof lastWall>['lamps'] = []
  if (kind === 'wall') {
    const a = lastWall()
    a.setPose('pull', seconds)
    scene.add(a.root)
    parts.push(a)
    camera = a.camera
    lamps = a.lamps
  } else {
    put('ground.park', 0, 0).position.y = -0.025
    if (kind === 'net') {
      const a = responsePiece('aviary', { torn: true })
      parts.push(a)
      scene.add(a.root)
      camera.position.set(1.5, 1.65, 2)
      camera.lookAt(0, 10, 11)
    } else {
      const distance = kind.startsWith('near') ? 8 : 30
      camera.position.set(0, 1.65, distance + 0.72)
      camera.lookAt(0, 3.52, 0)
      put('ground.drive', 0, -104, Math.PI, 1)
      put('ground.forecourt', 0, 40, Math.PI)
      put('gate.containment', 0, 0, 0, 0, kind.endsWith('Open') ? 'open' : 'closed')
      for (const s of [-1, 1]) {
        for (let i = 0; i < 2; i++) put('fence.heavy', s * (16 + i * 8), 0)
        put('plant.areca', s * 10, 4)
      }
    }
  }
  stock.setLights({ ...P.lighting, lamps, time: 8, viewport: [night.viewport.x, night.viewport.y] })
  night.render(scene, camera)
  Object.assign(cost, night.cost)
  const frame = snapshot()
  parts.forEach((a) => a.dispose())
  return frame
}
export type View = ReturnType<typeof view>
