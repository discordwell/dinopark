// The slipped saddle (R434, 650; src/assets/looks/brochure/field/saddle.ts) on the night's own bodies of those who wear it, photographed in Node with no browser, in seconds:
//   node tools/look/saddle-pieces.ts [folder]
// Of each a picture by day from its near side with a person's outline, one of its other side, and one from fourteen metres before the low sky, which is how it is come upon.
import * as T from 'three'
import { createServer } from 'vite'
import { shoot } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { SADDLED, slipped } from '../../src/assets/looks/brochure/field/saddle.ts'

const dir = process.argv[2] ?? 'shots/saddle', press = { night: true, stock: undefined } as unknown as Press
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { getAsset } = (await server.ssrLoadModule('/src/assets/registry.ts')) as typeof import('../../src/assets/registry.ts'), { assetSpec } = (await server.ssrLoadModule('/src/contract/asset-names.ts')) as typeof import('../../src/contract/asset-names.ts')
const { makeHorror } = (await server.ssrLoadModule('/src/game/horror/index.ts')) as typeof import('../../src/game/horror/index.ts')

/** The night's body of a kind as it stands, its skin laid out flat. */
function bodyOf(species: string): T.Object3D {
  const asset = `animal.${species}` as 'animal.triceratops', camera = new T.PerspectiveCamera(52, 16 / 9, 0.09, 34), root = new T.Group(), out = new T.Group()
  camera.position.set(0, 1.65, 0)
  camera.lookAt(0, 1.65, 10)
  camera.updateMatrixWorld(true)
  const horror = makeHorror({ camera, root, viewport: new T.Vector2(320, 180), still: [], scenery: {} } as never), a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
  root.add(a.root)
  horror.begin({ camera: { at: { x: 0, y: 1.65, z: -12 }, yaw: 0, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, entities: [], lamps: [], lighting: 'breachNight', rain: true, hud: {}, sounds: [], moments: [], glints: [] } as never, 1)
  a.setPose('idle', 1)
  horror.animal({ key: 'actor:1', asset, at: { x: 0, y: 0, z: 0 }, facing: 0, clip: 'idle', clipTime: 1, scale: 1, length: null, tint: 'none' } as never, a)
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    const m = o as T.SkinnedMesh
    if (m.isSkinnedMesh !== true) return
    const from = m.geometry.index === null ? m.geometry : m.geometry.toNonIndexed(), p = from.getAttribute('position'), v = new T.Vector3(), at: number[] = []
    for (let i = 0; i < p.count; i++) {
      const k = m.geometry.index === null ? i : m.geometry.index.getX(i)
      v.fromBufferAttribute(m.geometry.getAttribute('position') as T.BufferAttribute, k)
      m.applyBoneTransform(k, v)
      v.applyMatrix4(m.matrixWorld).toArray(at, at.length)
    }
    const flat = new T.BufferGeometry()
    flat.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    flat.setAttribute('paint', new T.Float32BufferAttribute(Array.from({ length: p.count }, () => [0.36, 0.42, 0.44, 0]).flat(), 4))
    out.add(new T.Mesh(flat))
  })
  return out
}
const cut = (draw: (m: Cut) => void): { readonly o: T.Object3D; readonly n: number } => { const m = new Cut(press); draw(m); return { n: m.vertexCount / 3, o: m.finish() } }
const floor = cut((m) => m.quad('#4a4a3c', [-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60])).o, sky = cut((m) => m.wash('#8a5a34', '#1d2a33', [-60, 0, -34], [60, 0, -34], [60, 13, -34], [-60, 13, -34])).o
const him = cut((m) => m.box('#c9b98f', -3.2, 0.875, 1.5, 0.26, 1.75, 0.42)).o, S = { width: 640, height: 400 }
for (const on of SADDLED) {
  const body = bodyOf(on.species), saddle = cut((m) => slipped(m, on)), far = on.species === 'diplodocus' ? 1.7 : 1
  console.log(`${on.species}: ${saddle.n} triangles`)
  shoot(`${dir}/${on.species}-left.png`, [floor, him, body, saddle.o], { ...S, eye: [-7 * far, 2.2 * far, 3], at: [0, 1.9 * far, 0], fov: 52, light: 'day' })
  shoot(`${dir}/${on.species}-right.png`, [floor, body, saddle.o], { ...S, eye: [7 * far, 2.2 * far, 3], at: [0, 1.9 * far, 0], fov: 52, light: 'day' })
  const turned = new T.Group()
  turned.add(body.clone(), saddle.o.clone())
  turned.rotation.y = 1.2
  shoot(`${dir}/${on.species}-far.png`, [floor, sky, turned], { ...S, eye: [1, 1.65, 14 * far], at: [0, 2.2 * far, 0], fov: 52, light: 'day' })
}
await server.close()
