// The cliffs' pieces by the day's own light and camera, each hand's: look-cliffs.html?hand=a|b&view=heart|flyers|pieces|gorge
//   &half=120 half the view's height in metres, &x= &z= its middle, &t= seconds. Writes nothing; tools/areas/cliff-sheet.ts photographs it.
import * as T from 'three'
import { batchCopies, guestScale, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { areaPiece } from '../../assets/looks/brochure/areas/hearts.ts'
import { hand as handA } from '../../assets/looks/brochure/areas/cliffs/a/index.ts'
import { hand as handB } from '../../assets/looks/brochure/areas/cliffs/b/index.ts'
import { drawNet, type Pin } from '../../assets/looks/brochure/areas/cliffs/net.ts'
import { CLIFF, sunk, unsunk, type FlyerClip } from '../../assets/looks/brochure/areas/cliffs/seam.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { createIsoCamera } from '../../gfx/rigs/iso.ts'

const q = new URLSearchParams(location.search)
const hand = q.get('hand') === 'a' ? handA : handB
const view = q.get('view') ?? 'heart', num = (k: string, d: number): number => Number(q.get(k) ?? d)
const defaults: Record<string, [number, number, number]> = { heart: [130, 0, 20], flyers: [15, 0, 0], pieces: [62, 0, 0], gorge: [62, 0, 6] }
const [h0, x0, z0] = defaults[view] ?? defaults.heart!
const half = num('half', h0!), cx = num('x', x0!), cz = num('z', z0!), t = num('t', 1.3)

const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = false
document.body.append(renderer.domElement)
const scene = new T.Scene(), stock = lookStock('builder')
scene.background = new T.Color('#20b9cc')
stock.setLights({ sun: [-0.49, 0.55, 0.71], time: t })
const still = new T.Group(), moving = new T.Group(), ground = new T.Group()
scene.add(ground, still, moving)
const lawn = new Cut(stock)
flat(lawn, '#9fd08f', 0, -0.02, 0, 900, 900)
for (let i = 0; i < 90; i++) lawn.disc(i % 2 ? '#8cc487' : '#b8dca0', ((i * 137) % 760) - 380, 0, ((i * 91) % 760) - 380, 14 + (i % 5) * 8, 9 + (i % 4) * 5, 9, 0.2)
ground.add(lawn.finish(false))
const put = (a: AssetInstance, x: number, z: number, y = 0, turn = 0, s = 1): AssetInstance => { a.root.position.set(x, y, z); a.root.rotation.y = turn; a.root.scale.setScalar(s); still.add(a.root); return a }
const cut = (draw: (m: Cut) => void): AssetInstance => { const m = new Cut(stock); draw(m); return instance(m.finish()) }
const none = { n: false, e: false, s: false, w: false }
const people: { key: string; asset: AssetInstance }[] = []
const guest = (x: number, z: number, y: number, facing: number, i: number, clip = 'wave'): void => { const a = getAsset('person.guest', assetSpec('person.guest').size, i % 12); a.root.position.set(x, y, z); a.root.rotation.y = facing; a.root.scale.setScalar(guestScale(half)); a.setPose(clip, i * 0.3); people.push({ key: 'person.guest', asset: a }) }
const birds: { key: string; asset: AssetInstance }[] = []
const grow = Math.min(3.2, Math.max(1, half / 30))
const bird = (clip: FlyerClip, x: number, y: number, z: number, turn: number, at: number, dye: string | null = null, bank = 0, pitch = 0, s = grow): void => {
  const a = hand.flyer(stock, dye)
  const [px, py, pz] = unsunk(x, y, z, CLIFF.gorge.deepM)
  a.root.position.set(px, py, pz); a.root.rotation.set(pitch, turn, bank, 'YXZ'); a.root.scale.setScalar(s); a.setPose(clip, at)
  birds.push({ key: `flyer:${dye}`, asset: a })
}
const drawGorge = (x = 0, z = 0): void => {
  const m = new Cut(stock); hand.gorge(m)
  const g = sunk(m.finish(false) as T.Mesh, hand.opening, CLIFF.gorge.deepM); g.position.set(x, 0, z); ground.add(g)
  put(cut((c) => hand.rim(c)), x, z)
}
let nets: ReturnType<typeof drawNet> = null

if (view === 'flyers') {
  const clips: FlyerClip[] = ['flap', 'flap', 'flap', 'flap', 'glide', 'dive', 'stand', 'hang']
  clips.forEach((c, i) => { const a = (i % 4) * 7.4 - 11, b = Math.floor(i / 4) * 11 - 6; bird(c, a + b, c === 'stand' || c === 'hang' ? 0.1 : 5, -a + b, i > 3 ? 0.8 : 0.4 + i * 0.5, i < 4 ? i * 0.25 : 1, i === 7 ? '#a1ef24' : null, 0, 0, 1) })
} else if (view === 'pieces') {
  put(cut((m) => hand.crag(m, 1, none)), -66, 14); put(cut((m) => hand.crag(m, 2, { ...none, e: true })), -36, -40); put(cut((m) => hand.crag(m, 3, { ...none, w: true })), -12, -40)
  put(cut((m) => hand.mast(m)), -66, 14, CLIFF.cragTopM); put(cut((m) => hand.lookout(m)), 24, 24, 0, num('turn', 0)); put(areaPiece('barn'), 66, -40)
  for (let i = 0; i < 9; i++) guest(24 - 15 + i * 3.6, 24 + 8 + (i % 3) * 2, CLIFF.lookout.deckM, (i - 4) * 0.2, i)
} else if (view === 'gorge') drawGorge()
else {
  drawGorge()
  const c = 24
  const rocks: [number, number, boolean][] = [[-4.5, -2, true], [4.5, -2, true], [-4.5, 2, true], [4.5, 2, true], [8.5, -5, true], [9.5, -5, false], [-9.5, 3, false], [-9.5, 4, false], [1.5, -6, false]]
  rocks.forEach(([x, z, m], i) => { put(cut((k) => hand.crag(k, i, { ...none, e: rocks.some(([a, b]) => a === x + 1 && b === z), w: rocks.some(([a, b]) => a === x - 1 && b === z), s: rocks.some(([a, b]) => a === x && b === z + 1), n: rocks.some(([a, b]) => a === x && b === z - 1) })), x * c, z * c); if (m) put(cut((k) => hand.mast(k)), x * c, z * c, CLIFF.cragTopM) })
  const pins: Pin[] = rocks.filter((r) => r[2]).map(([x, z]) => ({ x: x * c, z: z * c, y: CLIFF.cragTopM + CLIFF.mastM }))
  nets = drawNet(pins, hand.net); nets!.time(t); scene.add(nets!.root)
  put(cut((k) => hand.lookout(k)), -36, 108, 0, Math.PI); put(cut((k) => hand.lookout(k)), 60, 108, 0, Math.PI)
  for (let i = 0; i < 9; i++) { guest(-36 + 15 - i * 3.6, 108 - 8 - (i % 3) * 2, CLIFF.lookout.deckM, Math.PI + (i - 4) * 0.2, i); if (i < 6) guest(60 + 12 - i * 4, 108 - 9 - (i % 2) * 3, CLIFF.lookout.deckM, Math.PI, i + 3) }
  put(areaPiece('hotel'), 190, 90)
  const over = (x: number, z: number): number => nets!.shape.over(x, z)
  bird('glide', -40, over(-40, 0) * 0.62, 6, 1.2, 0.5, null, 0.5); bird('flap', 30, over(30, -14) * 0.55, -14, 2.4, 0.3, null, -0.25); bird('flap', 76, over(76, 20) * 0.7, 20, 4, 0.7, '#ffd211', 0.2)
  bird('dive', 0, 6, -4, 0.6, 0.2, null, 0, 0.8); bird('stand', -60, -8, -18, 0.4, 0.6); bird('hang', 66, -3, -18, 0.2, 1); bird('stand', -4.5 * c + 4, CLIFF.cragTopM, 2 * c + 5, 0.9, 1, '#a292ff'); bird('glide', 120, over(120, -70) * 0.6, -70, 5, 1)
}
if (birds.length) moving.add(batchCopies(birds).root)
if (people.length) moving.add(batchCopies(people).root)
scene.updateMatrixWorld(true)
scene.add(shadowPass([still]).mesh, shadowPass([moving]).mesh)
const camera = createIsoCamera(), aspect = innerWidth / innerHeight
Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half, near: 1, far: 9000 })
const back = new T.Vector3(Math.cos(Math.PI / 6) * Math.SQRT1_2, 0.5, Math.cos(Math.PI / 6) * Math.SQRT1_2).multiplyScalar(3000)
camera.position.set(cx + back.x, back.y, cz + back.z)
camera.lookAt(cx, 0, cz)
camera.updateProjectionMatrix()
renderer.render(scene, camera)
document.title = `${view} ${renderer.info.render.calls} calls ${renderer.info.render.triangles} triangles`
document.body.dataset.ready = '1'
