import { habitat } from '../lookpage/landscape.ts'
import { assets as facilities } from '../assets/buildings/index.ts'
import { assets as grounds } from '../assets/grounds/index.ts'
import { freezeGroundsTime } from '../assets/grounds/time.ts'
import { lineup, flock } from './scale.ts'
import { breachNight, builderDay } from '../gfx/lighting.ts'
import { applyTopDown } from '../gfx/rigs/topDown.ts'
import { meshCost, type Cost } from '../assets/kit/cost.ts'
import {
  AdditiveBlending,
  Box3,
  BoxGeometry,
  ACESFilmicToneMapping,
  PerspectiveCamera,
  PointLight,
  Light,
  DirectionalLight,
  CircleGeometry,
  RingGeometry,
  Color,
  Fog,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Sphere,
  TorusGeometry,
  Vector3,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { getAsset, listAssets } from '../assets/registry.ts'
import type { Size } from '../contract/assets.ts'
import { assetSpec, isAssetName } from '../contract/asset-names.ts'
import { createStage } from '../gfx/stage.ts'

declare global {
  interface Window {
    /** Set once a frozen frame (`t` in the address) is on screen. */
    __viewerReady?: boolean
    __studioFrame?: (angle: number, clip: string | undefined, t: number) => void
    /** What the page shows, for tools/shots.ts. */
    __viewer?: { assets: string[]; clips: readonly string[]; lengths: Record<string, number>; cost: Cost }
  }
}

const FIGURE_HEIGHT = 1.8
const UNKNOWN_ASSET_SIZE: Size = [1, 1, 1]

/** A turntable stop. Azimuth turns from the asset's front (+Z) toward +X, in degrees. */
type Stop = { azimuth: number } & ({ elevation: number } | { eyeHeight: number })

/** The stops, by `angle`. */
const STOPS: readonly Stop[] = [
  { azimuth: 45, elevation: 20 }, // front three-quarter
  { azimuth: 90, elevation: 8 }, // side
  { azimuth: 225, elevation: 20 }, // back three-quarter
  { azimuth: 20, eyeHeight: 1.7 }, // a visitor's eye level
  { azimuth: 90, elevation: 55 },
  { azimuth: 82, eyeHeight: 1.7 },
]

interface Params {
  asset: string
  stop: Stop
  clip: string | null
  /** A frozen frame at this time, or live animation when absent. */
  t: number | undefined
  bg: 'pen' | 'plain' | 'studio'
}

function furniture(asset: string) {
  return asset.startsWith('marker.') ||
    (asset.startsWith('prop.') && !['prop.carcass', 'prop.flare', 'prop.radio'].includes(asset))
}

function parkFixture(asset: string) {
  return furniture(asset) || facilities.some(def => def.name === asset)
}

function parseParams(query: URLSearchParams): Params {
  const stop = STOPS[Number(query.get('angle') ?? 0)]
  if (!stop) throw new Error(`angle must be 0 to ${STOPS.length - 1}`)
  const tText = query.get('t')
  const t = tText === null ? undefined : Number(tText)
  if (t !== undefined && !(t >= 0)) throw new Error(`t must be a time in seconds, got ${tText}`)
  const asset = query.get('asset') ?? listAssets()[0]?.name ?? 'none'
  const fp = isAssetName(asset) && assetSpec(asset).pivot === 'eye' && query.get('fp') === '1'
  const studio = fp || asset.startsWith('animal.') || parkFixture(asset)
  const bg = query.get('bg') ?? (studio ? 'studio' : 'pen')
  if (bg !== 'pen' && bg !== 'plain' && bg !== 'studio') throw new Error(`bg must be pen, studio or plain, got ${bg}`)
  return { asset, stop, clip: query.get('clip'), t, bg }
}

const query = new URLSearchParams(location.search)
const params = parseParams(query)
freezeGroundsTime(params.t)
const stage = createStage()
const { scene, camera } = stage

const top = params.stop === STOPS[4],
  night = params.stop === STOPS[5]
const row = query.has('lineup'),
  herd = query.has('flock')
if (top || night || row || herd || params.bg === 'studio')
  scene.remove(...scene.children.filter((n) => n instanceof Light))
if (row || herd) {
  if (row) lineup(scene, stage.renderer)
  else flock(scene, stage.renderer)
  window.__viewerReady = true
} else {
  showAsset()
}

function showAsset() {
  const size = listAssets().find((def) => def.name === params.asset)?.size ?? UNKNOWN_ASSET_SIZE
  if (!isAssetName(params.asset)) throw new Error(`${params.asset} is not on the asset list (src/contract/asset-names.ts)`)
  const groundsBatch = grounds.some(def => def.name === params.asset)
  const cellTile = assetSpec(params.asset).pivot === 'tile' && groundsBatch
  const grid = cellTile
    ? query.get('grid') : null
  const eye = assetSpec(params.asset).pivot === 'eye'
  const fp = eye && query.get('fp') === '1'
  // The buildings, props and grounds batches keep the staging they were photographed in: framed by declared size,
  // every mesh casting shadows, and their own night camera, ground, flood light and studio fog.
  const facility = parkFixture(params.asset) || grounds.some((def) => def.name === params.asset)
  const instance = getAsset(params.asset, size)
  if (params.clip !== null && !instance.clips.includes(params.clip)) {
    throw new Error(`${params.asset} has no clip ${params.clip}; it has ${instance.clips.join(', ') || 'none'}`)
  }
  let clip = params.clip ?? instance.clips[0]
  instance.root.traverse((node) => {
    node.castShadow = facility || (!params.asset.startsWith('fx.') && !(node instanceof Mesh && node.material.transparent))
    if (['prop.lamp', 'marker.relay', 'prop.jeep'].includes(params.asset) && node instanceof Mesh && node.material.blending === AdditiveBlending) node.castShadow = false
    if (cellTile && size[1] < .1)
      node.castShadow = false
    node.receiveShadow = true
  })
  const cost = meshCost(instance.root)
  const equipment = new Group()
  if(fp) scene.add(camera)
  const mount = fp ? camera : scene
  mount.add(equipment)
  equipment.add(instance.root)
  const companions = fp ? (['fp.hands','fp.rifle','fp.flare'] as const)
    .filter(name=>name!==params.asset && listAssets().some(def=>def.name===name))
    .map(name=>({name,instance:getAsset(name,assetSpec(name).size)})) : []
  for(const other of companions) equipment.add(other.instance.root)
  const carbine = fp && (params.asset === 'fp.rifle' ? instance : companions.find(o=>o.name==='fp.rifle')?.instance)
  const emitter = carbine && carbine.root.getObjectByName('muzzle')
  const flash = emitter && getAsset('fx.muzzle',assetSpec('fx.muzzle').size)
  if(emitter && flash) {
    emitter.add(flash.root)
    flash.root.scale.setScalar(.58)
  }
  function pose(seconds:number) {
    if(!clip) return
    instance.setPose(clip,seconds)
    if(flash) {
      flash.root.visible=clip==='fire'
      if(flash.root.visible) flash.setPose('fire',seconds/instance.clipLength('fire')*flash.clipLength('fire'))
    }
    for(const other of companions) {
      const flare = params.asset === 'fp.flare' || clip === 'throw'
      other.instance.root.visible = other.name === 'fp.hands' ||
        (clip !== 'interact' && (flare ? other.name === 'fp.flare' : other.name === 'fp.rifle'))
      other.instance.setPose(other.instance.clips.includes(clip) ? clip : 'idle',seconds)
    }
  }

  // A 1.8 m person at the asset's front left, so size reads from every stop.
  const [width, height, depth] = size
  const onDeck = params.asset === 'platform.deck' && query.has('inside')
  const groundAsset = params.asset.startsWith('ground.')
  const reach = groundAsset ? 5 : Math.hypot(width, depth) / 2 + 0.6
  const keeper = getAsset('person.keeper', assetSpec('person.keeper').size)
  keeper.setPose('idle', 0)
  const figure = keeper.root
  const keeperBounds = new Box3().setFromObject(figure, true)
  figure.scale.setScalar(FIGURE_HEIGHT / (keeperBounds.max.y - keeperBounds.min.y))
  figure.position.set(-reach * Math.SQRT1_2, 0, reach * Math.SQRT1_2)
  if (params.asset === 'ground.ridge') figure.position.set(-1.2, height, 1.2)
  scene.add(figure)
  pose(params.t ?? 0)
  instance.root.updateMatrixWorld(true)
  const animal = params.asset.startsWith('animal.')
  const centered = assetSpec(params.asset).pivot === 'centre'
  // Show a hit or relay discharge at chest height. Ground-level fog and dust surround their source.
  const displayY = params.asset==='fx.dust' ? .80 : params.asset==='fx.flare-glow' ? .04 :
    centered ? 1.28 : eye ? .63 : 0
  if (!fp) instance.root.position.y = displayY
  const miniature = Math.max(...size) < FIGURE_HEIGHT && !night && !fp

  const target = new Vector3()
  const defaultFov = camera.fov
  function frame(turntable: Stop) {
    if (grid) {
      if (night) {
        camera.fov = 64
        camera.position.set(27, 1.7, 38)
        if (params.asset === 'ground.ridge') camera.lookAt(-16, 4.0, 32)
        else camera.lookAt(9, 0, 21)
      } else {
        camera.fov = 48
        applyTopDown(camera, { target: { x: 0, z: 3 }, distance: 101, turns: 0 })
      }
      camera.updateProjectionMatrix()
      return 101
    }
    if (fp) {
      camera.fov = 75
      camera.updateProjectionMatrix()
      camera.position.set(-6.8,1.67,6.9)
      camera.lookAt(-18,1.70,3.5)
      return 20
    }
    camera.fov = defaultFov
    camera.updateProjectionMatrix()
    // Frame the asset and the figure together.
    instance.root.updateMatrixWorld(true)
    const fitted = !groundAsset && !facility
    const bounds = fitted || miniature
      ? new Box3().setFromObject(instance.root, true)
      : new Box3(new Vector3(-width / 2, 0, -depth / 2), new Vector3(width / 2, height, depth / 2))
    if (fitted) {
      const bearing = MathUtils.degToRad(turntable.azimuth)
      const right = new Vector3(Math.cos(bearing), 0, -Math.sin(bearing))
      const center = bounds.getCenter(new Vector3())
      const size = bounds.getSize(new Vector3())
      figure.position
        .copy(center)
        .addScaledVector(right, 0.5 * (Math.abs(right.x) * size.x + Math.abs(right.z) * size.z) + 0.48)
      figure.position.y = 0
      figure.rotation.y = bearing - 0.32
    }
    if (!miniature) bounds.expandByObject(figure)
    const framed = bounds.getBoundingSphere(new Sphere())
    const halfFov = MathUtils.degToRad(camera.fov / 2)
    const fitAngle = Math.min(halfFov, Math.atan(Math.tan(halfFov) * camera.aspect))
    const distance = framed.radius / Math.sin(fitAngle)

    let stop = turntable
    if (turntable === STOPS[1] && clip === 'death') stop = { azimuth: 74, elevation: 16 }
    if (turntable === STOPS[1] && clip === 'walk') stop = { azimuth: 103, elevation: 11 }
    const azimuth = MathUtils.degToRad(stop.azimuth)
    if (night && facility) {
      target.set(0, height * .43, 0)
      const bearing = .48, range = query.get('range') === '60' ? 60 : query.get('range') === '30' ? 30 : 20
      camera.position.set(Math.sin(bearing) * range, 1.7, Math.cos(bearing) * range + depth * .5)
      if (params.asset === 'building.bunker' && clip === 'breached') camera.position.z *= -1
      camera.fov = MathUtils.clamp(
        MathUtils.radToDeg(2 * Math.atan(Math.max(width / camera.aspect, height, depth * .45) * .62 / 20)),
        28,
        80,
      )
      camera.updateProjectionMatrix()
    } else if (night) {
      target.set(0, centered ? 0 : height * .49, 0)
      instance.root.position.set(-18, displayY + .043, 4.55)
      figure.position.add(instance.root.position)
      figure.position.y = .043
      target.add(instance.root.position)
      camera.position.set(target.x + Math.sin(azimuth) * 20, 1.7, target.z + Math.cos(azimuth) * 20)
      camera.fov = 28
      camera.updateProjectionMatrix()
    } else if (top) {
      target.copy(bounds.getCenter(new Vector3()))
      if (furniture(params.asset)) target.set(0, height * .5, 0)
      applyTopDown(camera, {
        target: { x: target.x, z: target.z },
        distance: facility
          ? Math.max(width * 2.15, depth * 1.65, height * 3.4)
          : Math.max(width * 1.35, depth * 1.35, height * 2.7, .52),
        turns: 1,
      })
      camera.position.y += target.y
    } else if ('eyeHeight' in stop && miniature) {
      target.copy(framed.center)
      const eyeDistance = 4
      camera.position.set(Math.sin(azimuth) * eyeDistance, stop.eyeHeight, Math.cos(azimuth) * eyeDistance)
      camera.fov = MathUtils.radToDeg(2 * Math.atan(framed.radius / camera.position.distanceTo(target)))
      camera.updateProjectionMatrix()
    } else if ('eyeHeight' in stop) {
      target.set(0, height / 2, 0)
      const eyeDistance = groundAsset ? Math.min(13.5, distance) : distance
      camera.position.set(Math.sin(azimuth) * eyeDistance, stop.eyeHeight, Math.cos(azimuth) * eyeDistance)
    } else {
      const elevation = MathUtils.degToRad(stop.elevation)
      target.copy(framed.center)
      const direction = new Vector3(
        Math.cos(elevation) * Math.sin(azimuth),
        Math.sin(elevation),
        Math.cos(elevation) * Math.cos(azimuth),
      )
      // Fit the projected corners of the specimen and scale figure, including the perspective depth of each corner.
      const right = new Vector3(direction.z, 0, -direction.x).normalize()
      const up = direction.clone().cross(right)
      let fit = 0
      for (const x of [bounds.min.x, bounds.max.x]) {
        for (const y of [bounds.min.y, bounds.max.y]) {
          for (const z of [bounds.min.z, bounds.max.z]) {
            const delta = new Vector3(x, y, z).sub(target)
            const extent = Math.max(Math.abs(delta.dot(up)), Math.abs(delta.dot(right)) / camera.aspect)
            fit = Math.max(fit, delta.dot(direction) + extent / Math.tan(halfFov))
          }
        }
      }
      camera.position.copy(target).addScaledVector(direction, fit * 1.09)
    }
    if (
      (params.asset === 'tunnel.glass' || params.asset === 'tunnel.keeper') &&
      (turntable === STOPS[3] || query.has('inside'))
    ) {
      camera.position.set(-3.85, 1.7 + (params.asset === 'tunnel.glass' ? .35 : .14), .24)
      target.set(3.75, 1.42, -.16)
      if (night && params.asset === 'tunnel.glass') target.set(1.1, 1.99, -3.8)
      camera.fov = 72
      camera.updateProjectionMatrix()
    }
    if (params.asset === 'bunker.interior') {
      const inside = query.has('inside') || (!top && !night)
      instance.root.getObjectByName('ceiling')!.visible = !top
      if (inside) {
        const side = turntable === STOPS[1], rear = turntable === STOPS[2]
        camera.position.set(rear ? -4.5 : side ? 5.4 : 1.6, 1.85, rear ? -4.8 : side ? -.3 : 4.25)
        target.set(rear ? 1.5 : side ? -3.4 : -.5, 1.59, rear ? 6.6 : side ? -3.5 : -6.65)
        camera.fov = 63
        camera.updateProjectionMatrix()
      } else if (night) camera.position.set(4.5, 1.7, -26.5)
    }
    if (params.asset === 'ground.ridge' && !top && !night && 'elevation' in turntable)
      camera.position.lerp(target, -.13)
    if (params.asset === 'ground.ridge' && turntable === STOPS[3]) {
      camera.position.set(22, 1.7, 26)
      camera.fov = 49
      camera.updateProjectionMatrix()
      target.set(0, 3.1, 0)
    }
    if (onDeck) {
      camera.position.set(-4.35, 3.28 + 1.7, 1.33)
      target.set(.65, 2.65, 12.8)
      camera.fov = 66
      camera.updateProjectionMatrix()
    }
    camera.lookAt(target)
    stage.lightArea(framed.center.length() + framed.radius)

    if (miniature) figure.position.set(0, 0, 0.83)
    return distance
  }
  const distance = frame(params.stop)

  const pen = params.bg === 'pen'
  if (!pen) scene.background = new Color(0xd8d8d8)
  const floorRadius = Math.max(distance * 4, animal ? 420 : 30)
  const floor = params.asset === 'fence.electric'
    ? new RingGeometry(0, floorRadius, 64, 8) : new CircleGeometry(floorRadius, 64)
  const ground = new Mesh(
    floor.rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: pen ? 0x8c7a52 : 0x9c9c9c, roughness: 1 }),
  )
  if (groundAsset) {
    // At park scale both surfaces fall in the same depth bin. Paint the preview floor first.
    ground.renderOrder = -1
    ground.material.depthWrite = false
    ground.position.y = -0.04
  }
  ground.receiveShadow = true
  scene.add(ground)
  let lighting: ReturnType<typeof builderDay> | undefined
  if (top || night || fp) {
    scene.remove(ground)
    if (grid) {
      const meadow = getAsset('ground.park', assetSpec('ground.park').size)
      scene.add(meadow.root)
      const cells = grid === 'walk' ? [[-1,-1],[-1,0],[0,0],[1,0],[0,1]]
        : [-1, 0, 1].flatMap(x => [-1, 0, 1].map(z => [x, z]))
      for (const [x, z] of cells) {
        const tile = x === 0 && z === 0 ? instance.root : instance.root.clone()
        tile.position.set(x! * width, .02, z! * depth)
        if (tile !== instance.root) equipment.add(tile)
      }
    } else if (groundsBatch && groundAsset) {
      scene.add(getAsset('ground.park', assetSpec('ground.park').size).root)
      instance.root.position.y = .025
    } else if ((night || fp) && !facility) habitat(scene, new Map(listAssets().map((def) => [def.name, def])), true)
    else if (!groundAsset) {
      for (const name of ['ground.park', 'ground.pen'] as const) scene.add(getAsset(name, [40, 0.01, 32]).root)
    }
    lighting = night || fp ? breachNight(scene) : builderDay(scene)
    if (grid && !night && lighting.fog instanceof Fog) {
      // Keep the near and far banks within the daylight inspection range.
      lighting.fog.near = 112
      lighting.fog.far = 245
    }
    if (onDeck) {
      const grazer = getAsset('animal.triceratops', [2.45, 3.85, 8.05])
      grazer.root.position.set(1.85, .02, 16)
      grazer.root.rotation.y = -1.85
      // The on-deck study was photographed with the grazer at idle, where 'eat' fell back before the triceratops had it.
      grazer.setPose('idle', .7)
      scene.add(grazer.root)
      for (const x of [-16, -8, 0, 8, 16]) {
        for (const z of [6, 30]) {
          const bay = getAsset('fence.wire', [8, 3, .3])
          bay.root.position.set(x, 0, z)
          scene.add(bay.root)
        }
      }
      for (const [x, z] of [[13, 30], [-14, 25], [19, 33], [-19, 32], [-3, 44], [6, 43]] as const) {
        const tree = getAsset('plant.sea-almond', [8.5, 7.5, 8.5])
        tree.root.position.set(x, 0, z)
        scene.add(tree.root)
      }
    }
    if (params.asset === 'bunker.interior' && query.has('inside')) {
      if (lighting.rain) lighting.rain.visible = false
      // Stage the existing animal at its walked scale so the opening can be judged against the jaw.
      const breaker = getAsset('animal.apex', [2.8, 5.9, 12.6])
      breaker.setPose('attack', .61)
      breaker.root.position.set(-4.38, -.54, -10.15)
      breaker.root.rotation.y = .85
      scene.add(breaker.root)
      for (const x of [-7, 1, 9]) {
        const fence = getAsset('fence.heavy', [8, 4.72, 1.8])
        fence.root.position.set(x, -.40, -21)
        scene.add(fence.root)
      }
      for (const [x, z] of [[7, -15], [-9, -20], [3, -24]]) {
        const tree = getAsset('plant.areca', [7.2, 8.5, 7.2])
        tree.root.position.set(x!, 0, z!)
        scene.add(tree.root)
      }
    }
    if (query.has('inside') && (params.asset === 'tunnel.keeper' || params.asset === 'tunnel.glass')) {
      for (const x of [-8, 8, 16]) {
        const bay = getAsset(params.asset, size)
        bay.root.position.x = x
        scene.add(bay.root)
      }
      if (params.asset === 'tunnel.keeper') {
        if (lighting.rain) lighting.rain.visible = false
      } else {
        if (lighting.rain) {
          lighting.rain.material.onBeforeCompile = (shader) => {
            shader.vertexShader = shader.vertexShader.replace(
              'gl_Position=projectionMatrix*mv;',
              'if(abs(p.z)<2.5 && p.y<4. && abs(p.x)<20.) alpha=0.; gl_Position=projectionMatrix*mv;',
            )
          }
        }
        const animal = getAsset('animal.triceratops', [2.45, 3.85, 8.05])
        animal.setPose('walk', .62)
        animal.root.rotation.y = -1.80
        animal.root.position.set(3.8, 0, -5.8)
        scene.add(animal.root)
      }
    }
    if (night || fp) {
      if (night && facility && !groundsBatch) {
        const flood = new PointLight('#d2f4ff', 170, 40)
        flood.position.set(-width * .35, 6.5, depth * .5 + 6)
        if (params.asset === 'building.bunker' && clip === 'breached') flood.position.z *= -1
        scene.add(flood)
      }
      stage.renderer.toneMapping = ACESFilmicToneMapping
      stage.renderer.toneMappingExposure = 0.83
    }
  } else if (params.bg === 'studio') {
    lighting = builderDay(scene)
    lighting.sky.visible = false
    scene.fog = new Fog('#d4d9c4', facility ? distance * 1.3 : 19, facility ? distance * 3.5 : 55)
    scene.background = new Color('#d4d9c4')
    ground.material.color.set('#b3bb9f')
    // Match the look study's light, with a tight shadow frustum for small feet.
    const key = lighting.lights[0]!
    if (key instanceof DirectionalLight) {
      const light = key
      const span = Math.max(depth, 3)
      Object.assign(light.shadow.camera, { left: -span, right: span, top: span, bottom: -span })
      light.shadow.camera.updateProjectionMatrix()
      light.shadow.normalBias = height * 0.0009
      light.shadow.bias = -0.000025
    }
  } else if (pen) scene.add(fence(Math.max(distance * 1.5, reach * 1.65, 5)))

  let scaleCamera: PerspectiveCamera | undefined
  if (miniature) {
    // A separate true-scale pair preserves the height comparison at macro magnification.
    scaleCamera = new PerspectiveCamera(35, 1.18, 0.05, 100)
    scaleCamera.position.set(3.7, 1.17, 0.1)
    scaleCamera.lookAt(0, 0.86, 0.24)
    figure.position.set(0, 0, 0.83)
    const caption = document.createElement('div')
    caption.className = 'scale-caption'
    caption.textContent = 'Scale  /  1.8 m keeper'
    document.body.append(caption)
  }
  function render() {
    figure.visible = !miniature && !fp
    stage.render()
    if (scaleCamera) {
      const w = Math.round(innerWidth * 0.18),
        h = Math.round(w / 1.18)
      const r = stage.renderer
      figure.visible = true
      r.setViewport(innerWidth - w - 12, 34, w, h)
      r.setScissor(innerWidth - w - 12, 34, w, h)
      r.setScissorTest(true)
      r.render(scene, scaleCamera)
      r.setScissorTest(false)
      r.setViewport(0, 0, innerWidth, innerHeight)
    }
  }

  window.__viewer = {
    assets: listAssets().map((def) => def.name),
    clips: instance.clips,
    cost,
    lengths: Object.fromEntries(instance.clips.map((name) => [name, instance.clipLength(name)])),
  }

  if (params.t !== undefined) {
    if (!top && !night)
      window.__studioFrame = (angle, name, t) => {
        clip = name ?? instance.clips[0]
        freezeGroundsTime(t)
        pose(t)
        instance.root.updateMatrixWorld(true)
        frame(STOPS[angle]!)
        lighting?.update(t)
        render()
      }
    lighting?.update(params.t)
    render()
    requestAnimationFrame(() => {
      window.__viewerReady = true
    })
  } else {
    const controls = fp ? undefined : new OrbitControls(camera, stage.renderer.domElement)
    if (controls) {
      controls.target.copy(target)
      controls.maxPolarAngle = Math.PI / 2 - .05
    }
    let clipStart = performance.now()
    const panel = document.createElement('div')
    panel.className = 'panel'
    panel.append(
      picker('Asset', window.__viewer.assets, params.asset, (name) => {
        query.set('asset', name)
        query.delete('clip')
        location.search = query.toString()
      }),
      picker('Clip', instance.clips, clip, (name) => {
        clip = name
        clipStart = performance.now()
      }),
    )
    document.body.append(panel)
    stage.renderer.setAnimationLoop((now) => {
      pose((now - clipStart) / 1000)
      controls?.update()
      lighting?.update(now / 1000)
      render()
    })
  }
}

/** A ring of posts and two rails around the origin. */
function fence(radius: number): Group {
  const wood = new MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.9 })
  const group = new Group()
  for (const y of [0.5, 1]) {
    const rail = new Mesh(new TorusGeometry(radius, 0.04, 6, 128).rotateX(Math.PI / 2), wood)
    rail.position.y = y
    group.add(rail)
  }
  const posts = Math.max(12, Math.round((2 * Math.PI * radius) / 2.5))
  const uprights = new InstancedMesh(new BoxGeometry(0.12, 1.2, 0.12), wood, posts)
  const transform = new Matrix4()
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * 2 * Math.PI
    uprights.setMatrixAt(i, transform.makeTranslation(Math.sin(a) * radius, 0.6, Math.cos(a) * radius))
  }
  group.add(uprights)
  return group
}

function picker(label: string, options: readonly string[], value: string | undefined, onPick: (name: string) => void) {
  const select = document.createElement('select')
  select.append(...options.map((name) => new Option(name, name, false, name === value)))
  select.addEventListener('change', () => onPick(select.value))
  const wrapper = document.createElement('label')
  wrapper.append(label, select)
  return wrapper
}
