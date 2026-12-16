import {
  Box3,
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Sphere,
  TorusGeometry,
  Vector3,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { getAsset, listAssets } from '../assets/registry.ts'
import type { Size } from '../contract/assets.ts'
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
const reach = Math.hypot(width, depth) / 2 + 0.6
const figure = new Mesh(
  new CapsuleGeometry(0.25, FIGURE_HEIGHT - 0.5, 8, 16),
  new MeshStandardMaterial({ color: 0x4f6d8f, roughness: 0.7 }),
)
figure.position.set(-reach * Math.SQRT1_2, FIGURE_HEIGHT / 2, reach * Math.SQRT1_2)
figure.castShadow = true
scene.add(figure)

// Frame the asset and the figure together.
const framed = new Box3(new Vector3(-width / 2, 0, -depth / 2), new Vector3(width / 2, height, depth / 2))
  .expandByObject(figure)
  .getBoundingSphere(new Sphere())
const halfFov = MathUtils.degToRad(camera.fov / 2)
const fitAngle = Math.min(halfFov, Math.atan(Math.tan(halfFov) * camera.aspect))
const distance = framed.radius / Math.sin(fitAngle)

const { stop } = params
const azimuth = MathUtils.degToRad(stop.azimuth)
const target = new Vector3()
if ('eyeHeight' in stop) {
  target.set(0, height / 2, 0)
  camera.position.set(Math.sin(azimuth) * distance, stop.eyeHeight, Math.cos(azimuth) * distance)
} else {
  const elevation = MathUtils.degToRad(stop.elevation)
  target.copy(framed.center)
  camera.position
    .set(Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.cos(azimuth))
    .multiplyScalar(distance)
    .add(target)
}
camera.lookAt(target)
stage.lightArea(framed.center.length() + framed.radius)

const pen = params.bg === 'pen'
if (!pen) scene.background = new Color(0xd8d8d8)
const ground = new Mesh(
  new CircleGeometry(Math.max(distance * 4, 30), 64).rotateX(-Math.PI / 2),
  new MeshStandardMaterial({ color: pen ? 0x8c7a52 : 0x9c9c9c, roughness: 1 }),
)
ground.receiveShadow = true
scene.add(ground)
if (pen) scene.add(fence(distance * 1.4))

window.__viewer = { assets: listAssets().map((def) => def.name), clips: instance.clips,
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
  for (let i = 0; i < posts; i++) {
    const post = new Mesh(new BoxGeometry(0.12, 1.2, 0.12), wood)
    const a = (i / posts) * 2 * Math.PI
    post.position.set(Math.sin(a) * radius, 0.6, Math.cos(a) * radius)
    group.add(post)
  }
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
