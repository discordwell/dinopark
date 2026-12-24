// The glass tunnel's pieces by the day's own light and camera, and at night from within: look-tunnel.html?view=pen|gate|dark
//   view=pen: through a pen of 72 m, &kind=animal.velociraptor &rise=10.8 (it comes in over the walk), &curve=1, &ride=line, &blinds=1, &half= &x= &z= &inks=cream,red (frame, trim)
//   view=dark: a person in it at night, &look=along|side|gate|floor, &broken=0..3 (the pane beside him), &kind=animal.velociraptor (outside it)
// Writes nothing; tools/look/ride-sheet.ts photographs it.
import * as T from 'three'
import { batchCopies, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { Cut, instance, type V } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { COASTER_ART, coaster } from '../../assets/looks/brochure/coaster/index.ts'
import { gondola, lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { TUNNEL_ART, tunnel, type Broken, type Side, type TunnelSpot } from '../../assets/looks/brochure/tunnel/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { ribsAlong } from '../../game/builder/tunnelScene.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createIsoCamera } from '../../gfx/rigs/iso.ts'

const q = new URLSearchParams(location.search), view = q.get('view') ?? 'pen', dark = view === 'dark'
const num = (k: string, d: number): number => Number(q.get(k) ?? d), kind = (q.get('kind') ?? 'animal.velociraptor') as AssetName
const [f, t] = (q.get('inks') ?? 'cream,red').split(',').map((n) => lineInk[n as keyof typeof lineInk]), ink = { frame: f!, trim: t! }
const stock = lookStock(dark ? 'breach' : 'builder'), scene = new T.Scene()

/** Its middle: straight along X through a pen of three squares, or a quarter round in it; in over the walk where `rise` says so. */
const long = 72, rise = num('rise', 0), curve = q.get('curve') === '1'
const spots = Array.from({ length: 33 }, (_, i): TunnelSpot => {
  const u = i / 32, end = Math.min(u, 1 - u) * long, up = end >= 12 ? 0 : (() => { const k = end / 12; return rise * 0.6 * (1 - k * k * (3 - 2 * k)) })()
  if (!curve) return { at: [u * long - long / 2, 0, 0], ahead: [1, 0, 0], right: [0, 0, 1], rise: up }
  const a = (u * Math.PI) / 2, R = 44
  return { at: [-36 + Math.sin(a) * R, 0, 36 - R + (1 - Math.cos(a)) * R - 28], ahead: [Math.cos(a), 0, Math.sin(a)], right: [-Math.sin(a), 0, Math.cos(a)], rise: up }
})
const ribs = ribsAlong(spots), back = (s: TunnelSpot): TunnelSpot => ({ at: s.at, rise: s.rise, ahead: s.ahead.map((x) => -x) as V, right: s.right.map((x) => -x) as V })
const skin = (g: T.BufferGeometry, opacity: number): T.Mesh => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false, side: T.DoubleSide, forceSinglePass: true })); m.renderOrder = 3; return m }

