import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { checkpointEye, mapShelter, lookStock, saveBeats, stageSave, worldLights } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createHeldOverWorld } from '../../game/fp/held.ts'
import { farShapes } from '../../game/fp/actors.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createNightLight } from '../../game/scene/night.ts'
import { gateOf, islandNight } from '../../assets/looks/brochure/island-night/index.ts'
import { views, gates, route } from './views.ts'
import { paper, margin } from './paper.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
const w = 320, h = P.rows
print.fit(w, h)
const light = createNightLight(print.viewport, [])
const camera = new T.PerspectiveCamera(P.fovDegrees, w / h, P.near, P.far)
const sky = lookStock('breach').atmosphere()
const shapes = farShapes()
const { smoothstep } = T.MathUtils

// In the booth's frame. Walk out facing +Z, past the left jamb, turn
// across the apron, then crouch on the near side of the sill.
function approach(t: number) {
  const walk = smoothstep(t, -.15, 1.8)
  const turn = smoothstep(t, .03, 1.64)
  const crouch = smoothstep(t, 1.36, 2)
  const step = Math.sin(2 * Math.PI * t / .47) * (1 - crouch)
  camera.position.set(-4 + 4.26 * walk, 1.65 + .027 * step - .805 * crouch,
    1.38 + 1.06 * Math.sin(Math.PI * walk))
  camera.rotation.set(-.14 * (1 - crouch), -Math.PI * (1 - turn), 0, 'YXZ')
}

