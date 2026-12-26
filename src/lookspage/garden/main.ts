// The player's own scenery by the day's own light and camera: look-garden.html?view=pieces|runs|walk|pen|beasts|moments|stones
//   &half=60 half the view's height in metres, &x= &z= its middle. Writes nothing; tools/areas/cliff-sheet.ts photographs it (PAGE=look-garden.html).
import * as T from 'three'
import { batchCopies, guestScale, lookStock, penDisplay, shadowPass } from '../../assets/looks/brochure/index.ts'
import { gardenPiece } from '../../assets/looks/brochure/garden/index.ts'
import { Cut } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { SceneryKind } from '../../core/data/scenery.ts'
import type { Turn } from '../../core/frontback/park.ts'
import { spotAt, spotsOf } from '../../core/frontback/pieces.ts'
import { createIsoCamera } from '../../gfx/rigs/iso.ts'

const q = new URLSearchParams(location.search)
const view = q.get('view') ?? 'pieces', num = (k: string, d: number): number => Number(q.get(k) ?? d)
const defaults: Record<string, [number, number, number]> = { pieces: [52, 0, 0], runs: [40, 0, 0], walk: [48, 0, 0], pen: [60, 0, 0], beasts: [34, 0, 0], moments: [38, 0, 0], stones: [16, 0, 0] }
const [h0, x0, z0] = defaults[view] ?? defaults.pieces!
const half = num('half', h0), cx = num('x', x0), cz = num('z', z0)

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

/** The middle of the page is the middle of a spot far enough in that everything has its own spots round it. */
const O = 48
const laid: { kind: SceneryKind; spot: number; turn: Turn; look: number; ink: number }[] = []
const lay = (kind: SceneryKind, i: number, j: number, look = 0, ink = 1, turn: Turn = 'south'): void => { laid.push({ kind, spot: spotAt(O + i, 40 + j), turn, look, ink }) }
const people: { key: string; asset: AssetInstance }[] = []
const guest = (x: number, z: number, facing: number, i: number, clip = 'idle'): void => {
  const a = getAsset('person.guest', assetSpec('person.guest').size, i % 12)
  a.root.position.set(x, 0, z); a.root.rotation.y = facing; a.root.scale.setScalar(guestScale(half)); a.setPose(clip, i * 0.3)
  people.push({ key: 'person.guest', asset: a })
}
const put = (asset: AssetName, x: number, z: number, variant = 0, turn = 0, s = 1): void => { const a = getAsset(asset, assetSpec(asset).size, variant); a.root.position.set(x, 0, z); a.root.rotation.y = turn; a.root.scale.setScalar(s); still.add(a.root) }
/** A walk along x or z, 8 m wide, on cells of 24 m. */
const walk = (cells: readonly (readonly [number, number, number])[]): void => { for (const [i, j, mask] of cells) put('ground.path', i * 24, j * 24, mask) }
const of = { pen: 1, species: 'triceratops' as const, name: 'Bramble', coat: 'rust' }
let statue: Parameters<typeof gardenPiece>[3] = of