if (!dark) {
  const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
  renderer.setSize(innerWidth, innerHeight)
  document.body.append(renderer.domElement)
  scene.background = new T.Color('#20b9cc')
  stock.setLights({ sun: [-0.49, 0.55, 0.71], time: 1.3 })
  const half = num('half', view === 'gate' ? 18 : 46), cx = num('x', view === 'gate' ? 36 : 0), cz = num('z', 0)
  const still = new T.Group(), moving = new T.Group(), ground = new T.Group()
  scene.add(ground, still, moving)
  const cut = (draw: (m: Cut) => void): AssetInstance => { const m = new Cut(stock); draw(m); return instance(m.finish()) }
  const g = new Cut(stock)
  flat(g, '#9fd08f', 0, -0.02, 0, 900, 900)
  flat(g, '#3dbb6b', 0, 0.03, 0, 72, 72)
  if (rise) for (const s of [-1, 1]) flat(g, '#f0d29a', s * 48, 0.04, 0, 24, 120)
  for (let i = 0; i < 26; i++) g.disc(i % 2 ? '#35ad60' : '#55c977', ((i * 37) % 64) - 32, 0.05, ((i * 23) % 64) - 32, 3 + (i % 4), 2 + (i % 3), 8, 0.2)
  for (const e of [-1, 1]) for (let k = -6; k <= 6; k++) { g.box('#fff5d5', k * 6, 1.6, e * 36, 0.5, 3.2, 0.5); g.box('#fff5d5', e * 36, 1.6, k * 6, 0.5, 3.2, 0.5) }
  for (const e of [-1, 1]) for (const y of [1.2, 2.6]) { g.box('#2d6e57', 0, y, e * 36, 72, 0.16, 0.16); g.box('#2d6e57', e * 36, y, 0, 0.16, 0.16, 72) }
  ground.add(g.finish(false))
  const tint = { train: lineInk.red, rails: lineInk.gold, posts: lineInk.cream }, line = q.get('ride') === 'line'
  still.add(cut((m) => {
    tunnel.frame(m, spots, ribs, ink)
    if (q.get('blinds') === '1') tunnel.blinds(m, spots, ink)
    tunnel.gate(m, spots[0]!, ink)
    tunnel.gate(m, back(spots.at(-1)!), ink)
    if (!line) coaster.track(m, 'timber', spots.map((s) => ({ at: [s.at[0], TUNNEL_ART.floorM + s.rise, s.at[2]] as V, ahead: s.ahead, right: s.right, up: [0, 1, 0] as V })), tint)
    else for (const o of [-3.2, 3.2]) m.beam('#123849', [-36, 5.2, o], [36, 5.2, o], 0.4)
  }).root)
  const cars = Array.from({ length: line ? 4 : 7 }, (_, k) => {
    const a = line ? gondola.cabin(stock, 'closed', { cabins: lineInk.red, towers: lineInk.cream, lamps: lineInk.gold }) : coaster.car(stock, k === 0, tint), s = spots[line ? 5 + k * 7 : 23 - Math.round((k * COASTER_ART.carM * 32) / long)]!
    a.root.position.set(s.at[0], line ? 5.2 : TUNNEL_ART.floorM + s.rise, s.at[2] + (line ? (k % 2 ? -3.2 : 3.2) : 0))
    a.root.rotation.y = Math.atan2(s.ahead[0], s.ahead[2])
    return { key: line || k ? 'car' : 'front', asset: a }
  })
  moving.add(batchCopies(cars).root)
  const beast = getAsset(kind, assetSpec(kind).size, 0)
  beast.setPose('idle', 0.4)
  beast.root.position.set(num('ax', 6), num('ay', 0), num('az', 14))
  beast.root.rotation.y = num('turn', Math.PI)
  beast.root.scale.setScalar(num('grow', 5))
  moving.add(beast.root)
  if (q.get('blinds') !== '1') scene.add(skin(tunnel.panes(ribs), 0.42))
  scene.updateMatrixWorld(true)
  scene.add(shadowPass([still]).mesh, shadowPass([moving]).mesh)
  const camera = createIsoCamera(), aspect = innerWidth / innerHeight
  Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half, near: 1, far: 9000 })
  const off = new T.Vector3(Math.cos(Math.PI / 6) * Math.SQRT1_2, 0.5, Math.cos(Math.PI / 6) * Math.SQRT1_2).multiplyScalar(3000)
  camera.position.set(cx + off.x, off.y, cz + off.z)
  camera.lookAt(cx, 3, cz)
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
  document.title = `${view} ${renderer.info.render.calls} calls ${renderer.info.render.triangles} triangles`
} else {
  // At night all of it at half its size, about where he stands: a metre is a metre again.
  const night = new T.WebGLRenderer({ preserveDrawingBuffer: true }), print = createNightPrint(night), broken = num('broken', 0) as Broken, look = q.get('look') ?? 'along'
  document.body.append(night.domElement)
  print.fit(innerWidth, innerHeight)
  const m = new Cut(stock), mine = 5
  m.at([0, 0, 0], 0, () => {
    tunnel.frame(m, spots, ribs, ink)
    tunnel.gate(m, spots[0]!, ink)
    tunnel.gate(m, back(spots.at(-1)!), ink)
    for (let i = 0; i + 1 < ribs.length; i++) for (const s of [-1, 1] as const) tunnel.cracks(m, ribs[i]!, ribs[i + 1]!, s, i === mine && s === 1 ? broken : i === mine + 2 && s === -1 ? 1 : 0, i * 2 + (s > 0 ? 1 : 0))
  }, 0.5)
  const g = new Cut(stock)
  flat(g, '#4d7a52', 0, 0, 0, 120, 120)
  scene.add(m.finish(), g.finish(), lookStock('breach').atmosphere())
  const panes = skin(tunnel.panes(ribs, (i: number, s: Side) => i === mine && s === 1 && broken === 3), 0.13)
  panes.scale.setScalar(0.5)
  scene.add(panes)
  const beast = getAsset(kind, assetSpec(kind).size, 0, 'breach')
  beast.setPose('idle', 0.4)
  beast.root.position.set(num('ax', 0.6), 0, num('az', 5.2))
  beast.root.rotation.y = num('turn', Math.PI)
  scene.add(beast.root)
  const eye = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, innerWidth / innerHeight, NIGHT_PRINT.near, NIGHT_PRINT.far)
  if (look === 'gate') { eye.position.set(-24, 1.72, 2); eye.lookAt(-14, 2, 0) } else if (look === 'side') { eye.position.set(0, 1.8, -1.6); eye.lookAt(0.4, 1.7, 3) } else if (look === 'floor') { eye.position.set(-1.6, 1.7, -1); eye.lookAt(0.4, 0.2, 2.2) } else { eye.position.set(-10, 1.8, 0); eye.lookAt(0, 1.7, 0.4) }
  eye.updateMatrixWorld(true)
  scene.updateMatrixWorld(true)
  lookStock('breach').setLights({ ...NIGHT_PRINT.lighting, lamps: [[eye.position.x + 1, 2.2, eye.position.z, num('lamp', 5)]], time: 1.1, viewport: [320, 200] })
  print.render(scene, eye)
  document.title = `${view} ${look}`
}
document.body.dataset.ready = '1'
