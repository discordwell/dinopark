import * as T from 'three'
import { assetSpec, type AssetName, type ClipName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { getAsset } from '../../assets/registry.ts'
import { nearestSurface } from '../../assets/looks/brochure/save-distance.ts'
import { stageSave, saveFlash, backAwayMetres, animalGaze, farAnimal, eyePairs, lookStock, watcherGaze, type Gaze } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createNightLight } from '../../game/scene/night.ts'
import { farShapes } from '../../game/fp/actors.ts'
import { turnFrames, backFrames, shotTimes, hitTimes, type View } from './views.ts'
import { nightBrowse } from '../../assets/looks/brochure/herbivores.ts'

// Edited by actors, R186 (2), 2026-12-20: this page photographs the night browse, which a played night never draws.
nightBrowse.on = true

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
print.fit(320, P.rows)
const camera = new T.PerspectiveCamera(P.fovDegrees, 16 / 9, P.near, P.far)
const sky = lookStock('breach').atmosphere()
const pairs = eyePairs(print.viewport, print.depth)
print.over.add(pairs.object)
const shapes = farShapes()
const light = createNightLight(print.viewport, [])

function strip(v: View) {
  const scene = new T.Scene()
  scene.add(sky)
  const owned: AssetInstance[] = []
  const materials = new Set<T.Material>()
  function put(name: AssetName, x = 0, z = 0, variant = 0, y = 0) {
    const a = getAsset(name, assetSpec(name).size, variant, 'breach')
    a.root.position.set(x, y, z)
    scene.add(a.root)
    owned.push(a)
    return a
  }
  for (const x of [-24, 0, 24]) for (const z of [-24, 0, 24]) {
    put('ground.park', x, z, 0, -.03)
    if (!x) put('ground.path', 0, z, 5)
  }
  const { d, animal } = v
  const name = `animal.${animal}` as const
  const small = animal === 'velociraptor'
  const actors = [put(name)]
  if (v.study === 'herd' || v.study === 'hit') actors.push(put(v.study === 'herd' ? `animal.${v.grazer}` : name))
  const save = v.study === 'saveSide' && { man: put('person.detail', 0, 0, 12), flash: put('fx.muzzle'), stain: put('prop.fall') }
  const far = actors.map((_, j) => farAnimal(j && v.study === 'herd' ? `animal.${v.grazer}` : name))
  const distances: number[] = []
  const page = document.createElement('canvas')
  const count = save ? shotTimes.length : v.study === 'backAway' ? backFrames.length : 8
  page.width = 320 * count
  page.height = P.rows
  const ctx = page.getContext('2d')!
  camera.position.set(0, 1.65, d)
  camera.lookAt(0, v.study === 'herd' ? 1.95 : animal === 'apex' ? 3.6 : small || v.study === 'hit' ? 1.06 : 1.65, 0)
  if (save) camera.rotation.set(-.095, 0, 0)
  // At arm’s length under the big jaw look up, holding a fixed view
  // throughout the gesture. Never alter the range, FOV or eye height.
  if (v.study === 'gesture' && animal === 'apex' && d === 6) {
    const across = v.action === 'circleCall' ? (v.left ? 1 : -1) : v.action === 'walk' ? 1 : 0
    camera.rotation.set(across ? .49 : .77, -.53 * across, 0, 'YXZ')
  }
  for (let i = 0; i < count; i++) {
    const eyes: Gaze[] = []
    let t = 0
    for (const [j, a] of actors.entries()) {
      const { root } = a
      root.scale.setScalar(1)
      const data = root.userData
      data.packFocus = true
      const side = (j === 0) === v.left ? -1 : 1
      const grazer = v.study === 'herd' && j === 1
      const asset = grazer ? `animal.${v.grazer}` as const : name
      let clip: ClipName = 'walk'
      let angle = 0, yaw = 0
      if (v.study === 'herd') {
        const walking = i >= 4
        const long = v.grazer === 'diplodocus'
        const space = long ? (d === 15 ? grazer ? 2.35 : 5.7 : 8.55) : animal === 'apex' ? 5.1 : 3.8
        angle = side * Math.asin(space / d)
        if (walking) {
          // Match four phases on the same range marks, like the night-turns studies.
          t = (.06 + (i - 4) / 4) * a.clipLength('walk')
          yaw = Math.PI / 2
        } else {
          clip = 'idle'
          t = .17 + .31 * i
          yaw = small ? 0 : animal === 'apex' ? 1.31 : .74
        }
        if (long && grazer && d === 15) yaw = .67
        if (long && !grazer && d === 15 && animal === 'apex') yaw = .43
        yaw *= side
      } else if (v.study === 'gesture') {
        clip = v.action
        t = a.clipLength(clip) * i / 8
        if (clip === 'turnCall') {
          t = turnFrames[i]! / 30
          data.callYaw = side * 1.46
        } else if (clip === 'circleCall') {
          data.packSide = side
          yaw = -side * Math.PI / 2
          angle = -side * (t - .525) * 2 / d
        } else if (clip === 'walk') yaw = .91
        else if (clip === 'watch') data.packFocus = false
      } else if (v.study === 'backAway') {
        data.packSide = side
        clip = 'backAway'
        t = backFrames[i]! / 30
      } else if (v.study === 'saveSide') {
        if (save && name !== 'animal.apex') {
          t = shotTimes[i]!
          stageSave(save.man, a, name, 'saveSide', new T.Vector3(), 0, t, false, save.stain)
          distances.push(nearestSurface(root, camera.position))
        }
        continue
      } else {
        const hurt = j === 0
        data.woundSide = hurt ? (v.d === 24 ? 1 : -1) : 0
        const elapsed = hitTimes[i]!
        const since = Math.max(0, elapsed - 14 / 30)
        const speed = small ? 5.25 : 4.5
        const travel = Math.min(since, .89) * speed + Math.max(0, since - .89) * 1.5
        angle = side * Math.asin((small ? 2.45 : 3.7) / d) + (travel - 3) / d
        yaw = Math.PI / 2
        if (hurt && !since) {
          clip = 'knockdown'
          yaw = 0
          t = elapsed
        } else {
          const fast = since <= .89
          clip = hurt ? fast ? 'limpRun' : 'limp' : fast ? 'run' : 'walk'
          t = fast ? travel / (hurt ? speed : small ? 7 : 6) : (travel - speed * .89) / (hurt ? 1.5 : small ? 7 : 6)
          data.travelYaw = -yaw
        }
      }
      root.position.set(d * Math.sin(angle), 0, d * (1 - Math.cos(angle)))
      if (clip === 'backAway' && name !== 'animal.apex') root.position.z -= backAwayMetres(name, t)
      root.rotation.y = yaw - angle
      a.setPose(clip, t)
      shapes.place({ key: asset + j, asset, at: root.position, scale: 1, facing: root.rotation.y,
        clip, clipTime: t, length: null, tint: 'none' }, a, camera.position, true)
      root.traverse(o => {
        if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshBasicMaterial)) return
        materials.add(o.material)
        o.frustumCulled = false
        far[j]!.color.copy(o.material.color)
        far[j]!.opacity = o.material.opacity
        o.material = far[j]!
      })
      if (grazer || clip === 'knockdown') continue
      const gaze = name === 'animal.apex'
        ? (v.study === 'gesture' ? root.getObjectByName('skull')!.getWorldDirection(new T.Vector3()).z > .55 : Math.abs(yaw) < .95) ? animalGaze(name, root, false) : null
        : watcherGaze(name, root, camera.position, t)
      if (gaze) eyes.push(gaze)
    }
    pairs.set(eyes)
    const flash = save ? saveFlash(save.man, save.flash, t === 0 || t === .53) : []
    light.frame([], [], camera.position, 8 + t, flash)
    print.render(scene, camera)
    ctx.drawImage(renderer.domElement, i * 320, 0)
  }
  for (const m of [...far, ...materials]) m.dispose()
  for (const a of owned) a.dispose()
  return { data: page.toDataURL(), distances }
}

window.readStrip = strip
declare global { interface Window { readStrip: typeof strip } }
