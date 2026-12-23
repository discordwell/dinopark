// The coaster's pieces by the day's own light and camera: look-coaster.html?view=track|station|bents|train
//   &style=timber|steel, &half= half the view's height in metres, &x= &z= its middle, &turn= radians (station, train), &inks=red,gold,cream (train, rails, posts)
//   &head=animal.velociraptor (what the front car wears), &hand=a|b where two hands have drawn it.
// Writes nothing; tools/look/ride-sheet.ts photographs it.
import * as T from 'three'
import { batchCopies, guestScale, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { COASTER_ART, coaster as hand, type CoasterInks, type CoasterStyle } from '../../assets/looks/brochure/coaster/index.ts'
import { headPiece } from '../../assets/looks/brochure/coaster/head.ts'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { COASTER_RUN } from '../../core/data/coaster.ts'
import { pointAt, runOf } from '../../core/frontback/coaster.ts'
import type { TrackNode, Way8 } from '../../core/frontback/park.ts'
import { spotsOf } from '../../game/builder/coasterScene.ts'
import { createIsoCamera } from '../../gfx/rigs/iso.ts'

const q = new URLSearchParams(location.search)
const view = q.get('view') ?? 'track', num = (k: string, d: number): number => Number(q.get(k) ?? d), style = (q.get('style') ?? 'timber') as CoasterStyle
const defaults: Record<string, [number, number, number]> = { track: [130, 300, 190], station: [32, 0, 0], bents: [34, 0, 0], train: [13, 0, 0] }
const [h0, x0, z0] = defaults[view] ?? defaults.track!
const half = num('half', h0!), cx = num('x', x0!), cz = num('z', z0!), M = 24
const [i0, i1, i2] = (q.get('inks') ?? 'red,gold,cream').split(',').map((n) => lineInk[n as keyof typeof lineInk])
const inks: CoasterInks = { train: i0!, rails: i1!, posts: i2! }

const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
renderer.setSize(innerWidth, innerHeight)
document.body.append(renderer.domElement)
const scene = new T.Scene(), stock = lookStock('builder')
scene.background = new T.Color('#20b9cc')
stock.setLights({ sun: [-0.49, 0.55, 0.71], time: 1.3 })
const still = new T.Group(), moving = new T.Group(), ground = new T.Group()
scene.add(ground, still, moving)
const lawn = new Cut(stock)
flat(lawn, '#9fd08f', cx, -0.02, cz, 1200, 1200)
for (let i = 0; i < 110; i++) lawn.disc(i % 2 ? '#8cc487' : '#b8dca0', cx + ((i * 137) % 900) - 450, 0, cz + ((i * 91) % 900) - 450, 14 + (i % 5) * 8, 9 + (i % 4) * 5, 9, 0.2)
ground.add(lawn.finish(false))
const put = (a: AssetInstance, x: number, z: number, y = 0, turn = 0, s = 1): void => { a.root.position.set(x, y, z); a.root.rotation.y = turn; a.root.scale.setScalar(s); still.add(a.root) }
const cut = (draw: (m: Cut) => void): AssetInstance => { const m = new Cut(stock); draw(m); return instance(m.finish()) }
const asset = (name: AssetName, x: number, z: number, turn = 0, s = 1): void => { const a = getAsset(name, assetSpec(name).size, 0); a.setPose('idle', 0.4); put(a, x, z, 0, turn, s) }
const people: { key: string; asset: AssetInstance }[] = [], cars: { key: string; asset: AssetInstance }[] = []
const size = guestScale(half)
const guest = (at: T.Vector3, facing: number, i: number, clip = 'wave'): void => { const a = getAsset('person.guest', assetSpec('person.guest').size, i % 12); a.root.position.copy(at); a.root.rotation.y = facing; a.root.scale.setScalar(size); a.setPose(clip, i * 0.3); people.push({ key: 'person.guest', asset: a }) }
/** A car on the track or by itself, with its people. */
const car = (front: boolean, at: T.Matrix4, i: number): void => {
  const a = hand.car(stock, front, inks)
  at.decompose(a.root.position, a.root.quaternion, a.root.scale)
  cars.push({ key: front ? 'front' : 'car', asset: a })
  const ahead = new T.Vector3(0, 0, 1).transformDirection(at)
  hand.seats.forEach((s, k) => { if ((i + k) % 6 !== 5) guest(new T.Vector3(...s).applyMatrix4(at), Math.atan2(ahead.x, ahead.z), i * 4 + k) })
}
const place = (x: number, y: number, z: number, turn: number): T.Matrix4 => new T.Matrix4().makeRotationY(turn).setPosition(x, y, z)

if (view === 'station') {
  const turn = num('turn', 0)
  put(cut((m) => hand.station(m, style, inks)), 0, 0, 0, turn)
  const spin = new T.Matrix4().makeRotationY(turn)
  put(cut((m) => hand.track(m, style, Array.from({ length: 19 }, (_, i) => ({ at: [-27 + i * 3, COASTER_ART.station.railM, COASTER_ART.trackZ] as [number, number, number], ahead: [1, 0, 0] as [number, number, number], right: [0, 0, 1] as [number, number, number], up: [0, 1, 0] as [number, number, number] })), inks)), 0, 0, 0, turn)
  for (let i = 0; i < COASTER_RUN.cars; i++) car(i === 0, spin.clone().multiply(place(14 - i * COASTER_ART.carM, COASTER_ART.station.railM, COASTER_ART.trackZ, Math.PI / 2)), i)
  for (let i = 0; i < 9; i++) guest(new T.Vector3(-16 + i * 4, COASTER_ART.station.deckM, -4 + (i % 3) * 4).applyMatrix4(spin), i, i, 'idle')
  asset('building.lab', -52, -26)
} else if (view === 'bents') {
  [4, 8, 14, 22, 32, 44].forEach((h, i) => {
    const at = { at: [i * 15 - 40, h, 0] as [number, number, number], ahead: [0, 0, 1] as [number, number, number], right: [-Math.cos(i * 0.12), -Math.sin(i * 0.12), 0] as [number, number, number], up: [-Math.sin(i * 0.12), Math.cos(i * 0.12), 0] as [number, number, number] }
    put(cut((m) => { hand.bent(m, style, at, 0, inks); hand.track(m, style, [-9, -6, -3, 0, 3, 6, 9].map((z) => ({ ...at, at: [at.at[0], h, z] as [number, number, number] })), inks) }), 0, 0)
  })
  asset('animal.stegosaurus', 30, 26, 2)
} else if (view === 'train') {
  for (let i = 0; i < 4; i++) car(i === 0, place(0, 0.4, 9 - i * COASTER_ART.carM, num('turn', 0.3)).premultiply(new T.Matrix4()), i)
} else {
  // A small whole coaster: up, over, down past two pens, a turn, a hill, and home.
  const cell = (x: number, y: number): number => y * 30 + x, node = (x: number, y: number, way: number, up: number): TrackNode => ({ cell: cell(x, y), way: way as Way8, up })
  const station = { corner: cell(9, 11), turn: 'south' as const, door: 0, flip: false }
  const track = [node(12, 11, 2, 4), node(15, 11, 2, 9), node(17, 9, 0, 9), node(17, 6, 0, 2), node(15, 4, 6, 1), node(12, 4, 6, 5), node(9, 4, 6, 1), node(7, 6, 4, 3), node(7, 9, 4, 2), node(9, 11, 2, 2)]
  const run = runOf({ station, track })!, spots = spotsOf(run.points, true)
  put(cut((m) => {
    m.at([10 * M, 0, 12 * M], 0, () => hand.station(m, style, inks))
    hand.track(m, style, spots, inks)
    for (const p of run.pieces) if (p.chain) hand.chain(m, spots.slice(p.a, p.b + 1))
    const every = style === 'timber' ? 3 : 8
    spots.forEach((s, i) => { if (i % every === 0 && run.points[i]!.piece >= 0) hand.bent(m, style, s, 0, inks) })
  }), 0, 0)
  const s0 = num('s', 8.5), scale = Math.min(1.7, Math.max(1, half / 70))
  for (let k = 0; k < COASTER_RUN.cars; k++) {
    const p = pointAt(run, s0 - (k * COASTER_ART.carM * scale) / M), n = spots.reduce((b, _, i) => (Math.abs(run.points[i]!.s - p.s) < Math.abs(run.points[b]!.s - p.s) ? i : b), 0), s = spots[n]!
    const ahead = new T.Vector3(...s.ahead), up = new T.Vector3(...s.up), left = new T.Vector3().crossVectors(up, ahead)
    car(k === 0, new T.Matrix4().makeBasis(left, up, ahead).scale(new T.Vector3(scale, scale, scale)).setPosition(p.x * M, p.h, p.y * M), k)
  }
  const grow = Math.min(3.2, Math.max(1, half / 30))
  for (const [x, z, side, name] of [[12.5, 7, 72, 'animal.velociraptor'], [20, 7, 96, 'animal.apex'], [13, 14.5, 96, 'animal.triceratops']] as const) {
    const m = new Cut(stock), X = x * M, Z = z * M
    flat(m, '#c8b06a', X, 0.03, Z, side, side)
    for (const e of [-1, 1]) { m.box('#5b6f4a', X, 1.5, Z + (e * side) / 2, side, 3, 0.4); m.box('#5b6f4a', X + (e * side) / 2, 1.5, Z, 0.4, 3, side) }
    ground.add(m.finish(false))
    asset(name, X + 8, Z + 10, 1, grow)
  }
  asset('building.lab', 5 * M, 13 * M, 0, 1.6)
}
const head = q.get('head')
if (head && cars[0]) { const g = headPiece(getAsset(head as AssetName, assetSpec(head as AssetName).size, 0), q.get('coat')); if (g) { const m = new T.Mesh(g, stock.stock); m.position.set(...hand.nose); cars[0].asset.root.add(m); cars[0] = { key: 'front with a head', asset: cars[0].asset } } }
if (cars.length) moving.add(batchCopies(cars).root)
if (people.length) moving.add(batchCopies(people).root)
scene.updateMatrixWorld(true)
scene.add(shadowPass([still]).mesh, shadowPass([moving]).mesh)
const camera = createIsoCamera(), aspect = innerWidth / innerHeight
Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half, near: 1, far: 9000 })
const back = new T.Vector3(Math.cos(Math.PI / 6) * Math.SQRT1_2, 0.5, Math.cos(Math.PI / 6) * Math.SQRT1_2).multiplyScalar(3000)
camera.position.set(cx + back.x, back.y, cz + back.z)
camera.lookAt(cx, view === 'train' ? 2 : view === 'station' ? 9 : view === 'bents' ? 18 : 0, cz)
camera.updateProjectionMatrix()
renderer.render(scene, camera)
document.title = `${view} ${renderer.info.render.calls} calls ${renderer.info.render.triangles} triangles`
document.body.dataset.ready = '1'
