import * as T from 'three'
import { Cut, PI, tau, tile, type V } from '../../assets/looks/brochure/ink.ts'
import { hall, hallPoint, hallX, hallZ, yaw } from '../../assets/looks/brochure/hall.ts'
import { type Light, printShop } from '../../assets/looks/brochure/press.ts'
import { enclosure, lamps, promenade } from '../../assets/looks/brochure/rail.ts'
import { terrain, planting } from '../../assets/looks/brochure/grounds.ts'
import { tyrant, paceRadius, lapSeconds } from '../../assets/looks/brochure/crown.ts'
import { guest } from '../../assets/looks/brochure/guest.ts'

const params = new URLSearchParams(location.search),
  view = params.get('view') ?? 'builder',
  pair = view === 'pair'
const frozen = params.get('t')
if (
  !['builder', 'builder-near', 'builder-far', 'breach-center', 'breach-gate', 'breach-path', 'pair'].includes(view)
)
  throw Error('Unknown view')
if (frozen !== null && (!Number.isFinite(+frozen) || +frozen < 0)) throw Error('Expected a nonnegative time')

function local(x: number, y: number, z: number): V {
  const [a, b] = hallPoint(x, z)
  return [a, y, b]
}

function picture(night: boolean) {
  const renderer = new T.WebGLRenderer({
    antialias: !night,
    stencil: !night,
    preserveDrawingBuffer: frozen !== null,
  })
  const canvas = renderer.domElement
  if (night) canvas.className = 'night'
  document.body.append(canvas)
  const scene = new T.Scene()
  const lights: Light[] = [
    ...lamps.map(([x, z], i): Light => [x, 4.88, z, i === 3 || i === 4 ? 0 : 8]),
    [...local(-2, 3.51, 7.61), 6],
    [...local(4.34, 3.51, 7.6), -6],
    [...local(-4.81, 7.81, 7.04), 3],
    [...local(1, 9.1, 7.66), 3.7],
    [-4.34, 6.32, 18.53, -5],
    [4.34, 6.32, 18.53, -5],
    [3.79, 5.68, 18.77, 7],
    [-3.5, 3.75, 20.74, -1.8],
  ]
  const { press, viewport, contacts, bytes } = printShop(night, lights)
  const ground = new Cut(press),
    rail = new Cut(press),
    trees = new Cut(press)
  terrain(ground)
  let sky: T.Mesh | undefined
  if (night) {
    const dome = new T.SphereGeometry(38, 18, 12)
    const paint = new T.BufferAttribute(new Float32Array(dome.attributes.position!.count * 4), 4)
    for (let i = 0; i < paint.count; i++) paint.setW(i, tile.sky)
    dome.setAttribute('paint', paint)
    sky = new T.Mesh(dome, press.stock)
    scene.add(sky)
  }
  enclosure(rail)
  promenade(rail)
  planting(trees)
  const center = hall(press),
    apex = tyrant(press)
  center.root.position.set(hallX, 0, hallZ)
  center.root.rotation.y = yaw
  scene.add(ground.finish(false), rail.finish(), trees.finish(), center.root, apex.root)
  const walkers = Array.from({ length: night ? 1 : 28 }, (_, i) => guest(press, i))
  if (night) scene.add(walkers[0]!.root)
  // Instances of each outfit share five rigid buffers, with separate walking phases.
  const runs: { mesh: T.InstancedMesh; bones: T.Object3D[] }[] = []
  if (!night)
    for (let v = 0; v < 4; v++) {
      const copies = walkers.filter((_, j) => j % 4 === v)
      const parts = copies.map(({ root }) => {
        const meshes: T.Mesh[] = []
        root.traverse((o) => {
          if (o instanceof T.Mesh) meshes.push(o)
        })
        return meshes
      })
      parts[0]!.forEach((part, i) => {
        const mesh = new T.InstancedMesh(part.geometry, part.material, copies.length)
        mesh.renderOrder = part.renderOrder
        mesh.frustumCulled = false
        runs.push({ mesh, bones: parts.map((list) => list[i]!) })
        scene.add(mesh)
      })
    }
  const camera = night ? new T.PerspectiveCamera() : new T.OrthographicCamera()
  function resize() {
    const w = innerWidth / (pair ? 2 : 1),
      h = innerHeight,
      aspect = w / h
    if (camera instanceof T.PerspectiveCamera) {
      renderer.setSize(Math.round(270 * aspect), 270, false)
      camera.near = 0.09
      camera.far = 40
      camera.aspect = aspect
      if (view === 'breach-path') {
        camera.fov = 54
        camera.position.set(-14.5, 1.644, 23.85)
        camera.lookAt(4, 2.04, 24)
      } else if (view === 'breach-gate') {
        camera.fov = 54
        camera.position.set(1.59, 1.644, 26.1)
        camera.lookAt(0.04, 2.83, 18.71)
      } else {
        camera.fov = pair ? 70 : 54
        camera.position.set(...local(pair ? 0.75 : 4.1, 1.644, pair ? 20.27 : 20.2))
        camera.lookAt(...local(0, 5.69, 5.68))
      }
    } else {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
      renderer.setSize(w, h, false)
      const near = pair || view === 'builder-near'
      const width = pair ? 29 : near ? 39 : view === 'builder-far' ? 158 : 79
      const half = width * 0.5
      Object.assign(camera, {
        left: -half,
        right: half,
        top: half / aspect,
        bottom: -half / aspect,
        near: 1,
        far: 410,
      })
      const target = near ? new T.Vector3(...local(0, 0, 0)) : new T.Vector3(-10.65, 0, 10.65)
      camera.position.copy(target).add(new T.Vector3(100, Math.sqrt(2 / 3) * 100, 100))
      camera.lookAt(target)
    }
    sky?.position.copy(camera.position)
    camera.updateProjectionMatrix()
    renderer.getDrawingBufferSize(viewport)
  }
  resize()
  return {
    resize,
    frame(t: number) {
      if (night) {
        apex.root.position.set(-2.82, 0, 14.61)
        apex.root.rotation.y = 0.84
        apex.setPose('roar', t)
        const g = walkers[0]!
        g.root.position.set(5.22, 0.05, 24.91)
        g.root.rotation.y = -PI / 2
        g.setPose('idle', 0)
        contacts.set(apex.root.position.x, apex.root.position.z, g.root.position.x, g.root.position.z)
      } else {
        const a = (t * tau) / lapSeconds + 0.29
        apex.root.position.set(-4.8 + paceRadius * Math.cos(a), 0, 1.59 + paceRadius * Math.sin(a))
        apex.root.rotation.y = -a
        apex.setPose('walk', t)
        walkers.forEach((g, i) => {
          const lane = (i % 2 ? 1 : -1) * (0.58 + ((i * 1.17) % 1.47))
          const pace = (distance: number, offset: number) => {
            const p = (offset + 1.26 * t) % (2 * distance)
            return { d: Math.min(p, 2 * distance - p), dir: p < distance ? 1 : -1 }
          }
          if (i < 18) {
            const { d, dir } = pace(45, i * 4.93 + 5)
            g.root.position.set(d - 21, 0.046, 24 + lane)
            g.root.rotation.y = (dir * PI) / 2
          } else if (i < 23) {
            const { d, dir } = pace(31, (i - 18) * 10.1 + 1)
            g.root.position.set(-22 + lane * 0.65, 0.046, d - 14)
            g.root.rotation.y = dir > 0 ? 0 : PI
          } else {
            const { d, dir } = pace(8, (i - 23) * 5.69 + 0.41)
            g.root.position.set(
              ...local((i - 25) * 1.38, 0.064 + Math.min(0.23, Math.max(0, 2.8 - d) * 0.105), 6.3 + d),
            )
            g.root.rotation.y = yaw + (dir > 0 ? 0 : PI)
          }
          g.setPose('walk', t + i * 0.13)
          g.root.updateMatrixWorld()
        })
        for (const { mesh, bones } of runs) {
          bones.forEach((node, i) => mesh.setMatrixAt(i, node.matrixWorld))
          mesh.instanceMatrix.needsUpdate = true
        }
      }
      if (night) press.stock.uniforms.time!.value = t
      renderer.render(scene, camera)
      const { triangles, calls } = renderer.info.render
      return { triangles, calls, textureBytes: bytes }
    },
  }
}
const scenes = pair ? [picture(false), picture(true)] : [picture(view.startsWith('breach'))]
function frame(t: number) {
  const scene = { triangles: 0, calls: 0, textureBytes: 0 }
  for (const pic of scenes) {
    const stats = pic.frame(t)
    scene.triangles += stats.triangles
    scene.calls += stats.calls
    scene.textureBytes += stats.textureBytes
  }
  Object.assign(window, { __stats: { ...scene, scene } })
}
if (frozen !== null) {
  frame(+frozen)
  requestAnimationFrame(() => (window.__viewerReady = true))
} else {
  addEventListener('resize', () => scenes.forEach((pic) => pic.resize()))
  let start: number | undefined
  function animate(time: number) {
    start ??= time
    frame((time - start) * 0.001)
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}
