import {
  Box3,
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  Color,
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
import { isAssetName } from '../contract/asset-names.ts'
import { createStage } from '../gfx/stage.ts'

declare global {
  interface Window {
    /** Set once a frozen frame (`t` in the address) is on screen. */
    __viewerReady?: boolean
    /** What the page shows, for tools/shots.ts. */
    __viewer?: { assets: string[]; clips: readonly string[]; lengths: Record<string, number> }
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
]

interface Params {
  asset: string
  stop: Stop
  clip: string | null
  /** A frozen frame at this time, or live animation when absent. */
  t: number | undefined
  bg: 'pen' | 'plain'
}

function parseParams(query: URLSearchParams): Params {
  const stop = STOPS[Number(query.get('angle') ?? 0)]
  if (!stop) throw new Error(`angle must be 0 to ${STOPS.length - 1}`)
  const tText = query.get('t')
  const t = tText === null ? undefined : Number(tText)
  if (t !== undefined && !(t >= 0)) throw new Error(`t must be a time in seconds, got ${tText}`)
  const bg = query.get('bg') ?? 'pen'
  if (bg !== 'pen' && bg !== 'plain') throw new Error(`bg must be pen or plain, got ${bg}`)
  const asset = query.get('asset') ?? listAssets()[0]?.name ?? 'none'
  return { asset, stop, clip: query.get('clip'), t, bg }
}

const query = new URLSearchParams(location.search)
const params = parseParams(query)
const stage = createStage()
const { scene, camera } = stage

const size = listAssets().find((def) => def.name === params.asset)?.size ?? UNKNOWN_ASSET_SIZE
if (!isAssetName(params.asset)) throw new Error(`${params.asset} is not on the asset list (src/contract/asset-names.ts)`)
const instance = getAsset(params.asset, size)
if (params.clip !== null && !instance.clips.includes(params.clip)) {
  throw new Error(`${params.asset} has no clip ${params.clip}; it has ${instance.clips.join(', ') || 'none'}`)
}
let clip = params.clip ?? instance.clips[0]
instance.root.traverse((node) => {
  node.castShadow = true
  node.receiveShadow = true
})
scene.add(instance.root)

// A 1.8 m person at the asset's front left, so size reads from every stop.
const [width, height, depth] = size
const groundAsset = params.asset.startsWith('ground.')
const reach = groundAsset ? 5 : Math.hypot(width, depth) / 2 + 0.6
const figure = new Mesh(
  new CapsuleGeometry(0.25, FIGURE_HEIGHT - 0.5, 8, 16),
  new MeshStandardMaterial({ color: 0x4f6d8f, roughness: 0.7 }),
)
figure.position.set(-reach * Math.SQRT1_2, FIGURE_HEIGHT / 2, reach * Math.SQRT1_2)
figure.castShadow = true
scene.add(figure)

// Frame the asset and the figure together.
const bounds = new Box3(new Vector3(-width / 2, 0, -depth / 2), new Vector3(width / 2, height, depth / 2))
  .expandByObject(figure)
const framed = bounds.getBoundingSphere(new Sphere())
const halfFov = MathUtils.degToRad(camera.fov / 2)
const fitAngle = Math.min(halfFov, Math.atan(Math.tan(halfFov) * camera.aspect))
const distance = framed.radius / Math.sin(fitAngle)

const { stop } = params
const azimuth = MathUtils.degToRad(stop.azimuth)
const target = new Vector3()
if ('eyeHeight' in stop) {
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
camera.lookAt(target)
stage.lightArea(framed.center.length() + framed.radius)

const pen = params.bg === 'pen'
if (!pen) scene.background = new Color(0xd8d8d8)
const ground = new Mesh(
  new CircleGeometry(Math.max(distance * 4, 30), 64).rotateX(-Math.PI / 2),
  new MeshStandardMaterial({ color: pen ? 0x8c7a52 : 0x9c9c9c, roughness: 1 }),
)
if (groundAsset) {
  // At park scale both surfaces fall in the same depth bin. Paint the preview floor first.
  ground.renderOrder = -1
  ground.material.depthWrite = false
  ground.position.y = -.04
}
ground.receiveShadow = true
scene.add(ground)
if (pen) scene.add(fence(distance * 1.4))

window.__viewer = {
  assets: listAssets().map((def) => def.name),
  clips: instance.clips,
  lengths: Object.fromEntries(instance.clips.map((name) => [name, instance.clipLength(name)])),
}

if (params.t !== undefined) {
  if (clip) instance.setPose(clip, params.t)
  stage.render()
  requestAnimationFrame(() => {
    window.__viewerReady = true
  })
} else {
  const controls = new OrbitControls(camera, stage.renderer.domElement)
  controls.target.copy(target)
  controls.maxPolarAngle = Math.PI / 2 - 0.05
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
    if (clip) instance.setPose(clip, (now - clipStart) / 1000)
    controls.update()
    stage.render()
  })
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
  const uprights = new InstancedMesh(new BoxGeometry(.12, 1.2, .12), wood, posts)
  const transform = new Matrix4()
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * 2 * Math.PI
    uprights.setMatrixAt(i, transform.makeTranslation(Math.sin(a) * radius, .6, Math.cos(a) * radius))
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
