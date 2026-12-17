import * as T from 'three'
import { listAssets } from '../assets/registry.ts'
import { builderDay } from '../gfx/lighting.ts'

/** 1.8 m keeper in work boots and a brimmed hat. */
export function keeper() {
  const group = new T.Group()
  const blue = '#456779',
    trousers = '#414d48',
    skin = '#ae785a'
  function oval(at: number[], radius: number[], color: string) {
    const mesh = new T.Mesh(new T.SphereGeometry(1, 12, 10), new T.MeshStandardMaterial({ color }))
    mesh.scale.fromArray(radius)
    mesh.position.fromArray(at)
    mesh.castShadow = true
    group.add(mesh)
  }
  oval([0, 1.21, 0], [0.221, 0.324, 0.136], blue)
  oval([0, 0.929, 0], [0.195, 0.136, 0.132], trousers)
  oval([0, 1.61, 0.012], [0.106, 0.148, 0.109], skin)
  oval([0, 1.727, 0], [0.168, 0.022, 0.17], '#beaa7d')
  oval([0, 1.748, 0], [0.12, 0.052, 0.123], '#a09168')
  for (const s of [-1, 1]) {
    oval([s * 0.108, 0.544, 0], [0.089, 0.409, 0.1], trousers)
    oval([s * 0.108, 0.094, 0.033], [0.09, 0.094, 0.139], '#423e37')
    oval([s * 0.207, 1.267, 0], [0.077, 0.17, 0.08], blue)
    oval([s * 0.249, 1.039, 0.013], [0.06, 0.183, 0.063], skin)
  }
  return group
}

/** Shared orthographic projection makes lengths and heights comparable across the row. */
export function lineup(scene: T.Scene, renderer: T.WebGLRenderer) {
  const animals = listAssets()
    .filter((a) => a.name.startsWith('animal.'))
    .sort((a, b) => b.size[2] - a.size[2])
  const keep = keeper()
  const row: { center: number; name: string }[] = []
  let length = 0
  for (const def of animals) {
    const instance = def.make()
    instance.setPose('idle', 0)
    instance.root.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(instance.root, true)
    instance.root.position.z = -length - box.max.z
    scene.add(instance.root)
    const width = box.max.z - box.min.z
    row.push({ center: length + width / 2, name: def.name.slice(7) })
    length += width + 0.85
  }
  keep.position.z = -length
  scene.add(keep)
  const lighting = builderDay(scene)
  scene.fog = null
  lighting.sky.visible = false
  scene.background = new T.Color('#e0e4d4')
  const floor = new T.Mesh(
    new T.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#bec5a7' }),
  )
  floor.position.z = -length / 2
  floor.receiveShadow = true
  scene.add(floor)
  const half = (length + 3) * 0.5,
    h = (half * innerHeight) / innerWidth
  const camera = new T.OrthographicCamera(-half, half, h, -h, 0.1, 160)
  camera.position.set(55, 5.9, -length / 2)
  camera.lookAt(0, 2.1, -length / 2)
  camera.updateMatrixWorld()
  const label = (value: string, x: number, y: number) => {
    const node = document.createElement('span')
    node.className = 'line-label'
    node.textContent = value
    node.style.left = x + '%'
    node.style.top = y + '%'
    document.body.append(node)
  }
  // Two baselines keep the short animals' names legible at true scale.
  row.forEach(({ name, center }, i) => {
    const p = new T.Vector3(0, -0.48, -center).project(camera)
    label(name.charAt(0).toUpperCase() + name.slice(1), 50 + 50 * p.x, 50 - 50 * p.y + (i % 2) * 5)
  })
  label('1.8 m', 50 + 50 * new T.Vector3(0, 0, -length).project(camera).x, 47)
  const ruler = document.createElement('div')
  ruler.className = 'scale-rule'
  ruler.style.width = (100 * 5) / (2 * half) + '%'
  ruler.textContent = '5 m'
  document.body.append(ruler)
  renderer.render(scene, camera)
}

/** Flock study on the same paddock grass as the individual plan views. */
export function flock(scene: T.Scene, renderer: T.WebGLRenderer) {
  const animal = listAssets().find((d) => d.name === 'animal.gallimimus')!
  for (const ground of ['ground.park', 'ground.pen']) {
    scene.add(
      listAssets()
        .find((d) => d.name === ground)!
        .make().root,
    )
  }
  const lighting = builderDay(scene)
  lighting.update(0.6)
  const stations = [
    [-2.6, -3.8, 0.97, 0.09],
    [0.6, -3.4, 1.06, 0.44],
    [3.4, -1.3, 0.91, 0.76],
    [-2.9, 1.5, 1.02, 0.6],
    [0.4, 2.1, 0.88, 0.22],
    [2.8, 4.6, 0.96, 0.87],
  ] as const
  for (const [i, [x, z, scale, phase]] of stations.entries()) {
    const bird = animal.make()
    bird.root.position.set(x, 0, z)
    bird.root.rotation.y = -0.32 + 0.32 * Math.sin(i * 2.8)
    bird.root.scale.setScalar(scale)
    bird.setPose('run', phase * bird.clipLength('run'))
    bird.root.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      const original = node.material as T.MeshStandardMaterial
      const finish = original.clone()
      finish.onBeforeCompile = original.onBeforeCompile
      finish.customProgramCacheKey = original.customProgramCacheKey
      finish.color.set(['#ffead2', '#ffefd8', '#ffdfc8', '#fff6df', '#f2ebff', '#ffe8bc'][i]!)
      node.material = finish
    })
    scene.add(bird.root)
  }
  const camera = new T.PerspectiveCamera(37, innerWidth / innerHeight, 0.05, 200)
  camera.position.set(13, 8.6, 8.4)
  camera.lookAt(0, 1, 0)
  renderer.render(scene, camera)
}
