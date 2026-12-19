import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { eyePairs, lookStock, riseAdvance, watcherGaze, worldLights, socketVariant,
  type Gaze, type Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { farShapes } from '../../game/fp/actors.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createMarks, tagged } from '../../game/scene/marks.ts'
import { frames, type Animal, type View } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
print.fit(320, P.rows)
const camera = new T.PerspectiveCamera(P.fovDegrees, 16/9, P.near, P.far)
const marks = createMarks(print)
const pairs = eyePairs(print.viewport, print.depth)
print.over.add(pairs.object)
const shapes = farShapes()
const stock = lookStock('breach')
const sky = stock.atmosphere()
export const canvas = renderer.domElement

export function stage(animal: Animal, view: View, d: number) {
  const name = `animal.${animal}` as const
  const small = animal === 'velociraptor'
  const group = view.startsWith('eyes')
  const clip = group ? 'watch' : view.startsWith('rise') ? 'rise' : view.startsWith('struck') ? 'struck'
    : view === 'mourn' ? 'mourn' : 'pace'
  const scene = new T.Scene()
  scene.add(sky)
  const lamps: Light[] = []
  const owned: ReturnType<typeof getAsset>[] = []
  const silhouettes = new Set<T.MeshBasicMaterial>()
  function shade(actor: ReturnType<typeof getAsset>, state: typeof clip | 'death', clock: number) {
    const { root } = actor
    shapes.place({ key: animal, asset: name, at: root.position, facing: root.rotation.y, scale: 1,
      clip: state, clipTime: clock, length: null, tint: 'none' }, actor, camera.position, state !== 'death')
    const skull = root.getObjectByName('skull')
    if (skull instanceof T.Mesh && skull.material instanceof T.MeshBasicMaterial) silhouettes.add(skull.material)
  }
  function put(key: AssetName, x: number, z: number, pose = '', yaw = 0, variant = 0, y = 0) {
    const asset = getAsset(key, assetSpec(key).size, variant, 'breach')
    asset.root.position.set(x, y, z)
    asset.root.rotation.y = yaw
    if (pose) asset.setPose(pose, 0)
    scene.add(asset.root)
    owned.push(asset)
    lamps.push(...worldLights(asset.root))
    return asset
  }
  const z = group ? 20 : d
  camera.position.set(0, 1.65, z)
  camera.lookAt(0, group ? 1.65 : small ? 1 : 1.8, 0)
  camera.updateMatrixWorld()
  put('ground.park', 0, 0, '', 0, 0, -.03)
  for (const at of [0,24]) put('ground.path', 0, at, '', 0, 5)
  for (const s of [-1,1]) {
    put('plant.areca', s * 11, -6)
    put('plant.heliconia', s * 10, -4)
    put('ground.path', s * 24, 0, '', 0, 5)
  }
  if (view.endsWith('sign'))
    put('building.strongpoint', group ? -6 : 0, -15, 'closed', Math.PI/2, socketVariant(['lab','station','yard']))
  if (view === 'rise-rail' || view === 'eyes-job') {
    for (const x of [-8,0,8]) put('fence.light', x, -3)
  }
  if (view === 'eyes-job') put('relay.box', 4.6, -4, 'dead', 0, 12)
  if (!group) put('prop.lamp', -4.3, 3.6, 'on')
  if (clip === 'mourn') {
    const fallen = put(name, small ? -1.29 : -1.08, small ? -.86 : -1.05, 'death', small ? .82 : .287)
    shade(fallen, 'death', 0)
  }
  lamps.sort((a,b) => Math.hypot(a[0],a[2]-z) - Math.hypot(b[0],b[2]-z))
  const actors = (group ? [16,20,24] : [d]).map((distance,i) => {
    const angle = group ? [-.55,-.21,.45][i]! : 0
    const x = Math.sin(angle) * distance, start = z - Math.cos(angle) * distance
    const hunter = put(name, x, start)
    const { root } = hunter
    if (clip === 'struck') root.userData.woundSide = view.endsWith('left') ? -1 : 1
    if (clip === 'pace' || clip === 'mourn') root.userData.packSide = -1
    if (group) root.userData.packFocus = true
    if (group && i === (view === 'eyes-sign' ? 1 : 2)) root.userData.woundSide = -1
    return (t: number, eyes: Gaze[]) => {
      const clock = group ? t + i * .38 : t
      const turn = group && i === 2 ? 1.9 * Math.max(0, 1 - Math.abs(t - 2) / .49) : 0
      root.rotation.y = clip === 'struck' ? -.45 * root.userData.woundSide
        : clip === 'pace' ? Math.PI / 2 : -angle + turn
      root.position.z = start + (clip === 'rise' ? riseAdvance(name,t) : 0)
      root.position.x = x + (clip === 'pace' ? t - hunter.clipLength(clip) / 2 : 0)
      hunter.setPose(clip, clock)
      shade(hunter, clip, clock)
      if (group || clip === 'pace') {
        const gaze = watcherGaze(name, root, camera.position, t + [.8,2.06,1.6][i]!)
        if (gaze) eyes.push(gaze)
      }
    }
  })
  function draw(t: number) {
    const eyes: Gaze[] = []
    for (const pose of actors) pose(t, eyes)
    pairs.set(eyes)
    const time = 8 + t
    marks.set(lamps.filter(tagged), camera, time, { jobLights: view === 'eyes-job'
      ? [{ at: { x: 4.6, z: -4 }, state: 'next' }] : [] })
    stock.setLights({ lamps: lamps.slice(0, 16), time, viewport: [320, P.rows], ...P.lighting })
    print.render(scene, camera)
  }
  function dispose() {
    for (const m of silhouettes) m.dispose()
    for (const a of owned) a.dispose()
  }
  return { draw, duration: group ? 2.8 : owned.at(-1)!.clipLength(clip), dispose }
}

function strip(animal: Animal, view: View, d: number) {
  const rig = stage(animal, view, d)
  const page = document.createElement('canvas')
  page.width = 320 * 8
  page.height = P.rows
  const ctx = page.getContext('2d')!
  for (const [i, frame] of frames(view, animal).entries()) {
    rig.draw(frame/30)
    ctx.drawImage(canvas, i * 320, 0)
  }
  rig.dispose()
  return page.toDataURL()
}
if (location.search.includes('shoot')) window.fightStrip = strip
declare global { interface Window { fightStrip: typeof strip } }