async function photograph(name: string) {
  const { columns, rows, pair } = views[name]!
  const sheet = document.createElement('canvas')
  sheet.width = columns * w
  sheet.height = rows.length * h
  const ctx = sheet.getContext('2d')!
  const costs = []
  const scene = new T.Scene(), eye = new T.Group()
  camera.clear()
  camera.add(eye)
  scene.add(camera, sky)
  camera.rotation.set(0, 0, 0)
  const owned: AssetInstance[] = []
  const held = createHeldOverWorld()
  function put(asset: AssetName, x = 0, z = 0, variant = 0, y = 0) {
    const a = getAsset(asset, assetSpec(asset).size, variant, 'breach')
    a.root.position.set(x, y, z)
    scene.add(a.root)
    owned.push(a)
    return a
  }
  function mount(a: AssetInstance, asset: AssetName) {
    eye.add(a.root)
    a.root.position.set(0, 0, 0)
    if (asset !== 'fp.map') light.apply(a.root, asset)
    held.over(a.root)
  }
  let frame: (i: number) => number
  if (pair) {
    const { hunter, clip } = pair
    const { meet, down } = saveBeats[clip]
    const man = put('person.detail', 0, 0, 12), animal = put(hunter), stain = put('prop.fall')
    for (const x of [-24, 0, 24]) for (const z of [-24, 0, 24]) {
      put('ground.park', x, z, 0, -.03)
      if (!x) put('ground.path', x, z, 5)
    }
    const stage = (s: number) => stageSave(man, animal, hunter, clip, new T.Vector3(), 0, s, false, stain)
    stage(meet)
    const { x, z } = man.root.position.clone()
    frame = i => {
      const j = i % columns, row = Math.floor(i / columns)
      const d = [4, 8, 16][row % 3]!
      const side = row >= 3
      camera.position.set(x - (side ? d : 0), 1.65, z + (side ? 0 : d))
      camera.lookAt(x + (side ? 0 : .52), 1.01, z - (side ? .45 : 0))
      const after = [0, .15, .58, down - meet][j - 8] ?? 0
      stage(meet + after)
      if (j < 8) {
        const loop = clip.replace('save', 'struggle')
        for (const a of [man, animal]) a.setPose(loop, .15 * j)
      }
      shapes.place({ key: hunter, asset: hunter, at: animal.root.position, facing: animal.root.rotation.y,
        scale: 1, clip, clipTime: meet + after, length: null, tint: 'none' }, animal, camera.position, true)
      return Math.min(j, 8) * .15 + after
    }
  } else if (name === 'gates') {
    const pens = gates.map(([species, gate]) => {
      const a = islandNight('pen', { species, gate })
      owned.push(a)
      scene.add(a.root)
      return a
    })
    frame = i => {
      const row = Math.floor(i / columns), j = i % columns
      const [species, gate] = gates[row]!
      const [x, , z] = gateOf(species, gate)
      pens.forEach((a, k) => { a.root.visible = row === k })
      pens[row]!.setPose(j === 2 ? 'in' : 'closed', 0)
      const side = x + 26 <= z ? 1 : -1
      camera.position.set(x + (j === 0 ? 7 * side : 0), 1.65, z + [19, 8, 4.1][j]!)
      camera.lookAt(x + (j === 0 ? 8 * side : 0), j === 0 ? 3.5 : 2.3, z)
      return 0
    }
  } else if (name === 'shelter') {
    for (const z of [0, 24, 48]) put('ground.park', 0, z, 0, -.025)
    const doors = [0, mapShelter].map(v => put('building.strongpoint', 0, 0, v))
    frame = i => {
      doors.forEach((a, j) => {
        a.root.visible = j === Math.floor(i / columns)
        a.setPose('closed', 0)
      })
      camera.position.set(0, 1.65, 10 + [8, 20, 30][i % columns]!)
      camera.lookAt(0, 4, 10)
      return 0
    }
  } else {
    put('ground.park', 0, 0, 0, -.025)
    const map = put('fp.map', 0, 0, 1)
    const picture = paper(renderer, map)
    if (name === 'post') {
      put('opening.tunnel', -4, -13.5)
      put('opening.door', -4, -1.5).setPose('open', 0)
      put('station.checkpoint')
      put('ground.path', -4, 10.5, 5)
      put('plant.areca', 4, -2.8)
      put('plant.heliconia', 3.1, -1)
      const hands = put('fp.hands', 0, 0, 4), pistol = put('fp.pistol')
      mount(hands, 'fp.hands')
      pistol.root.position.set(...checkpointEye('takePistol', 0))
      pistol.setPose('takePistol', 0)
      map.root.position.set(...checkpointEye('takeMap', 0))
      map.setPose('takeMap', 0)
      frame = i => {
        const t = route[i]!
        picture('post', t)
        if (t < 2) {
          approach(t)
          hands.setPose('approach', t)
        } else {
          const take = t >= 3.5, s = t - (take ? 3.5 : 2)
          const clip = take ? 'takeMap' : 'takePistol'
          camera.rotation.set(0, 0, 0)
          camera.position.set(...checkpointEye(clip, s))
          if (pistol.root.parent !== eye) mount(pistol, 'fp.pistol')
          if (take) {
            if (map.root.parent !== eye) mount(map, 'fp.map')
            map.setPose(clip, s)
          }
          for (const a of [pistol, hands]) {
            if (take && s >= .23) a.setPose('lower', Math.min(.3, s - .23))
            else a.setPose(clip, s)
          }
        }
        return t
      }
    } else {
      camera.position.set(0, 1.65, 0)
      for (const z of [0, -24]) put('ground.path', 0, z, 5)
      for (const x of [-6, 6]) {
        put('prop.lamp', x, -10).setPose('on', 0)
        put('plant.areca', x * 1.6, -13, 3)
        put('plant.heliconia', x * 1.1, -9, 1)
      }
      put('station.security', -1, -20, 106).setPose('staffed', 0)
      mount(map, 'fp.map')
      map.setPose('idle', .5)
      frame = i => { picture(name, i); return 0 }
    }
  }
  for (let i = 0; i < columns * rows.length; i++) {
    const t = frame(i)
    light.frame([], [], camera.position, 8 + t, owned.flatMap(a => a.root.visible ? worldLights(a.root) : []))
    print.render(scene, camera)
    const { triangles, calls } = print.cost
    costs.push({ triangles, calls })
    ctx.drawImage(renderer.domElement, (i % columns) * w, Math.floor(i / columns) * h)
  }
  if (name === 'margin') await margin(ctx)
  for (const a of owned) a.dispose()
  held.dispose()
  return { data: sheet.toDataURL(), costs }
}
window.postScene = photograph
declare global { interface Window { postScene: typeof photograph } }
