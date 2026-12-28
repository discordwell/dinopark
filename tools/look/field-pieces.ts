// What stands by itself in the open land between the roads of the night (src/assets/looks/brochure/field, R434), photographed in Node with no browser, in seconds:
//   node tools/look/field-pieces.ts [folder] [plain] [only,these]
// Of each one picture of three: by day from some five metres with a person's outline (1.75 m); by night from six, as his own eyes light it; and from twenty-two metres against the low sky, which is how it is first seen.
import { Group, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { FIELD_KINDS } from '../../src/contract/journey.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import * as field from '../../src/assets/looks/brochure/field/index.ts'
import { FIELD_MAKES } from '../../src/core/data/field.ts'

const press = { night: true, stock: undefined } as unknown as Press
const args = process.argv.slice(2), dir = args[0] ?? 'shots/field', plain = args[1] === 'plain', hand = plain ? field.plain : field.hand, only = args[plain ? 2 : 1]?.split(',')
const cut = (draw: (m: Cut) => void): { readonly o: Object3D; readonly n: number } => { const m = new Cut(press); draw(m); return { n: m.vertexCount / 3, o: m.finish() } }
const floor = cut((m) => m.quad('#4a4a3c', [-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60])).o, him = (x: number): Object3D => cut((m) => m.box('#c9b98f', x, 0.875, -0.4, 0.42, 1.75, 0.26)).o
/** The low sky over the burning island, behind it. */
const sky = cut((m) => { m.wash('#8a5a34', '#1d2a33', [-60, 0, -34], [60, 0, -34], [60, 13, -34], [-60, 13, -34]) }).o
const S = { width: 640, height: 400 }
for (const kind of FIELD_KINDS) {
  if (only !== undefined && !only.includes(kind)) continue
  const stands = cut((m) => hand.stands(m, kind)), moves = cut((m) => hand.moves(m, kind)), motion = field.FIELD_MOTION[kind], make = FIELD_MAKES[kind], C = field.FIELD_COST
  console.log(`${kind}: stands ${stands.n}${stands.n > C.stands ? ` OVER ${C.stands}` : ''}, moves ${moves.n}${moves.n > C.moves ? ` OVER ${C.moves}` : ''} triangles`)
  const g = new Group()
  g.add(stands.o)
  if (motion !== undefined) for (const [x, y, z] of motion.each ?? [[0, 0, 0]]) { const o = moves.o.clone(); o.position.set(motion.pivot[0] + x, motion.pivot[1] + y, motion.pivot[2] + z); o.rotation[motion.axis] = (motion.by * 0.5) % 3; g.add(o) }
  const wide = Math.max(2.4, make.radius, make.high * 0.8), day: Omit<View, 'width' | 'height'> = { eye: [wide * 0.9, 1.65, wide * 1.7 + 1.4], at: [0, make.high * 0.45, 0], fov: 52, light: 'day' }
  shoot(`${dir}/${kind}-day.png`, [floor, him(-wide * 0.62), g], { ...S, ...day })
  shoot(`${dir}/${kind}-near.png`, [floor, g], { ...S, eye: [wide * 0.5, 1.65, 5.6 + wide * 0.4], at: [0, 1, 0], fov: 52, light: 'night', lamps: [[wide * 0.5, 1.9, 5.4 + wide * 0.4, 1.6]] })
  shoot(`${dir}/${kind}-far.png`, [floor, sky, g], { ...S, eye: [2, 1.65, 22], at: [0, 1.6, 0], fov: 52, light: 'night', lamps: [[2, 1.9, 21.5, 1.2]] })
}
