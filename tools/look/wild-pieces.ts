// The places of the open land beside a road of the night, and where that land ends (src/assets/looks/brochure/wild), photographed in Node with no browser, in seconds:
//   node tools/look/wild-pieces.ts [folder] [plain] [only,these]
// Of each place three pictures on one: by day light with a person's outline (1.75 m) and, in red, the feet of the bodies the rules have (src/core/data/wild.ts); by night from ten metres in a weak light; and its black outline against
// the sky from forty metres. `crag` and `wire`: six lengths end to end, by day and by night. The night here is rough: the game's own light, grain and 320 x 180 pixels are not in it.
import { Group, type Object3D } from 'three'
import { shoot } from './cut-view.ts'
import type { WildPlace } from '../../src/contract/land.ts'
import { WILD_PLACES } from '../../src/core/data/wild.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import * as wild from '../../src/assets/looks/brochure/wild/index.ts'

const press = { night: true, stock: undefined } as unknown as Press
const args = process.argv.slice(2), dir = args[0] ?? 'shots/wild', hand = args[1] === 'plain' ? wild.plain : wild.hand, only = args[args[1] === 'plain' ? 2 : 1]?.split(',')
const cut = (draw: (m: Cut) => void): { readonly o: Object3D; readonly n: number } => { const m = new Cut(press); draw(m); return { n: m.vertexCount / 3, o: m.finish(false) } }
const floor = cut((m) => m.quad('#6b6350', [-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60])).o
const him = (x: number, z: number): Object3D => cut((m) => m.box('#c9b98f', x, 0.875, z, 0.42, 1.75, 0.26)).o
const S = { width: 960, height: 420 }
for (const which of Object.keys(WILD_PLACES) as WildPlace[]) {
  if (only !== undefined && !only.includes(which)) continue
  const { o, n } = cut((m) => hand.place(m, which, 137)), { radius, top, solids, lamp } = WILD_PLACES[which], most = wild.WILD_COST[which]
  console.log(`${which}: ${n} triangles${n > most ? ` OVER ${most}` : ''}`)
  const feet = cut((m) => { for (const s of solids) 'radius' in s ? m.disc('#ff2a10', s.at[0], 0.02, s.at[1], s.radius, s.radius, 10) : m.at([(s.a[0] + s.b[0]) / 2, 0.02, (s.a[1] + s.b[1]) / 2], Math.atan2(-(s.b[1] - s.a[1]), s.b[0] - s.a[0]), () => m.quad('#ff2a10', [-Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 2 - s.thick / 2, 0, s.thick / 2], [Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 2 + s.thick / 2, 0, s.thick / 2], [Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 2 + s.thick / 2, 0, -s.thick / 2], [-Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 2 - s.thick / 2, 0, -s.thick / 2])) }).o
  const far = radius * 2.1 + 2
  shoot(`${dir}/${which}-day.png`, [floor, him(-radius - 0.9, 1.2), feet, o], { ...S, eye: [far * 0.55, 2.4, far], at: [0, top * 0.36, 0], fov: 52, light: 'day' })
  for (const [name, a] of [['front', 0.25], ['back', 3.4]] as const) shoot(`${dir}/${which}-night-${name}.png`, [floor, o], { ...S, eye: [Math.sin(a) * 10, 1.62, Math.cos(a) * 10], at: [0, 1.3, 0], fov: 60, light: 'night', lamps: [[Math.sin(a) * 9, 1.9, Math.cos(a) * 9, 2.4], ...(lamp === undefined ? [] : [[lamp.at[0], lamp.at[1], lamp.at[2] + 0.5, lamp.power * 0.5] as const])] })
  shoot(`${dir}/${which}-far.png`, [floor, o], { ...S, eye: [14, 1.62, 37], at: [0, 2, 0], fov: 60, light: 'night' })
}
for (const what of ['crag', 'wire'] as const) {
  if (only !== undefined && !only.includes(what)) continue
  const row = new Group(), long = what === 'crag' ? 4.4 : 3.4
  let most = 0
  for (let i = 0; i < 6; i++) { const { o, n } = cut((m) => (what === 'crag' ? hand.crag(m, long, 1.3, 5 + (i % 3) * 0.7, 31 * i) : hand.wire(m, long, 1.9, 31 * i, i === 2))); most = Math.max(most, n); o.position.set((i - 2.5) * long, 0, Math.sin(i) * 0.3); o.rotation.y = 0.12 * Math.cos(i * 2); row.add(o) }
  console.log(`${what}: ${most} triangles a length${most > wild.WILD_COST[what] ? ` OVER ${wild.WILD_COST[what]}` : ''}`)
  shoot(`${dir}/${what}-day.png`, [floor, him(-6, 3), row], { ...S, eye: [3, 1.75, 13], at: [0, 1.9, 0], fov: 60, light: 'day' })
  shoot(`${dir}/${what}-night.png`, [floor, row], { ...S, eye: [3, 1.62, 12], at: [0, 1.9, 0], fov: 60, light: 'night', lamps: [[3, 1.9, 11, 2.6]] })
}
