import * as T from 'three'
import { assetSpec, type AssetName, type ClipName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { getAsset } from '../../assets/registry.ts'
import { farAnimal, setCoat, eyePairs, lookStock, watcherGaze, type Gaze } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createNightLight } from '../../game/scene/night.ts'
import { farShapes } from '../../game/fp/actors.ts'
import { frames, type View } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
print.fit(320, P.rows)
const camera = new T.PerspectiveCamera(P.fovDegrees, 16 / 9, P.near, P.far)
const sky = lookStock('breach').atmosphere()
const pairs = eyePairs(print.viewport, print.depth)
print.over.add(pairs.object)
const shapes = farShapes()

function strip(v: View) {
  const { d, animal } = v
  const scene = new T.Scene()
  scene.add(sky)
  const light = createNightLight(print.viewport, [])
  const owned: AssetInstance[] = []
  const silhouettes = new Set<T.MeshBasicMaterial>()
  function put(name: AssetName, x: number, z: number, variant = 0, y = 0) {
    const a = getAsset(name, assetSpec(name).size, variant, 'breach')
    a.root.position.set(x, y, z)
    scene.add(a.root)
    owned.push(a)
    return a
  }
  put('ground.park', 0, 0, 0, -.03)
  for (const z of [-24, 0, 24]) put('ground.path', 0, z, 5)
  for (const s of [-1, 1]) {
    put('plant.areca', s * 10, -6)
    put('plant.heliconia', s * 9, -5)
  }
  const name = `animal.${animal}` as const
  const small = animal === 'velociraptor'
  const actors = [put(name, 0, 0)]
  const revised = farAnimal(name)
  if (v.study === 'leader') setCoat(actors[0]!, v.action)
  if (v.study === 'pair') actors.push(put(name, 0, 0))
  const page = document.createElement('canvas')
  page.width = 320 * 8
  page.height = P.rows
  const ctx = page.getContext('2d')!
  for (let i = 0; i < 8; i++) {
    const eyes: Gaze[] = []
    camera.position.set(0, 1.65, d)
    camera.lookAt(0, v.study === 'leader' ? animal === 'diplodocus' ? 5.75 : 2 : small ? .86 : 1.44, 0)
    const f = v.study === 'leave' ? frames[v.action][i]! : i
    let t = 0
    for (const [j, a] of actors.entries()) {
      const { root } = a
      root.scale.setScalar(1)
      root.position.set(0, 0, 0)
      const data = root.userData
      data.packFocus = true
      let clip: ClipName = 'walk'
      if (v.study === 'pair') {
        const hurt = v.left === (j === 0)
        const still = v.action === 'standing', run = v.action === 'running'
        const x = (j ? 1 : -1) * (small ? 2.05 : 3.3)
        // Equal horizontal distance to both pelvises, no advantage in fog or scale.
        root.position.set(x, 0, d - Math.sqrt(d * d - x * x))
        const bearing = Math.asin(-x / d)
        const away = still ? 0 : run ? 2.65 : 1.06
        root.rotation.y = bearing + away
        data.woundSide = hurt ? -1 : 0
        if (!still) data.travelYaw = -away
        clip = still ? 'watch' : hurt ? run ? 'limpRun' : 'limp' : run ? 'run' : 'walk'
        // Compare like phases in each stride on a fixed mark.
        t = a.clipLength(clip) * i / 8
      } else if (v.study === 'leave') {
        data.packSide = v.action === 'lookBack' ? -1 : 1
        clip = v.action
        t = f / 30
        const back = clip === 'lookBack'
        root.rotation.y = back ? Math.PI : 0
        // Track the homeward walk at 1.5 m/s from the same distance.
        if (back) {
          data.walkTime = (1.5 * t + (small ? 3 : 5.6)) / (small ? 7 : 6)
          root.position.z -= 1.5 * t
          camera.position.z -= 1.5 * t
        }
      } else if (v.study === 'turn') {
        clip = v.action
        const side = i < 4 ? -1 : 1
        const yaw = side * 5 * Math.PI / 6
        root.rotation.y = -yaw
        data.woundSide = clip.startsWith('limp') ? -1 : 0
        data.travelYaw = yaw
        t = a.clipLength(clip) * i / 8
      } else {
        // Match pose and bearing for both impressions of each view.
        root.rotation.y = [0, .82, Math.PI / 2, 2.47][i >> 1]!
        t = .12 * a.clipLength('walk')
      }
      a.setPose(clip, t)
      if (v.study === 'turn' && d === 3) {
        // Keep both the socket and the shoulder in the carried light.
        const head = root.getObjectByName('skull')!.getWorldPosition(new T.Vector3())
        camera.lookAt(head.x * .62, head.y, head.z * .62)
      }
      shapes.place({ key: name + j, asset: name, at: root.position, scale: 1, facing: root.rotation.y,
        clip, clipTime: t, length: null, tint: 'none' }, a, camera.position, v.study !== 'leader' || animal === 'apex', v.study === 'leader' ? v.action : null)
      root.traverse(o => {
        if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshBasicMaterial)) return
        silhouettes.add(o.material)
        o.frustumCulled = v.study === 'leader' && i % 2 === 0
        if (!o.frustumCulled) {
          revised.color.copy(o.material.color)
          revised.opacity = o.material.opacity
          o.material = revised
        }
      })
      if (v.study === 'leader') continue
      const gaze = watcherGaze(name as 'animal.velociraptor' | 'animal.dilophosaurus', root, camera.position, i / 8)
      if (gaze) eyes.push(gaze)
    }
    pairs.set(eyes)
    light.frame([], [], camera.position, 8 + t, [])
    print.render(scene, camera)
    ctx.drawImage(renderer.domElement, i * 320, 0)
  }
  revised.dispose()
  for (const m of silhouettes) m.dispose()
  for (const a of owned) a.dispose()
  light.dispose()
  return page.toDataURL()
}

window.turnStrip = strip
declare global { interface Window { turnStrip: typeof strip } }
