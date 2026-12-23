/**
 * The nursery on its grass as the island's camera has it (docs/design/round-13/breeding.md): `hand=a|b`, `half` metres of half
 * height (27 to 250), `x`, `z` the point looked at, `turn` quarter turns; with eggs on both tables, three young ones, a keeper,
 * and beside it a pen's worth of grass, the hatchery's hall and a resort for scale (`alone=1`: none of them).
 */
import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { areaPiece } from '../../assets/looks/brochure/areas/hearts.ts'
import { TABLE_HIGH, egg, hatchling } from '../../assets/looks/brochure/areas/hatchery.ts'
import { LAMP_TABLES, drawn } from '../../assets/looks/brochure/areas/nursery/index.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { flat } from '../../assets/looks/brochure/terrain.ts'
import { applyIso, createIsoCamera, stepFor } from '../../gfx/rigs/iso.ts'

const q = new URLSearchParams(location.search), num = (k: string, or: number): number => Number(q.get(k) ?? or)
drawn.by = q.get('hand') === 'a' ? 'a' : 'b'
const W = num('w', 1200), H = num('h', 760), t = num('t', 0.6)
const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(1)
renderer.setSize(W, H)
renderer.setClearColor('#a5cf58')
document.body.style.margin = '0'
document.body.append(renderer.domElement)
const stock = lookStock('builder'), scene = new T.Scene(), still = new T.Group()
stock.setLights({ sun: [-0.49, 0.55, 0.71], time: t })
scene.add(new T.HemisphereLight('#ffffff', '#c4d6e3', Math.PI), still)
const put = (root: T.Object3D, x: number, z: number, scale = 1, turn = 0): void => { root.position.set(x, 0.03, z); root.scale.setScalar(scale); root.rotation.y = turn; still.add(root) }
const ground = new Cut(stock)
for (let i = 0; i < 90; i++) flat(ground, ['#9ccb52', '#b0d862', '#a5cf58'][i % 3]!, ((i * 53) % 420) - 210, 0.01, ((i * 97) % 380) - 190, 40, 34)
still.add(instance(ground.finish(false)).root)
const turn = num('turn', 0) * Math.PI / 2
const house = new T.Group()
house.add(areaPiece('lampHouse').root)
LAMP_TABLES.forEach(([x, z], k) => [0, 1, 2].forEach((i) => { const m = new Cut(stock); egg(m, k ? 'velociraptor' : 'stegosaurus'); const a = instance(m.finish(false)).root, u = (i / 3) * 2 * Math.PI; a.position.set(x + Math.sin(u) * 3.1, TABLE_HIGH, z - 24 + Math.cos(u) * 3.1); a.scale.setScalar(0.86); house.add(a) }))
for (const [i, s] of (['stegosaurus', 'triceratops', 'gallimimus'] as const).entries()) { const y = hatchling(stock, s); y.setPose('walk', t + i); y.root.position.set([-9, 7, 16][i]!, 0.12, [17, 6, 21][i]!); y.root.scale.setScalar(8); y.root.rotation.y = i * 2.1 + 0.6; house.add(y.root) }
const keeper = getAsset('person.keeper', assetSpec('person.keeper').size, 0, 'builder')
keeper.setPose('interact', t); keeper.root.position.set(-2, 0.1, 25); keeper.root.scale.setScalar(2.6); keeper.root.rotation.y = 2.6; house.add(keeper.root)
put(house, 0, 0, 0.97, turn)
if (q.get('alone') !== '1') { put(areaPiece('incubator').root, -96, 0); put(areaPiece('resort').root, 96, -6, 0.97) }
scene.add(shadowPass([still]).mesh)
const lens = createIsoCamera()
applyIso(lens, { target: { x: num('x', 0), z: num('z', 0) }, step: stepFor(num('half', 60)) }, W / H)
renderer.render(scene, lens)
Object.assign(window, { __stats: { draws: renderer.info.render.calls, triangles: renderer.info.render.triangles }, __viewerReady: true })
