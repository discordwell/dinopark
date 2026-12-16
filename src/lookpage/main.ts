import * as T from 'three'
import { type Cost, meshCost } from '../assets/kit/cost.ts'
import { listAssets } from '../assets/registry.ts'
import { breachNight, builderDay } from '../gfx/lighting.ts'
import { habitat } from './landscape.ts'

const registry = new Map(listAssets().map((def) => [def.name, def]))
const query = new URLSearchParams(location.search), view = query.get('view') ?? 'builder'
const studio = view === 'specimen', dusk = view === 'eye-breach' || view === 'chase'
const frozen = query.get('t'), t = frozen === null ? 0 : Number(frozen)
if (!Number.isFinite(t) || t < 0) throw new Error('Expected a nonnegative time')
const specimen = registry.get('animal.apex')!.make()
let clip = studio
  ? (query.get('clip') ?? 'idle')
  : view === 'eye-day'
  ? 'walk'
  : view === 'eye-breach'
  ? 'attack'
  : view === 'chase'
  ? 'run'
  : 'idle'
if (!specimen.clips.includes(clip)) throw new Error('Unknown Giltjaw clip')
const labels: Record<string, string> = {
  builder: 'Habitat',
  'eye-day': 'Overlook',
  'eye-breach': 'Breach',
  chase: 'Pursuit',
}
const nav = document.querySelector('nav')!
for (const [id, label] of Object.entries(labels)) {
  const link = document.createElement('a')
  link.textContent = label
  link.href = '?view=' + id + (frozen === null ? '' : '&t=' + t)
  if (id === view) link.setAttribute('aria-current', 'page')
  nav.append(link)
}
const captions: Record<string, string[]> = {
  builder: ['Habitat plan   /   07', 'Giltjaw Basin', 'Apex paddock  ·  1,280 m²', 'Grid north', 'N  ↗    |—— 8 m ——|'],
  'eye-day': [
    'Guest overlook   /   07',
    'The Giltjaw',
    'Apex tyrannosaur  ·  Viewing terrace',
    'Viewing distance',
    '10 m',
  ],
  'eye-breach': ['West sluice   /   07', 'Gate breach', 'Giltjaw  ·  Inside the perimeter', 'Proximity', '08 m'],
  chase: ['Containment   /   07', 'Fence line', 'Giltjaw  ·  Closing distance', 'Proximity', '25 m'],
  specimen: [
    'Species register   /   A.07',
    'The Giltjaw',
    'Apex tyrannosaur  ·  ' + clip,
    'Locomotion study',
    clip.toUpperCase(),
  ],
}
const copy = captions[view]
if (!copy) throw new Error('Unknown view')
const selectors = ['#sector', 'h1', '#subtitle', '#bearing', '#reading']
selectors.forEach((s, i) => document.querySelector(s)!.textContent = copy[i]!)
document.querySelector('#condition')!.textContent = dusk ? 'Alarm active' : studio ? 'Field atlas' : 'Park open'
if (dusk) document.body.dataset.night = ''
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: frozen !== null })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
renderer.setSize(innerWidth, innerHeight)
if (dusk) {
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = .83
}
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
document.querySelector('#field')!.append(renderer.domElement)
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(43, innerWidth / innerHeight, .09, 450)
let plants: Record<string, Cost> = {}
const lighting = dusk ? breachNight(scene) : builderDay(scene)
if (studio) {
  lighting.sky.visible = false
  scene.background = new T.Color('#d4d9c4')
  scene.fog = new T.Fog('#d4d9c4', 19, 55)
}
if (studio) {
  const floor = new T.Mesh(
    new T.PlaneGeometry(420, 420).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#b8bca1', roughness: 1 }),
  )
  floor.receiveShadow = true
  scene.add(floor)
  for (const radius of [6.65, 6.77]) {
    const mesh = new T.Mesh(
      new T.RingGeometry(radius, radius + .023, 120).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: '#e4dfbe' }),
    )
    mesh.position.y = .006
    scene.add(mesh)
  }
  camera.position.set(16.4, 4.35, 4.4)
  camera.lookAt(0, 3.24, -.55)
  camera.fov = 34.5
} else {
  plants = habitat(scene, registry, dusk)
  if (view === 'builder') {
    camera.position.set(11.5, 52, 33.9)
    camera.lookAt(-1.4, 0, 1.5)
    camera.fov = 45.5
    specimen.root.position.set(2, 0, 2.9)
    specimen.root.rotation.y = -1.12
  } else if (view === 'eye-day') {
    camera.position.set(7.55, 6.57, 17.10)
    camera.lookAt(4.9, 2.75, 7.7)
    camera.fov = 49
    specimen.root.position.set(5.2, 0, 7.9)
    specimen.root.rotation.y = -.91
  } else if (view === 'eye-breach') {
    camera.position.set(-7.10, 1.50, 7.25)
    camera.lookAt(-14.30, 3.28, 4.78)
    camera.fov = 65
    specimen.root.position.set(-14.95, 0, 4.48)
    specimen.root.rotation.y = .66
  } else {
    camera.position.set(17.8, 1.7, -6.6)
    camera.lookAt(-5.2, 2.14, 2.90)
    camera.fov = 25
    specimen.root.position.set(-5.2, 0, 2.9)
    specimen.root.rotation.y = 1.15
  }
}
scene.add(specimen.root)
camera.updateProjectionMatrix()
declare global {
  interface Window {
    __clipLengths?: Record<string, number>
    __setSpecimenPose?: (name: string, time: number) => void
    __stats?: { animal: Cost; scene: Cost; plants: Record<string, Cost> }
  }
}
const animal = meshCost(specimen.root)
function frame(time: number) {
  lighting.update(time)
  specimen.setPose(clip, time)
  renderer.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  window.__stats = { animal, plants, scene: { triangles, calls } }
}
if (frozen !== null) {
  if (studio) {
    window.__clipLengths = Object.fromEntries(specimen.clips.map((name) => [name, specimen.clipLength(name)]))
    window.__setSpecimenPose = (name, time) => {
      if (!specimen.clips.includes(name) || !Number.isFinite(time) || time < 0) throw new Error('Invalid specimen pose')
      window.__viewerReady = false
      clip = name
      query.set('clip', name)
      query.set('t', String(time))
      history.replaceState(null, '', '?' + query)
      document.querySelector('#subtitle')!.textContent = 'Apex tyrannosaur  ·  ' + name
      document.querySelector('#reading')!.textContent = name.toUpperCase()
      frame(time)
      requestAnimationFrame(() => {
        window.__viewerReady = true
      })
    }
  }
  frame(t)
  requestAnimationFrame(() => {
    window.__viewerReady = true
  })
} else {
  const start = performance.now()
  renderer.setAnimationLoop((now) => frame((now - start) / 1000))
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  })
}
