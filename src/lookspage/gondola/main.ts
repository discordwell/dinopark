// The gondola's pieces by the day's own light and camera: look-gondola.html?hand=a|b&view=line|station|towers|cabins
//   &half= half the view's height in metres, &x= &z= its middle, &t= seconds, &inks=red,cream,gold (cabins, towers, lamps)
// Writes nothing; tools/look/gondola-sheet.ts photographs it.
import * as T from 'three'
import { batchCopies, guestScale, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { handA } from '../../assets/looks/brochure/gondola/a.ts'
import { handB } from '../../assets/looks/brochure/gondola/b.ts'
import { GONDOLA, lineInk, span, wayPast, type CabinLook, type HungAt, type LineInks } from '../../assets/looks/brochure/gondola/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { createIsoCamera } from '../../gfx/rigs/iso.ts'

const q = new URLSearchParams(location.search)
const hand = q.get('hand') === 'a' ? handA : handB
const view = q.get('view') ?? 'line', num = (k: string, d: number): number => Number(q.get(k) ?? d)
const defaults: Record<string, [number, number, number]> = { line: [110, 0, 0], station: [30, 0, 0], towers: [30, 0, 0], cabins: [11, 0, 0] }
const [h0, x0, z0] = defaults[view] ?? defaults.line!
const half = num('half', h0!), cx = num('x', x0!), cz = num('z', z0!), t = num('t', 1.3)
const [i0, i1, i2] = (q.get('inks') ?? 'red,cream,gold').split(',').map((n) => lineInk[n as keyof typeof lineInk])
const inks: LineInks = { cabins: i0!, towers: i1!, lamps: i2! }

const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
renderer.setSize(innerWidth, innerHeight)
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
const put = (a: AssetInstance, x: number, z: number, y = 0, turn = 0, s = 1): void => { a.root.position.set(x, y, z); a.root.rotation.y = turn; a.root.scale.setScalar(s); still.add(a.root) }
const cut = (draw: (m: Cut) => void): AssetInstance => { const m = new Cut(stock); draw(m); return instance(m.finish()) }
const asset = (name: AssetName, x: number, z: number, turn = 0, s = 1, variant = 0): void => { const a = getAsset(name, assetSpec(name).size, variant); a.setPose('idle', 0.4); put(a, x, z, 0, turn, s) }
const people: { key: string; asset: AssetInstance }[] = [], cabins: { key: string; asset: AssetInstance }[] = []
const size = guestScale(half), big = Math.min(2.2, size)
const guest = (x: number, y: number, z: number, facing: number, i: number, clip = 'wave'): void => { const a = getAsset('person.guest', assetSpec('person.guest').size, i % 12); a.root.position.set(x, y, z); a.root.rotation.y = facing; a.root.scale.setScalar(size); a.setPose(clip, i * 0.3 + t); people.push({ key: 'person.guest', asset: a }) }
const cabin = (look: CabinLook, x: number, y: number, z: number, turn: number, i: number, s = big, tint = inks): void => {
  const a = hand.cabin(stock, look, tint)
  a.root.position.set(x, y, z); a.root.rotation.y = turn; a.root.scale.setScalar(s)
  cabins.push({ key: `${look}${tint.cabins}`, asset: a })
  hand.seats[look].forEach((p, k) => { if ((i + k) % 5 === 4) return; const u = p.x * s, v = p.z * s; guest(x + Math.cos(turn) * u + Math.sin(turn) * v, y + (look === 'chair' ? hand.chairM : -GONDOLA.hangM) * s, z - Math.sin(turn) * u + Math.cos(turn) * v, turn + p.facing, i * 3 + k) })
}

if (view === 'station') {
  put(cut((m) => hand.station(m, inks)), 0, 0, 0, num('turn', 0))
  put(cut((m) => hand.wheel(m, inks)), 0, 0, 0, num('way', 1.2))
  cabin('closed', Math.sin(1.2) * 9 + Math.cos(1.2) * 3.2, GONDOLA.headM.station, Math.cos(1.2) * 9 - Math.sin(1.2) * 3.2, 1.2, 1)
  for (let i = 0; i < 7; i++) guest(-12 + i * 3.6, GONDOLA.station.deckM, -10 + (i % 3) * 5, i, i, 'idle')
  asset('building.lab', -44, -20)
} else if (view === 'towers') {
  put(cut((m) => hand.tower(m, false, inks)), -14, 6, 0, 0.4); put(cut((m) => hand.tower(m, true, inks)), 14, -6, 0, 1.2)
  asset('animal.apex', -30, -14, 0.8); asset('animal.stegosaurus', 0, 22, 2)
} else if (view === 'cabins') {
  ;(['closed', 'chair', 'glass'] as const).forEach((look, i) => cabin(look, i * 6 - 6, 5, 6 - i * 6, 0.9, i, 1))
  cabin('closed', -9, 5, -9, 2.6, 4, 1, { cabins: lineInk.blue, towers: lineInk.gold, lamps: lineInk.red })
} else {
  // A line there and back over three pens: station, low, low, high, high, station.
  const posts: { x: number; z: number; what: 'station' | 'low' | 'high' }[] = [
    { x: -168, z: 96, what: 'station' }, { x: -84, z: 36, what: 'low' }, { x: 12, z: 12, what: 'low' }, { x: 84, z: -60, what: 'high' }, { x: 192, z: -84, what: 'high' }, { x: 240, z: 0, what: 'station' },
  ]
  const hung: HungAt[] = posts.map((p) => ({ x: p.x, z: p.z, y: GONDOLA.headM[p.what] }))
  const ways = hung.map((p, i) => wayPast(hung[i - 1] ?? null, p, hung[i + 1] ?? null))
  posts.forEach((p, i) => {
    if (p.what !== 'station') return put(cut((m) => hand.tower(m, p.what === 'high', inks)), p.x, p.z, 0, ways[i]!)
    put(cut((m) => hand.station(m, inks)), p.x, p.z, 0, i ? Math.PI / 2 : 0)
    put(cut((m) => hand.wheel(m, inks)), p.x, p.z, 0, i ? ways[i]! + Math.PI : ways[i]!)
  })
  const mpp = (2 * half) / innerHeight, wide = Math.max(hand.cable.wide, 1.4 * mpp), g = GONDOLA.gaugeM
  const rope = new Cut(stock)
  const at = (i: number, s: number): [number, number, number] => [hung[i]!.x + Math.cos(ways[i]!) * g * s, hung[i]!.y, hung[i]!.z - Math.sin(ways[i]!) * g * s]
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const long = Math.hypot(hung[i + 1]!.x - hung[i]!.x, hung[i + 1]!.z - hung[i]!.z); span(rope, hand.cable.ink, wide, at(i, s), at(i + 1, s), 5 * (long / 192) ** 2) }
  still.add(rope.finish())
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (const f of [0.28, 0.76]) {
    const a = at(i, s), b = at(i + 1, s), k = s > 0 ? f : f - 0.12, long = Math.hypot(b[0] - a[0], b[2] - a[2]), turn = Math.atan2(b[0] - a[0], b[2] - a[2])
    cabin((q.get('look') as CabinLook) ?? 'closed', a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 5 * (long / 192) ** 2 * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k, s > 0 ? turn : turn + Math.PI, i * 4 + s)
  }
  const grow = Math.min(3.2, Math.max(1, half / 30))
  for (const [x, z, side, name] of [[-60, 24, 96, 'animal.stegosaurus'], [60, -24, 96, 'animal.apex'], [150, -110, 72, 'animal.triceratops']] as const) {
    const m = new Cut(stock); flat(m, '#c8b06a', x, 0.03, z, side, side); for (const e of [-1, 1]) { m.box('#5b6f4a', x, 1.5, z + (e * side) / 2, side, 3, 0.4); m.box('#5b6f4a', x + (e * side) / 2, 1.5, z, 0.4, 3, side) } ground.add(m.finish(false))
    asset(name, x + 8, z + 10, 1, Math.min(grow, 2.2))
  }
  asset('building.lab', -150, -30, 0, 1.6); asset('building.visitor-center', -40, 130, 0, 1.6)
}
if (cabins.length) moving.add(batchCopies(cabins).root)
if (people.length) moving.add(batchCopies(people).root)
scene.updateMatrixWorld(true)
scene.add(shadowPass([still]).mesh, shadowPass([moving]).mesh)
const camera = createIsoCamera(), aspect = innerWidth / innerHeight
Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half, near: 1, far: 9000 })
const back = new T.Vector3(Math.cos(Math.PI / 6) * Math.SQRT1_2, 0.5, Math.cos(Math.PI / 6) * Math.SQRT1_2).multiplyScalar(3000)
camera.position.set(cx + back.x, back.y, cz + back.z)
camera.lookAt(cx, view === 'cabins' ? 2 : view === 'station' || view === 'towers' ? 9 : 0, cz)
camera.updateProjectionMatrix()
renderer.render(scene, camera)
document.title = `${view} ${renderer.info.render.calls} calls ${renderer.info.render.triangles} triangles`
document.body.dataset.ready = '1'
