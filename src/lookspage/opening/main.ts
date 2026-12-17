import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, worldLights, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { OPENING, OPENING_PLAN as plan } from '../../core/data/opening.ts'
import { SET } from '../../core/view/opening.ts'
import { createNightLight } from '../../game/scene/night.ts'
import { names, views } from './views.ts'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'scene-cut'
if (!views.includes(view)) throw Error('Unknown view')
const group = view === 'set-builder',
  pair = view === 'set-pair'
const subject = names.find((n) => view.startsWith(n + '-')) ?? 'opening.claw'
const PI = Math.PI
type Point = [number, number, number]
const times: Record<string, number> = {
  'scene-cut': 0.32,
  'scene-tear': 1.393,
  'scene-grab': 1.612,
  'opening.claw-breach': 1.64,
  'set-pair': 1.63,
  'scene-door': 0.5,
  'scene-run': 0.32,
  'fp.flare-breach': 0.24,
}

function picture(look: Look) {
  const night = look === 'breach',
    shop = lookStock(look)
  const renderer = new T.WebGLRenderer({ antialias: !night, stencil: !night, preserveDrawingBuffer: true })
  const canvas = renderer.domElement
  if (night) canvas.className = 'night'
  document.body.append(canvas)
  const scene = new T.Scene()
  const buffer = new T.Vector2()
  const lighting = night ? createNightLight(buffer, []) : null
  if (night) scene.add(shop.atmosphere())
  const main = new T.PerspectiveCamera(pair ? 68 : 52, 16 / 9, 0.09, 34)
  scene.add(main)
  function cameraAt(x: number, z: number, target: Point) {
    main.position.set(x, 1.64, z)
    main.lookAt(...target)
  }
  const spawn = plan.spawn
  const encounter =
    night && (pair || ['scene-cut', 'scene-tear', 'scene-grab', 'opening.claw-breach'].includes(view))
  if (encounter)
    cameraAt(
      spawn.u,
      -spawn.v,
      view === 'scene-tear'
        ? [0.21, 2.536, -39]
        : pair || view === 'opening.claw-breach'
          ? [0.66, 1.785, -37.44]
          : [0, 1.64, -39],
    )
  else if (view === 'opening.dome-breach') cameraAt(-1.86, -32.13, [0.45, 2.6, -38.54])
  else if (view === 'scene-tunnel') cameraAt(0.1, -34.72, [0, 1.47, -24])
  else if (view === 'scene-run') cameraAt(0.22, -11, [0, 1.43, -20])
  else if (subject === 'opening.tunnel') cameraAt(0.18, -18.97, [-0.33, 1.61, -8])
  else if (view === 'scene-door') cameraAt(0, SET.doorEyeMetres, [0, 1.64, 0])
  else if (subject === 'opening.door') cameraAt(0.06, 4.17, [0, 1.44, 0])
  else if (view === 'scene-map') cameraAt(0.06, 2.36, [1.32, 0.19, 1.11])
  else if (subject === 'opening.map') cameraAt(0.945, 1.46, [1.4, 0.04, 1.2])
  else if (subject === 'fp.hands') cameraAt(0.19, -4.72, [0, 1.38, 0])
  else cameraAt(1, 2, [-3, 1.32, 16])

  const still: { asset: AssetInstance; key: string }[] = [],
    movers: AssetInstance[] = []
  const make = (name: AssetName, variant = 0) => {
    const a = getAsset(name, assetSpec(name).size, variant, look)
    lighting?.apply(a.root, name)
    return a
  }
  function put(
    name: AssetName,
    x: number,
    z: number,
    y = 0,
    yaw = 0,
    clip = '',
    t = 0,
    variant = 0,
    scale = 1,
  ) {
    const a = make(name, variant)
    a.root.position.set(x, y, z)
    a.root.rotation.y = yaw
    a.root.scale.setScalar(scale)
    if (night || name.startsWith('opening.') || name.startsWith('fp.') || name === 'animal.apex') {
      scene.add(a.root)
      movers.push(a)
    } else still.push({ asset: a, key: name === 'person.guest' ? name : name + '/' + variant + '/' + clip })
    if (clip) a.setPose(clip, t)
    return a
  }
  function held(name: AssetName, clip: string, t: number) {
    const a = make(name)
    main.add(a.root)
    a.setPose(clip, t)
    return a
  }
  function path(x: number, z: number, mask: number) {
    put('ground.path', x, z, 0.021, 0, '', 0, mask)
  }
  put('ground.park', 0, 0)
  const dome = put('opening.dome', 0, -SET.domeCentre, 0, 0, 'idle')
  const tunnel = put('opening.tunnel', 0, -SET.tunnelMiddle)
  const door = put('opening.door', 0, 0, 0, 0, 'closed', 3)
  if (night && subject !== 'fp.map') put('opening.map', plan.map.u, -plan.map.v, 0, 0.4)
  const pose: ((t: number) => void)[] = []
  const lamps = [dome, tunnel, door].flatMap(a => worldLights(a.root))

  if (night) {
    const desk = put('bunker.console', 0, -SET.console.v, 0, 0, 'idle')
    // The original exposure uses only the seven stage lamps. Check the browser-only desk separately.
    if (worldLights(desk.root).length !== 1) throw Error('Missing screen light')
    path(0, 12, 5)
    path(0, 36, 5)
    for (const s of [-1, 1]) {
      put('plant.areca', s * 6, 8, 0, s)
      put('plant.heliconia', s * 4.67, 5.5, 0, 0.5)
      put('plant.sea-almond', s * 8, 14)
      put('prop.lamp', s * 5.4, 12, 0, 0, 'dead')
    }
    const hands = held('fp.hands', 'walk', 0)
    const domeShot = view === 'opening.dome-breach'
    dome.setPose(domeShot || encounter ? 'idle' : 'breached', 0)
    if (
      encounter ||
      view === 'scene-run' ||
      view === 'scene-tunnel' ||
      subject === 'opening.tunnel' ||
      subject === 'fp.hands'
    )
      door.setPose('open', 0)
    if (encounter) {
      const man = put('person.detail', SET.memberStage.u, -SET.memberStage.v, 0, 0, 'idle', 0, 0)
      const claw = put('opening.claw', 0, -plan.hole.v)
      // Exactly the game's cubic lift and linear sweep. Only the
      // horizontal end point moves to the member's mark in the frame.
      pose.push((t) => {
        const sweep = (t - OPENING.clawSeconds) / OPENING.clawSweepSeconds
        const close = sweep >= OPENING.grabShare
        const reach = T.MathUtils.clamp(
          close ? (1 - sweep) / (1 - OPENING.grabShare) : sweep / OPENING.grabShare,
          0,
          1,
        )
        const mark = SET.memberStage
        const angle = Math.atan2(mark.u - plan.hole.u, plan.hole.v - mark.v)
        dome.setPose(sweep >= 0 ? 'breached' : 'idle', 0)
        claw.root.visible = sweep >= 0 && sweep < 1
        claw.root.position.set(
          mark.u * reach,
          T.MathUtils.lerp(SET.tearHeight, SET.gripHeight, reach ** 3),
          -T.MathUtils.lerp(plan.hole.v, mark.v, reach),
        )
        claw.root.rotation.y = angle
        claw.setPose('attack', sweep)
        man.root.visible = sweep < 1
        man.root.position.set(mark.u, 0, -mark.v)
        if (close) {
          man.root.position.copy(claw.root.position)
          man.root.position.y = Math.max(0, man.root.position.y - SET.hangBelow)
        }
        man.root.rotation.y = PI + (sweep >= 0 ? angle : 0)
        man.setPose(close ? 'run' : sweep >= 0 ? 'aim' : 'idle', t)
      })
    }
    if (view === 'scene-door' || view === 'scene-run' || subject === 'opening.door') {
      const chase = view === 'scene-run'
      const raptor = put(
        'animal.velociraptor',
        0,
        chase ? -19 : view === 'scene-door' ? -2.46 : -1.405,
        0,
        0,
        chase ? 'run' : 'attack',
        0.127,
      )
      if (chase)
        pose.push((t) => {
          hands.setPose('run', t)
          raptor.setPose('run', t)
        })
      if (view === 'scene-door')
        pose.push((t) => {
          door.setPose('closed', t)
          hands.setPose('interact', t * OPENING.doorShutSeconds)
        })
    }
    if (subject === 'fp.map') {
      const map = held('fp.map', 'idle', 1)
      // Exercise the game's replaceable print slot with blank cream paper.
      const face = map.root.getObjectByName('face') as T.Mesh
      face.material = new T.MeshBasicMaterial({ color: 0xfff5d5, toneMapped: false })
      hands.setPose('interact', 0.6)
      pose.push((t) => map.setPose('idle', t))
    }
    if (subject === 'fp.rifle' || subject === 'fp.flare') {
      const gun = subject === 'fp.rifle'
      const clip = params.get('clip') ?? (gun ? 'walk' : 'burn')
      const tool = held(subject, clip, 0)
      pose.push((t) => {
        tool.setPose(clip, t)
        hands.setPose(clip === 'burn' ? 'idle' : clip, t)
      })
    }
    if (subject === 'fp.hands') pose.push((t) => hands.setPose(params.get('clip') ?? 'idle', t))
  }

  // The brochure's 103 m park and its 184 m field. Show the small tools
  // life size by the staff entry, with a second camera for print detail.
  const closeUp = !night && !pair && !group
  const display = new T.Scene()
  const detail = new T.PerspectiveCamera(52, 1.6, 0.09, 34)
  display.add(detail)
  display.background = new T.Color('#68c7c4')
  renderer.setClearColor(night ? 0x000000 : 0xa0e4f0)
  function exhibit(name: AssetName, x: number, z: number) {
    const mounted = name.startsWith('fp.')
    const clip = name === 'opening.claw' ? 'attack' : mounted ? 'idle' : ''
    const a = put(name, x, z, 0, 0, clip, 1.14)
    const box = new T.Box3().setFromObject(a.root, true)
    const c = box.getCenter(new T.Vector3())
    a.root.position.add(new T.Vector3(x - c.x, 0.086 - box.min.y, z - c.z))
    return a
  }
  if (!night) {
    for (let i = -2; i <= 2; i++) path(24 * i, 12, i === 0 ? 15 : Math.abs(i) === 1 ? 15 : i === -2 ? 3 : 9)
    for (const s of [-1, 1]) {
      for (const z of [-36, -12, 36]) path(s * 24, z, z === 36 ? (s === -1 ? 3 : 9) : 5)
      path(s * 48, -12, 5)
      path(s * 48, -36, 5)
      path(s * 48, -60, s === 1 ? 12 : 6)
      path(s * 24, -60, 14)
      for (const z of [-36, -12, 12, 36]) put('prop.lamp', s * 18.5, z, 0, PI / 4, 'on')
      put('prop.lamp', s * (pair || subject === 'opening.claw' ? 15.91 : 7.86), 6.37, 0, PI / 4, 'on')
    }
    path(0, -60, 10)
    path(0, 36, 11)
    put('building.visitor-center', -72, 0, 0, PI / 2, '', 0, 0, 1.5)
    put('station.security', 0, 23.65, 0, 0, '', 0, 0, 1.26)
    const garden = (x: number, z: number, i: number) => {
      put(i % 3 ? 'plant.areca' : 'plant.sea-almond', x, z, 0, i * 0.91, '', 0, i % 4, 0.84 + (i % 5) * 0.073)
      put('plant.rosette', x - 0.8, z + 0.41, 0, i, '', 0, i % 3)
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 12; i++) garden(s * (11.5 + 3 * Math.sin(4 * i)), i * 4.36 - 43, i + 1)
      for (let i = 0; i < 9; i++) garden(s * (32 + 6.9 * Math.cos(i * 2.4)), i * 4.32 - 25, i)
      for (let i = 0; i < 5; i++) {
        put('plant.heliconia', s * (4.3 + i * 1.53), 2 + 0.6 * Math.cos(i * 3), 0, 0.14 * i, '', 0, i % 3)
        garden(s * (5 + i * 3.44), -49 + 2 * Math.sin(i * 3), i + 1)
      }
      for (let i = 0; i < 10; i++) garden(s * (28 + 8.3 * Math.cos(i)), i * 4.53 + 19, i)
    }
    for (let i = 0; i < 84; i++) {
      const v = i % 2 ? 1 : -1,
        cross = i >= 46
      const u = (i % 4 < 2 ? -1 : 1) * (1.5 + 0.45 * Math.sin(i * 2.34))
      const along = cross ? (i - 65) * 2.32 : (i - 23) * 2.24
      if ((!cross && Math.abs(along) < 3) || (cross && along > 33)) continue
      put(
        'person.guest',
        cross ? 24 * v + u : along,
        cross ? along : 12 + u,
        0.032,
        (cross ? 0 : PI / 2) + (i % 3 ? PI : 0),
        'walk',
        0.17 * i,
        i % 4,
        group ? 1.9 : 1.43,
      )
    }
    // Numbered square beside the hall.
    for (const s of [-1, 1]) {
      const x = s * 36,
        z = -36
      put('ground.pen', x, z, 0.017, 0, '', 0, s + 8).root.scale.set(0.6, 1, 0.75)
      for (let d = 0; d < 4; d++)
        for (let j = -1; j <= 1; j++) {
          const y = (d * PI) / 2,
            gate = !d && !j
          put(
            gate ? 'gate.pen' : 'fence.electric',
            x + 12 * Math.sin(y) + 8 * j * Math.cos(y),
            z + 12 * Math.cos(y) - 8 * j * Math.sin(y),
            0,
            y,
            gate ? 'closed' : 'on',
            0,
            gate ? s + 8 : 0,
          )
        }
      put('animal.apex', x - 2, z, 0, s, 'walk', 0.6, 0, 1.32)
    }
    for (let i = 0; i < 16; i++) {
      const x = i * 7.6 - 53
      garden(x, -68 - 4 * Math.cos(i * 1.89), i)
      garden(x + 13, 53 + 7 * Math.sin(i * 3.91), i + 1)
      if (i % 2 === 0) garden(62, x, i + 3)
    }
    if (group) {
      let i = 0
      for (const n of names)
        if (n === 'opening.map' || n.startsWith('fp.')) exhibit(n, (i++ - 2) * 1.32, 10.13)
    } else if (subject.startsWith('fp.') || subject === 'opening.map') exhibit(subject, 0, 11.3)
    if (group || subject === 'opening.claw') {
      const a = put('opening.claw', 0, 9.91, 0.68, 1.36, 'attack', 0.386)
      if (pair) {
        a.root.scale.setScalar(2)
        a.root.position.y = 1.27
      }
      // In daylight the wrist meets the bars of the apex's shoulder.
      const tyrant = put('animal.apex', -6.01, 8.03, 0, 0.67, 'idle', 0.4, 0, 0.91)
      if (pair) {
        tyrant.root.position.set(-12.02, 0, 6.15)
        tyrant.root.scale.setScalar(1.82)
      }
    }
    if (closeUp) {
      if (subject.startsWith('fp.')) {
        const item = make(subject)
        detail.add(item.root)
        item.setPose('idle', 1.14)
        if (subject === 'fp.flare' || subject === 'fp.rifle') {
          const hands = make('fp.hands')
          detail.add(hands.root)
          hands.setPose('idle', 1.14)
        }
        detail.setViewOffset(400, 250, 0, 61, 400, 250)
      } else if (subject === 'opening.map') {
        const item = make(subject)
        display.add(item.root)
        detail.position.set(0.05, 0.317, 0.214)
        detail.lookAt(0, 0.04, 0)
      } else {
        if (subject === 'opening.dome') {
          cameraAt(0, -34, [0, 1.8, -39])
          put('bunker.console', 0, -SET.console.v, 0, 0, 'idle')
          scene.add(new T.HemisphereLight(0xffffff, 0xc4d6e3, 2.9))
        }
        if (subject === 'opening.door') cameraAt(0.55, 4.79, [0, 1.47, 0])
        if (subject === 'opening.tunnel') cameraAt(0.13, -18.73, [0, 1.39, -7])
        if (subject === 'opening.claw') cameraAt(3.33, 14.16, [-1.81, 1.97, 9.38])
      }
    }
  }
  const batch = batchCopies(still)
  scene.add(batch.root)
  const shadows = night ? null : shadowPass([batch.root, ...movers.map((a) => a.root)])
  if (shadows) scene.add(shadows.mesh)
  if (night) {
    // Settle skinned meshes before taking bounds, including the member's bones.
    const b = new T.Box3()
    for (const { root } of movers) {
      root.updateMatrixWorld(true)
      if (b.setFromObject(root).distanceToPoint(main.position) > 34) root.removeFromParent()
    }
  }
  function planCamera(aspect: number) {
    const w = pair ? 5.9 : group ? 92 : 51.5,
      h = w / aspect
    const camera = new T.OrthographicCamera(-w, w, h, -h, 1, 720)
    const center = pair
      ? new T.Vector3(-2.1, 2.25, 9.62)
      : group
        ? new T.Vector3(-6, 0, -9)
        : subject === 'opening.dome'
          ? new T.Vector3(1, 0, -25)
          : subject === 'opening.tunnel'
            ? new T.Vector3(0, 0, -10)
            : new T.Vector3(0, 0, 6)
    camera.position.copy(center).add(new T.Vector3(220, Math.sqrt(2 / 3) * 220, 220))
    camera.lookAt(center)
    return camera
  }
  renderer.info.autoReset = false
  return (time: number) => {
    for (const f of pose) f(time)
    const w = innerWidth / (pair ? 2 : 1),
      h = innerHeight
    renderer.setPixelRatio(night ? 1 : Math.min(devicePixelRatio, 1.5))
    renderer.setSize(night ? Math.round((180 * w) / h) : w, night ? 180 : h, false)
    renderer.getDrawingBufferSize(buffer)
    main.aspect = w / h
    main.updateProjectionMatrix()
    if (lighting) lighting.frame([], [], main.position, time, lamps)
    else shop.setLights({ sun: [-0.49, 0.55, 0.71] })
    renderer.info.reset()
    renderer.render(scene, night ? main : planCamera(w / h))
    if (closeUp) {
      const a = Math.round(w * 0.4),
        b = Math.round(a * 0.625)
      renderer.setScissorTest(true)
      renderer.setScissor(12, 12, a + 8, b + 8)
      renderer.setClearColor(0xfff5d5)
      renderer.clear()
      renderer.setClearColor(0xa0e4f0)
      renderer.setViewport(16, 16, a, b)
      renderer.setScissor(16, 16, a, b)
      main.aspect = 1.6
      main.updateProjectionMatrix()
      if (subject.startsWith('fp.') || subject === 'opening.map') renderer.render(display, detail)
      else renderer.render(scene, main)
      renderer.setScissorTest(false)
      renderer.setViewport(0, 0, w, h)
    }
    const { calls, triangles } = renderer.info.render
    return { calls, triangles, textureBytes: shop.bytes }
  }
}
const draw = pair
  ? [picture('builder'), picture('breach')]
  : [picture(view.endsWith('-builder') ? 'builder' : 'breach')]
let seconds = Number(params.get('t') ?? times[view] ?? 1.14)
function frame() {
  if (!Number.isFinite(seconds) || seconds < 0) throw Error('Expected a nonnegative time')
  const scene = { triangles: 0, calls: 0, textureBytes: 0 }
  for (const f of draw) {
    const stats = f(seconds)
    scene.calls += stats.calls
    scene.triangles += stats.triangles
    scene.textureBytes += stats.textureBytes
  }
  Object.assign(window, { __stats: { ...scene, scene } })
}
frame()
window.__viewerReady = true
addEventListener('resize', frame)
addEventListener('keydown', ({ key }) => {
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    seconds = Math.max(0, seconds + (key === 'ArrowLeft' ? -0.05 : 0.05))
    frame()
  }
})
