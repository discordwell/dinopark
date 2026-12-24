// The walk before a pen in the pen's look, by the day's own light and camera: look-corner.html?view=walk|pieces|meet|plants
//   &fence= &ground= &plants= &sign= (0 as pens come; core/frontback/park.ts PenLook) &species=stegosaurus; view=walk&all=1: the five grounds side by side
//   &half=60 half the view's height in metres, &x= &z= its middle. Writes nothing; tools/look/ride-sheet.ts corner photographs it.
import * as T from 'three'
import { batchCopies, guestScale, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { corner as pieces } from '../../assets/looks/brochure/corner/index.ts'
import { cornerPlant } from '../../core/view/cornerView.ts'
import { Cut } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { PIECE_WEARS, WORN, pavingCode, stonesOf, wearCode, type Wear } from '../../core/data/corners.ts'
import { fenceVariant } from '../../assets/looks/brochure/pen-look.ts'
import { exhibitPieces } from '../../assets/looks/brochure/exhibits.ts'
import { createIsoCamera } from '../../gfx/rigs/iso.ts'

const q = new URLSearchParams(location.search)
// &hand=a: the other hand's pieces, to be held against ours.
if (q.get('hand') === 'a') Object.assign(pieces, (await import('../../assets/looks/brochure/corner/a.ts')).handA)
const view = q.get('view') ?? 'walk', num = (k: string, d: number): number => Number(q.get(k) ?? d)
const all = q.has('all')
const [h0, x0, z0] = all ? [110, 0, 10] : ({ walk: [46, 0, 6], pieces: [20, 0, 0], meet: [40, 0, 0], plants: [14, 0, 0] } as Record<string, [number, number, number]>)[view] ?? [46, 0, 6]
const half = num('half', h0!), cx = num('x', x0!), cz = num('z', z0!)
const wear = (more: Partial<Wear> = {}): Wear => ({ species: (q.get('species') ?? 'stegosaurus') as SpeciesId, fence: num('fence', 4), ground: num('ground', 5), plants: num('plants', 2), sign: num('sign', 0), ink: 0, ...more })

const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = false
document.body.append(renderer.domElement)
const scene = new T.Scene(), stock = lookStock('builder')
scene.background = new T.Color('#20b9cc')
stock.setLights({ sun: [-0.49, 0.55, 0.71], time: num('t', 1.3) })
const still = new T.Group(), moving = new T.Group(), ground = new T.Group()
scene.add(ground, still, moving)
const lawn = new Cut(stock)
flat(lawn, '#7dc06a', 0, -0.02, 0, 900, 900)
for (let i = 0; i < 60; i++) lawn.disc(i % 2 ? '#74b863' : '#96cc72', ((i * 137) % 560) - 280, 0, ((i * 91) % 560) - 280, 14 + (i % 5) * 8, 9 + (i % 4) * 5, 9, 0.2)
ground.add(lawn.finish(false))

const people: { key: string; asset: AssetInstance }[] = []
const guest = (x: number, z: number, facing: number, i: number, clip = 'idle'): void => {
  const a = getAsset('person.guest', assetSpec('person.guest').size, i % 12)
  a.root.position.set(x, 0, z); a.root.rotation.y = facing; a.root.scale.setScalar(guestScale(half)); a.setPose(clip, i * 0.3)
  people.push({ key: 'person.guest', asset: a })
}
const put = (asset: AssetName, x: number, z: number, variant = 0, turn = 0, s = 1, y = 0.04): void => { const a = getAsset(asset, assetSpec(asset).size, variant); a.root.position.set(x, y, z); a.root.rotation.y = turn; a.root.scale.setScalar(s); still.add(a.root) }
const fences = (x: number, z: number, side: number, look: number): void => {
  const bay = assetSpec('fence.wire').size[0]
  for (let k = 0; k < Math.round(side / bay); k++) { const t = -side / 2 + (k + 0.5) * bay; put('fence.wire', x + t, z - side / 2, fenceVariant(look), Math.PI, 1, 0); if (Math.abs(t) > 5) put('fence.wire', x + t, z + side / 2, fenceVariant(look), 0, 1, 0); put('fence.wire', x - side / 2, z + t, fenceVariant(look), -Math.PI / 2, 1, 0); put('fence.wire', x + side / 2, z + t, fenceVariant(look), Math.PI / 2, 1, 0) }
}
const plantsBy = (i: number, j: number, w: Wear, alongX: boolean): void => {
  for (const edge of [-1, 1]) for (let k = 0; k < 4; k++) { const t = (k + 0.5) * 6 - 12, x = i * 24 + (alongX ? t : edge * 6.6), z = j * 24 + (alongX ? edge * 6.6 : t); for (const e of cornerPlant('p', wearCode(w), { x, y: 0.04, z }, k + (edge > 0 ? 4 : 0), i * 3 + j * 31 + 200)) put(e.asset, e.at.x, e.at.z, e.variant, e.facing, e.scale) }
}
/** A pen with its walk before it: three squares of paving, the platform on the middle one, a lamp each side, a stand, his own stall, bench and lamp. */
function corner(ox: number, oz: number, w: Wear, side = 72): void {
  const code = wearCode(w), own = stonesOf(w)
  for (const e of exhibitPieces(w.species, { x: ox - side / 2, z: oz - 12 - side, span: side }, 3, [], w)) put(e.asset, e.at.x, e.at.z, e.variant, 0, e.scale, 0.02)
  fences(ox, oz - 12 - side / 2, side, w.fence)
  for (const i of [-1, 0, 1]) { put('ground.path', ox + i * 24, oz, 10 + pavingCode({ own, beside: [own, i === 1 ? 0 : own, own, i === -1 ? 0 : own] })); if (i) plantsBy(ox / 24 + i, oz / 24, w, true) }
  put('platform.viewing', ox, oz - 5, code, 0)
  for (const s of [-1, 1]) put('prop.lamp', ox + s * 20, oz + 5.4, WORN + code, Math.PI)
  put('prop.ices', ox + 29, oz + 7.5, WORN + code, Math.PI); put('prop.parasol', ox - 30, oz + 8, WORN + code); put('prop.flags', ox - 26, oz - 7.5, WORN + code); put('prop.flowerbed', ox + 14, oz + 7, WORN + code)
  put('garden.stall', ox + 9, oz + 15, PIECE_WEARS * code, Math.PI); put('garden.lamp', ox, oz + 13, PIECE_WEARS * code); put('garden.bench', ox - 9, oz + 7, PIECE_WEARS * code, Math.PI)
  for (let i = 0; i < 6; i++) guest(ox - 14 + i * 6, oz + (i % 3) * 2 - 1, i % 2 ? Math.PI : 1.57, i, i % 3 ? 'walk' : 'wave')
}

if (view === 'walk' && all) [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 0]].forEach(([g, p], n) => corner((n % 3) * 120 - 120, Math.floor(n / 3) * 120 - 30, wear({ ground: g!, plants: p!, fence: g!, sign: [0, 2, 1, 0, 3, 0][n]! })))
else if (view === 'walk') corner(0, 0, wear())
else if (view === 'meet') {
  const a = wear(), b = wear({ ground: num('ground2', 2), plants: num('plants2', 4), fence: num('fence2', 1), sign: num('sign2', 1) }), [p, r] = [stonesOf(a), stonesOf(b)]
  for (const i of [-2, -1, 0, 1]) { const own = i < 0 ? p : r; put('ground.path', i * 24 + 12, 0, 10 + pavingCode({ own, beside: [own, i === -1 ? r : i === 1 ? 0 : own, own, i === 0 ? p : i === -2 ? 0 : own] })); plantsBy(i + 0.5, 0, i < 0 ? a : b, true); put('prop.lamp', i * 24 + 12, i % 2 ? 5.4 : -5.4, WORN + wearCode(i < 0 ? a : b)) }
  // Two pens that look over one square from either side.
  put('ground.path', 0, 40, 10 + pavingCode({ own: p, beside: [p, 0, r, 0] }))
} else if (view === 'plants') { for (let c = 0; c < 5; c++) for (let f = 0; f < 5; f++) put('corner.plant', f * 5 - 10, c * 5 - 10, wearCode(wear({ plants: c, fence: 0, sign: 0 })) * 5 + f) }
else {
  const code = wearCode(wear())
  put('platform.viewing', 0, -4, code); put('platform.tower', 20, -10, 6 + 24 * code); put('prop.lamp', -11, 6, WORN + code, 0.6); put('garden.lamp', -7, 9, PIECE_WEARS * code, 0.6); put('prop.ices', 1, 8, WORN + code, 0.5); put('garden.stall', 9, 7, PIECE_WEARS * code, 0.5); put('prop.parasol', 5, 13, WORN + code); put('prop.flags', -12, -8, WORN + code, 0.5); put('garden.bench', -3, 14, PIECE_WEARS * code)
}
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