if (view === 'pieces') {
  const kinds: SceneryKind[] = ['flowers', 'hedge', 'trees', 'bench', 'lamp', 'wall', 'stall', 'topiary', 'rack', 'shade', 'post']
  kinds.forEach((k, n) => lay(k, (n % 4) * 3 - 6, Math.floor(n / 4) * 3 - 6, 0, 1 + (n % 5)))
  lay('fountain', 7, -6, 0, 2); lay('fountain', 7, -1, 1, 5); lay('statue', 7, 4); lay('pool', -11, -4); lay('trees', -10, 2, 1); lay('trees', -10, 5, 2); lay('trees', -7, 5, 3); lay('stall', -4, 6, 1, 3); lay('stall', -1, 6, 2, 2)
  for (let i = 0; i < 8; i++) guest(-30 + i * 9, 2 + (i % 3) * 14, i, i)
} else if (view === 'runs') {
  // A hedge that turns, meets and ends; walls the same; beds side by side.
  for (const [i, j] of [[-8, -5], [-7, -5], [-6, -5], [-5, -5], [-5, -4], [-5, -3], [-4, -3], [-3, -3], [-6, -3], [-7, -3], [-8, -3], [-8, -4], [-5, -2], [-5, -1]] as const) lay('hedge', i, j, 0, 0)
  for (const [i, j] of [[0, -5], [1, -5], [2, -5], [3, -5], [3, -4], [3, -3], [3, -2]] as const) lay('hedge', i, j, 0, 3)
  for (const [i, j] of [[-8, 2], [-7, 2], [-6, 2], [-5, 2], [-5, 3], [-5, 4], [-5, 5]] as const) lay('wall', i, j, 1, 5)
  for (let k = 0; k < 4; k++) { lay('wall', -1 + k, 2, 2, 1); lay('wall', -1 + k, 5, 0, 4) }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) lay('flowers', 5 + i, j, 0, (i + j) % 6)
  for (let i = 0; i < 5; i++) lay('trees', 5 + i, 4, 0)
  for (let i = 0; i < 6; i++) guest(-20 + i * 9, 8, i, i)
} else if (view === 'walk') {
  walk([[-2, 0, 10], [-1, 0, 10], [0, 0, 15], [1, 0, 10], [2, 0, 10], [0, 1, 5], [0, 2, 5], [0, -1, 5], [0, -2, 5]])
  lay('arch', -1, -6, 0, 2); lay('arch', -1, 6, 1, 3)
  lay('fountain', 3, 3); lay('statue', -6, 3); lay('topiary', 3, -5, 1); lay('topiary', -5, -5, 0)
  for (const i of [-9, -8, -7, -6, -5, -4, 3, 4, 5, 6, 7, 8]) lay('hedge', i, -3, 0, i % 3 === 0 ? 2 : 0)
  for (const i of [-8, -4, 5, 8]) lay('lamp', i, 2, 0, 1)
  lay('bench', -7, 2, 0, 2); lay('bench', 7, 2, 0, 5); lay('stall', 6, 5, 0, 2, 'west')
  for (const [i, j] of [[2, 5], [2, 6], [5, 5], [5, 6], [-4, 5], [-4, 6]] as const) lay('flowers', i, j, 0, 2 + ((i + j) & 1))
  for (let i = 0; i < 14; i++) guest(-46 + i * 7, (i % 3) * 2 - 2, i % 2 ? 1.57 : -1.57, i, i % 4 ? 'walk' : 'wave')
} else if (view === 'pen') {
  put('ground.pen', 0, 0, 3, 0, 96 / 40)
  lay('rack', 2, 3); lay('pool', -6, -4); lay('shade', 3, -5); lay('shade', -5, 3, 1); lay('post', 4, -1); lay('post', -2, -6, 1)
  const a = getAsset('animal.triceratops', assetSpec('animal.triceratops').size); a.setPose('eat', 1); a.root.position.set(4, 0, 12)
  a.root.scale.setScalar(penDisplay('triceratops', { x: -48, z: -48, span: 96 }, { x: 4, z: 12, facing: 0.6 }, half).scale); a.root.rotation.y = 0.6; moving.add(a.root)
} else if (view === 'stones') {
  // R390: with one name to eight, among what may stand beside them.
  const men = ['Okafor', 'Marsh', 'Dana', 'Abara', 'Lindqvist', 'Reyes', 'Hoops', 'Castellan']
  ;[1, 4, 2, 3, 6, 8].forEach((n, i) => { const e = gardenPiece('s', { kind: 'stone', spot: spotAt(O + (i % 3) * 2 - 2, 40 + Math.floor(i / 3) * 2 - 1), turn: i === 3 ? 'east' : 'south', look: 0, ink: 0, names: men.slice(0, n) }, () => undefined, null); put(e.asset, e.at.x - O * 6, e.at.z - 40 * 6, e.variant, e.facing) })
  lay('bench', 3, 1, 0, 2); lay('flowers', 3, -1, 0, 2); lay('trees', -4, -1, 2)
  for (let i = 0; i < 3; i++) guest(-9 + i * 9, 13, 3.14, i)
} else if (view === 'moments') {
  // R349: the statues of a moment, each in stone, gold and paint.
  const had = [{ what: 'out', when: 'Day 8' }, { what: 'beside', when: 'Month 2', ride: 'The Runaway Bramble', does: 'races' }, { what: 'hatched', when: 'Day 5' }, { what: 'posters', when: 'Month 3' }, { what: 'night', when: 'Day 15 of the island' }] as const
  const who = [{ name: 'Sentry', species: 'velociraptor' as const, coat: 'rust' }, { name: 'Bramble', species: 'stegosaurus' as const, coat: 'ochre' }, { name: 'Domino', species: 'triceratops' as const, coat: 'slate' }, { name: 'Rook', species: 'tyrannosaurus' as const }]
  had.forEach((moment, i) => { for (let look = 0; look < 3; look++) { const e = gardenPiece('s', { kind: 'statue', spot: spotAt(O + i * 4 - 8, 40 + look * 4 - 5), turn: 'south', look, ink: 0 }, () => undefined, { pen: i, ...who[(i + Number(q.get('shift') ?? 0)) % 4]!, moment }); put(e.asset, e.at.x - O * 6, e.at.z - 40 * 6, e.variant, e.facing) } })
  for (let i = 0; i < 6; i++) guest(-36 + i * 13, 26, 3.14, i)
} else {
  const who: { name: string; species: 'gallimimus' | 'stegosaurus' | 'triceratops' | 'diplodocus' | 'dilophosaurus' | 'velociraptor' | 'tyrannosaurus'; coat?: string }[] = [
    { name: 'Bramble', species: 'triceratops', coat: 'rust' }, { name: 'Plum', species: 'stegosaurus', coat: 'slate' }, { name: 'Fig', species: 'gallimimus' }, { name: 'Rook', species: 'tyrannosaurus' },
    { name: 'Moss', species: 'diplodocus', coat: 'moss' }, { name: 'Wren', species: 'velociraptor' }, { name: 'Ember', species: 'dilophosaurus', coat: 'ochre' },
  ]
  who.forEach((w, n) => { statue = { pen: n, ...w }; const p = { kind: 'statue' as const, spot: spotAt(O + (n % 4) * 3 - 6, 40 + Math.floor(n / 4) * 4 - 4), turn: 'south' as const, look: n % 3, ink: 0 }; const e = gardenPiece('s', p, () => undefined, statue); put(e.asset, e.at.x - O * 6, e.at.z - 40 * 6, e.variant, e.facing) })
  for (let i = 0; i < 4; i++) lay('topiary', i * 3 - 6, 5, i)
  for (let i = 0; i < 5; i++) guest(-30 + i * 14, 8, i, i)
}
const on = new Map<number, SceneryKind>()
for (const p of laid) for (const s of spotsOf(p) ?? []) on.set(s, p.kind)
for (const p of laid) { const e = gardenPiece('g', p, (s) => on.get(s), statue); put(e.asset, e.at.x - O * 6, e.at.z - 40 * 6, e.variant, e.facing) }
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
