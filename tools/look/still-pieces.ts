// What somebody left a minute ago under a lamp by the road (src/assets/looks/brochure/still), photographed in Node with no browser, in seconds:
//   node tools/look/still-pieces.ts [folder] [plain] [only,these]
// Of each one picture of four: by day light from three metres with a person's outline (1.75 m); the same with its moving part a quarter of its way on; by night under its lamp from four metres; and from twelve.
import { Group, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { STILL_KINDS } from '../../src/contract/journey.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import * as still from '../../src/assets/looks/brochure/still/index.ts'

const press = { night: true, stock: undefined } as unknown as Press
const args = process.argv.slice(2), dir = args[0] ?? 'shots/still', hand = args[1] === 'plain' ? still.plain : still.hand, only = args[args[1] === 'plain' ? 2 : 1]?.split(',')
const cut = (draw: (m: Cut) => void): { readonly o: Object3D; readonly n: number; readonly wide: number } => { const m = new Cut(press); draw(m); let wide = 0; m.facets((c) => c.forEach(([x, , z]) => { wide = Math.max(wide, Math.hypot(x, z)) })); return { n: m.vertexCount / 3, o: m.finish(false), wide } }
const floor = cut((m) => m.quad('#6b6350', [-30, 0, 30], [30, 0, 30], [30, 0, -30], [-30, 0, -30])).o, him = cut((m) => m.box('#c9b98f', -1.7, 0.875, -0.5, 0.42, 1.75, 0.26)).o
const S = { width: 640, height: 480 }
for (const kind of STILL_KINDS) {
  if (only !== undefined && !only.includes(kind)) continue
  const stands = cut((m) => hand.stands(m, kind, false)), moves = cut((m) => hand.moves(m, kind)), motion = still.STILL_MOTION[kind], C = still.STILL_COST
  console.log(`${kind}: stands ${stands.n}${stands.n > C.stands ? ` OVER ${C.stands}` : ''}, moves ${moves.n}${moves.n > C.moves ? ` OVER ${C.moves}` : ''} triangles; reaches ${stands.wide.toFixed(2)} m${stands.wide > still.STILL_REACH ? ` OVER ${still.STILL_REACH}` : ''}`)
  const posed = (by: number): Object3D => { const g = new Group(), p = new Group(); p.add(moves.o.clone()); p.position.set(...motion.pivot); p.rotation[motion.axis] = by; g.add(stands.o.clone(), p); return g }
  const day: Omit<View, 'width' | 'height'> = { eye: [1.3, 1.5, 3.1], at: [0, 0.85, 0], fov: 50, light: 'day' }
  shoot(`${dir}/${kind}-day.png`, [floor, him, posed(0)], { ...S, ...day })
  shoot(`${dir}/${kind}-moved.png`, [floor, him, posed(motion.how === 'turns' ? 0.8 : motion.by)], { ...S, ...day })
  shoot(`${dir}/${kind}-night.png`, [floor, posed(0)], { ...S, eye: [1.6, 1.62, 3.7], at: [0, 0.8, 0], fov: 52, light: 'night', lamps: [[-1.2, 4.6, -1.4, 5], [1.4, 1.7, 3.2, 1.1]] })
  shoot(`${dir}/${kind}-far.png`, [floor, posed(0)], { ...S, eye: [4, 1.62, 11.3], at: [0, 1.2, 0], fov: 52, light: 'night', lamps: [[-1.2, 4.6, -1.4, 5]] })
}
