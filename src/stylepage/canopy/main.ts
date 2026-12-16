import * as T from 'three'
import { assets } from '../../assets/style/canopy/index.ts'
import { atmosphere, habitat } from './landscape.ts'

const registry = new Map(assets.map((def) => [def.name, def]))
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
  link.href = '?view=' + id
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
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
document.querySelector('#field')!.append(renderer.domElement)
const scene = new T.Scene()
scene.background = new T.Color(studio ? '#d5d8ba' : dusk ? '#cead67' : '#abd8c8')
scene.fog = new T.Fog(
  studio ? '#dddeca' : dusk ? '#c5ad77' : '#a8d6ca',
  view === 'builder' ? 52 : studio ? 14 : dusk ? 8 : 13,
  view === 'builder' ? 146 : studio ? 48 : dusk ? 95 : 122,
)
const camera = new T.PerspectiveCamera(43, innerWidth / innerHeight, .09, 450)
const sun = new T.DirectionalLight(dusk ? '#ffd181' : '#fff0cf', dusk ? 2.40 : 2.30)
sun.position.set(...(dusk ? [-23, 17, -53] : [28, 44, 23]) as [number, number, number])
sun.castShadow = true
const r = studio ? 11 : 32
Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .5, far: 143 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias = -.00030
sun.shadow.normalBias = .028
sun.shadow.mapSize.set(2048, 2048)
scene.add(sun, new T.HemisphereLight(dusk ? '#d6d7bc' : '#def5ff', dusk ? '#68615a' : '#8e9e91', dusk ? 1.12 : 1.18))
if (!dusk) {
  const rim = new T.DirectionalLight('#d0f4f2', .68)
  rim.position.set(-24, 16, -30)
  scene.add(rim)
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
  camera.position.set(14.4, 4.55, 5.6)
  camera.lookAt(0, 2.54, -.75)
  camera.fov = 34.5
} else {
  atmosphere(scene, dusk)
  habitat(scene, registry, dusk)
  if (view === 'builder') {
    camera.position.set(11.5, 52, 33.9)
    camera.lookAt(-1.4, 0, 1.5)
    camera.fov = 45.5
    specimen.root.position.set(2, 0, 2.9)
    specimen.root.rotation.y = -1.12
  } else if (view === 'eye-day') {
    camera.position.set(7.7, 3.54, 17.7)
    camera.lookAt(4.9, 2.95, 7.7)
    camera.fov = 49
    specimen.root.position.set(5.2, 0, 7.9)
    specimen.root.rotation.y = -.91
  } else if (view === 'eye-breach') {
    camera.position.set(-20.43, 1.7, 6.32)
    camera.lookAt(-14.3, 3.43, 6.43)
    camera.fov = 64.5
    specimen.root.position.set(-12.53, 0, 5.08)
    specimen.root.rotation.y = -1.17
  } else {
    camera.position.set(17.3, 1.7, -8.05)
    camera.lookAt(-7.3, 2.25, -9.45)
    camera.fov = 32
    specimen.root.position.set(-7.48, 0, -9.5)
    specimen.root.rotation.y = 1.0
  }
  if (dusk) {
    const beacon = new T.PointLight('#ff5136', 12, 22, 2)
    beacon.position.set(-20.6, 4.72, 7.58)
    scene.add(beacon)
    const fill = new T.DirectionalLight('#f2c799', 1.02)
    fill.position.set(5, 4, 6)
    scene.add(fill)
  }
}
scene.add(specimen.root)
camera.updateProjectionMatrix()
type Cost = { triangles: number; calls: number }
declare global {
  interface Window {
    __setSpecimenPose?: (name: string, time: number) => void
    __stats?: { animal: Cost; scene: Cost }
  }
}
const animal: Cost = { triangles: 0, calls: 0 }
specimen.root.traverse((n) => {
  if (!(n instanceof T.Mesh)) return
  animal.triangles += (n.geometry.index?.count ?? n.geometry.getAttribute('position').count) / 3
  animal.calls += Array.isArray(n.material) ? n.geometry.groups.length : 1
})
function frame(time: number) {
  specimen.setPose(clip, time)
  renderer.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  window.__stats = { animal: { ...animal }, scene: { triangles, calls } }
}
if (frozen !== null) {
  if (studio) {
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
