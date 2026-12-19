import { Scene, WebGLRenderer } from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { brokenSign, gateSign, lookStock, setCoat, shadowPass, spaceSigns } from '../../assets/looks/brochure/index.ts'
import { residentOrder } from '../../assets/looks/brochure/exhibits.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { applyIso, createIsoCamera, halfHeight } from '../../gfx/rigs/iso.ts'
import type { Day } from './views.ts'

const three = ['gallimimus', 'velociraptor', 'dilophosaurus'] as const
const names = ['Sorrel', 'Fennel', 'Basil']
const coats = ['moss', 'rust', 'slate'] as const

// Project first, then crop. Changing the canvas height would change planPrint's scale.
export function photograph(view: Day) {
  const scene = new Scene()
  const renderer = new WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
  const [width, height] = [1280, 800]
  renderer.setSize(width, height)
  const camera = createIsoCamera()
  const step = PLAN_LOOK.zoomStart + Number(view === 'out')
  const target = { x: 360, z: 240 }
  applyIso(camera, { target, step }, width / height)
  lookStock('builder').setLights({ sun: [...PLAN_LOOK.kitSun], time: 1.14 })
  function place(name: AssetName, x: number, y: number, z: number, variant = 0, clip?: string) {
    const a = getAsset(name, assetSpec(name).size, variant, 'builder')
    if (clip) a.setPose(clip, 0)
    a.root.position.set(x, y, z)
    scene.add(a.root)
    return a
  }
  place('ground.park', target.x, 0, target.z)
  const full = view === 'map' || view === 'out'
  const row = full ? [...residentOrder, 'mammoth' as const] : three
  const roots = row.map((kind, i) => {
    const dx = (i - (row.length - 1) / 2) * (view === 'repair' ? 56 : 40)
    const x = target.x + dx, z = target.z - dx
    place('gate.pen', x, 0, z, 1801 + i, 'closed')
    for (const side of [-1, 1]) {
      for (const offset of [8, 16]) place('fence.wire', x + side * offset, 0, z, 81)
      place('plant.heliconia', x + 12 * side, 0, z + 3, i)
    }
    place('ground.path', x, .035, z + 12, 5)
    place('ground.pen', x, .02, z - 16)
    const name = full ? 'Pip' : names[i]!
    const v = view === 'repair' && kind !== 'mammoth'
      ? brokenSign(kind, name, i ? 'eye' : 'bowl')
      : gateSign(kind, name, 3, false)
    const sign = place('prop.sign.gate', x, 5.15, z, v, 'idle')
    if (view === 'paint') setCoat(sign, coats[i])
    return sign.root
  })
  spaceSigns(roots, halfHeight(step), height)
  scene.add(shadowPass([...scene.children]).mesh)
  renderer.render(scene, camera)
  const crop = document.createElement('canvas')
  crop.width = full ? (view === 'out' ? 752 : 1024) : view === 'repair' ? 480 : 352
  crop.height = 96
  crop.getContext('2d')!.drawImage(renderer.domElement, (crop.width - width) / 2, -328)
  return crop
}
