import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import {
  lookStock,
  nightDefaults,
  poseShadow,
  batchPack,
  worldLights,
  type Light,
} from '../../assets/looks/brochure/index.ts'
import { detailStatus } from '../../assets/looks/brochure/ui/detail.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import {
  stageHit,
  breachChart,
  stageGrab,
  stageBite,
  animalGaze,
  eyePairs,
  approachFace,
  type Gaze,
} from '../../assets/looks/brochure/index.ts'
import { EYES, NIGHT_PRINT as P } from '../../core/data/look.ts'
import { FODDER, HUNTER_SIGHT, LARGE, REACH, TRUCE } from '../../core/data/animals.ts'
import { COMPANION, PLAYER } from '../../core/data/breach.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { biteOf } from '../../core/data/opening.ts'
import { opening } from './opening.ts'
import { dome, bite, detail, others, type Subject } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
print.fit(960, 540)
const shop = lookStock('breach')
const sky = shop.atmosphere()
const glints = eyePairs(print.viewport, print.depth)
print.over.add(glints.object)
const pi = Math.PI
const output = document.createElement('canvas')
output.width = 320
output.height = 180
const ctx = output.getContext('2d')!
async function roster() {
  const states = ['dead', 'injured', 'withYou', 'waiting', 'culled', 'withYou'] as const
  const row = detailStatus(states.map((state, member) => ({ member, state })))
  ctx.fillStyle = '#010a0f'
  ctx.fillRect(4, 4, 117, 31)
  ctx.font = 'bold 9px monospace'
  ctx.fillStyle = '#f6efd8'
  ctx.fillText(row.label, 7, 13)
  for (let k = 0; k < 6; k++) {
    const image = new Image()
    image.src = 'data:image/svg+xml,' + encodeURIComponent(row.faces[k]!)
    await image.decode()
    ctx.drawImage(image, 6 + k * 19, 16, 17, 17)
  }
}
export async function shoot(id: Subject, i: number) {
  const camera = new T.PerspectiveCamera(P.fovDegrees, 16 / 9, P.near, P.far)
  const scene = new T.Scene()
  scene.add(camera, sky)
  const lamps: Light[] = []
  const points: Gaze[] = []
  const owned: { dispose(): void }[] = []
  function put(name: AssetName, x = 0, z = 0, clip = '', t = 0, yaw = 0, y = 0, v = 0) {
    const a = getAsset(name, assetSpec(name).size, v, 'breach')
    a.root.position.set(x, y, z)
    a.root.rotation.y = yaw
    if (clip) a.setPose(clip, t)
    if (name.startsWith('fp.')) camera.add(a.root)
    else scene.add(a.root)
    owned.push(a)
    return a
  }
  let clock = 1.14
  function walk() {
    put('ground.park')
    put('ground.path', 0, 0, '', 0, 0, 0.01, 5).root.scale.set(0.36, 1, 3)
  }
  function lamp(x: number, z: number) {
    lamps.push(...worldLights(put('prop.lamp', x, z, 'on', 0, x > 0 ? -pi / 2 : pi / 2).root))
  }
  shop.setLights({ ...nightDefaults, print: true, viewport: [320, 180] })
  if (id === 'dome' || id === 'bite' || id === 'breakers') {
    clock = id === 'breakers' ? (i % 2 ? 3.98 : 3.7) : (id === 'dome' ? dome : bite)[i]!
    const frame = opening(id !== 'dome', clock)
    const { at, pitch, yaw } = frame.camera
    camera.position.set(at.x, at.y, at.z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    put('ground.park', at.x, at.z)
    if (id !== 'dome') put('ground.path', at.x, at.z + 11, '', 0, 0, 0.01, 5)
    const members = new Map<string, ReturnType<typeof put>>()
    for (const e of frame.set) {
      if (id === 'breakers' && (e.key === 'opening:large' || e.key === 'opening:small')) continue
      const a = put(e.asset, e.at.x, e.at.z, e.clip ?? '', e.clipTime, e.facing, e.at.y, e.variant)
      a.root.scale.setScalar(e.scale)
      members.set(e.key, a)
      if (e.asset === 'bunker.console') lamps.push(...worldLights(a.root))
    }
    for (const l of frame.lamps)
      if (!l.key.startsWith('lamp:opening:pair')) lamps.push([l.at.x, P.lampHeight, l.at.z, P.power.walkLamp])
    if (id === 'dome') {
      const shell = members.get('opening:dome')!
      breachChart(shell, frame.level)
      const guard = frame.set.find((e) => e.key.startsWith('opening:member:'))!
      stageGrab(
        shell,
        members.get(guard.key)!,
        members.get('opening:claw'),
        clock,
        frame.set.find((e) => e.asset === 'opening.claw')?.clipTime,
      )
    }
    if (id !== 'dome') {
      const large = id === 'breakers' ? others[Math.floor(i / 2)]! : frame.level.opening.pair.large
      const small = biteOf(large)
      const mark = { x: at.x, y: 0, z: at.z + (small === 'compy' ? 5.6 : 10) }
      const predator =
        members.get('opening:large') ?? put(large === 'tyrannosaurus' ? 'animal.apex' : `animal.${large}`)
      const prey = members.get('opening:small') ?? put(small === 'compy' ? 'animal.compy' : 'animal.gallimimus')
      const eyes = stageBite(large, predator, prey, mark, pi, clock)
      if (eyes) points.push(eyes)
      lamp(mark.x + 3.2, mark.z + 1.35)
    }
  } else if (id === 'detail' || id === 'roster' || id === 'tracks') {
    walk()
    if (id === 'tracks') lamp(i === 2 ? -3.57 : 2.25, i === 2 ? 1.8 : 1.01)
    else lamp(-2, 1.8)
    camera.position.set(0, PLAYER.eyeHeight, 3.5)
    if (id === 'tracks') {
      camera.position.set(
        i === 2 ? 2.19 : i === 3 ? 1.86 : 0.33,
        PLAYER.eyeHeight,
        i === 2 ? 5.8 : i === 1 ? 4.57 : 3.91,
      )
      camera.lookAt(0, i === 2 ? 1.36 : 0, i === 1 ? 1.56 : 0)
      put('prop.spoor', 0, 0, '', 0, 0, 0.031, i)
    } else if (id === 'roster') {
      camera.position.z = 1.63
      camera.lookAt(0, 1.28, 0)
      put('person.detail', 0, 0, 'wait', 0.23, -0.13, 0, i)
    } else if (id === 'detail') {
      clock = detail[i]!
      camera.lookAt(0, i === 5 ? 0.46 : 1.1, 0)
      put('fp.hands', 0, 0, 'walk', 0)
      const attacker = i < 5 ? put('animal.velociraptor', 1.64, -0.31, 'leap', 0, -0.93) : undefined
      stageHit(put('person.detail'), { x: 0, y: 0, z: 0 }, 0, clock, attacker)
    }
  } else {
    const k = i % 3,
      row = Math.floor(i / 3)
    const name = `animal.${id}` as const
    const pack = id === 'compy' || id === 'velociraptor' || id === 'dilophosaurus'
    const bird = id === 'gallimimus'
    const tail = id === 'stegosaurus'
    const giant = id === 'diplodocus'
    const wind =
      pack || bird ? FODDER.stalkMetres : tail ? LARGE.tailSwingCells * CELL_WORLD_METRES : TRUCE.blunderMetres
    const hit = pack ? REACH.fodderMetres : bird ? 10 : giant || tail ? wind : REACH.largeMetres
    const range =
      row === 4
        ? k === 2
          ? HUNTER_SIGHT.litMetres
          : HUNTER_SIGHT.darkMetres * HUNTER_SIGHT.crouchShare
        : row === 5
          ? pack || bird
            ? FODDER.stalkMetres
            : TRUCE.blunderMetres
          : [HUNTER_SIGHT.darkMetres, COMPANION.shadowMetres, wind, hit][row]!
    const danger = row === 2 || row === 3
    const clip = !danger
      ? 'warn'
      : bird
        ? 'run'
        : tail || giant
          ? 'attack'
          : pack
            ? row === 2
              ? 'attack'
              : 'leap'
            : id === 'apex'
              ? 'run'
              : row === 2
                ? 'roar'
                : 'charge'
    const t = !danger
      ? 1.14
      : giant || tail
        ? row === 2
          ? 0.3
          : giant
            ? 0.57
            : 0.04
        : pack
          ? row === 2
            ? 0.1
            : 0.2
          : 0.33
    camera.position.set(0, PLAYER.eyeHeight, range)
    camera.lookAt(
      0,
      id === 'compy'
        ? row === 3
          ? 1.04
          : 0.38
        : giant && danger
          ? 2.6
          : id === 'apex'
            ? danger
              ? 1.92
              : 2.9
            : 1.65,
      0,
    )
    if (i === 13) {
      walk()
      lamps.push(...worldLights(put('prop.flare', -1.18, 2.84, 'burn', clock, 0, 0.011).root))
      put('fx.flare-glow', -1.18, 2.84, 'burn', clock, 0, 3)
    } else if (k === 1 || i === 12) {
      walk()
      const x = tail ? -0.9 : bird ? 3.89 : giant ? -2.2 : id === 'compy' ? 1.08 : 1.55
      const z = tail ? -1.4 : bird || id === 'compy' ? -0.14 : Math.min(range - 1, EYES.assets[name].warn[2] + 1.4)
      lamp(x, z)
    } else {
      shop.setLights({
        eye: 0,
        ambient: 0,
        lambert: 0,
        fog: { bank: k === 0 ? 0.43 : 0, sharpness: 3 },
        mist: { strength: 0 },
      })
    }
    const actors = (id === 'compy' || bird ? [-1, 0, 1] : [0])
      .map((side) => {
        const heading = (side * (bird && danger ? 26 : COMPANION.fanDegrees) * pi) / 180
        if (i === 14) {
          const remote = new T.Group()
          remote.position.set(Math.sin(heading) * range, 0, range * (1 - Math.cos(heading)))
          remote.rotation.y = -heading
          points.push(animalGaze(name, remote))
          return null
        }
        const a = put(
          name,
          Math.sin(heading) * range,
          range * (1 - Math.cos(heading)),
          clip,
          t + (bird && danger ? side * 0.12 : 0),
          -heading + (bird && danger ? (row === 2 ? 2.09 : 2.36) : 0),
        )
        if (row === 1) poseShadow(a, t, 0.18, 1)
        if (row >= 2) approachFace(a, name, range)
        points.push(animalGaze(name, a.root, !bird || !danger))
        return a
      })
      .filter((a) => a !== null)
    if (actors.length > 1) {
      for (const a of actors) scene.remove(a.root)
      const pack = batchPack(actors)
      owned.push(pack)
      scene.add(pack.root)
    }
  }
  glints.set(points)
  shop.setLights({ lamps, time: clock })
  print.render(scene, camera)
  const cost = [
    print.cost.triangles + renderer.info.render.triangles + 1,
    print.cost.calls + renderer.info.render.calls + 1,
  ]
  ctx.drawImage(renderer.domElement, 0, 0)
  if (id === 'detail' && i >= 2 && i !== 5) await roster()
  owned.forEach((a) => a.dispose())
  return { data: output.toDataURL(), cost }
}
