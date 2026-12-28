// A keeper door's push plate and a hatch's handle (R447), photographed in Node with no browser, in seconds: node tools/look/plate-pieces.ts [folder]
// door-*: the leaf shut from 2.6 m, the plate half full from an arm's length, bolted; hatch-*: from where he stands to it, its handle at rest, up, half round, round.
import { Group, type Object3D } from 'three'
import { shoot } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { K } from '../../src/assets/looks/brochure/keeper.ts'
import door from '../../src/assets/looks/brochure/assets/keeper.door.ts'
import hatch from '../../src/assets/looks/brochure/assets/zone.hatch.ts'

const [dir = 'shots/plates'] = process.argv.slice(2), press = { night: true, stock: undefined } as unknown as Press
const floor = ((): Object3D => { const m = new Cut(press); m.quad(K.shade, [-5, 0, 6], [5, 0, 6], [5, 0, -3], [-5, 0, -3]); return m.finish(false) })()
const size = { width: 640, height: 400, light: 'night' } as const
for (const [name, variant, clip, t, eye, at] of [
  ['far', 10, 'open', 0, [0.4, 1.68, 2.6], [0, 1.4, 0]], ['near', 10, 'hold', 0.5, [0.15, 1.68, 0.6], [0, 1.25, -0.3]], ['bolted', 12, 'open', 0, [0.4, 1.68, 2.6], [0, 1.4, 0]], ['rises', 10, 'open', 0.5, [0.4, 1.68, 2.6], [0, 1.4, 0]],
] as const) {
  const a = door.make(variant, 'breach'), g = new Group()
  a.setPose(clip, t)
  g.add(a.root)
  shoot(`${dir}/door-${name}.png`, [g, floor], { ...size, lamps: [[0, 4.2, 0.9, 1.2], [0.6, 2.6, 2.4, 0.5]], eye: [...eye], at: [...at], fov: 60 })
}
for (const [name, t] of [['rest', 0], ['up', 0.2], ['half', 0.6], ['round', 1]] as const) {
  const a = hatch.make(5, 'breach'), g = new Group()
  a.setPose('turn', t)
  g.add(a.root)
  shoot(`${dir}/hatch-${name}.png`, [g, floor], { ...size, lamps: [[0.4, 2.6, 1.6, 1.1]], eye: [0.1, 1.68, 1.7], at: [0, 0.7, 0.2], fov: 60 })
}
