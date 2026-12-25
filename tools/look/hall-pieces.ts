// An area's own keepers' hall (src/assets/looks/brochure/halls) photographed in Node with no browser, in seconds: node tools/look/hall-pieces.ts [folder] [woods,townroad]
// `NAME-door` from a door in the far wall, `-back` from the siren's side to the far end, `-thing` what is done by hand, at rest and `-done`, `-pieces` its pieces side by side. The siren is a grey block; light is the
// hall's own lamps, roughly.
import { Group, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { handA } from '../../src/assets/looks/brochure/halls/a.ts'
import { HALL_IDS, HALLS, type HallId } from '../../src/core/data/halls.ts'

const press = { night: true, stock: undefined } as unknown as Press
const [dir = 'shots/halls', only = 'woods,townroad'] = process.argv.slice(2)
const cut = (draw: (m: Cut) => void, what: string, most: number): Object3D => { const m = new Cut(press); draw(m); const n = m.vertexCount / 3; console.log(`${what}: ${n} triangles${n > most ? ` OVER ${most}` : ''}`); return m.finish() }
for (const id of only.split(',').filter((x): x is HallId => (HALL_IDS as readonly string[]).includes(x))) {
  const { half, pieces, work } = HALLS[id], things: Object3D[] = [cut((m) => handA.shell(m, id), `${id} shell`, 9000)]
  things.push(cut((m) => { m.box('#5d6a68', 0, 2.2, half.long - 0.5, 3.3, 4.4, 1); m.quad('#4a4a44', [-half.wide, 0, half.long], [half.wide, 0, half.long], [half.wide, 5, half.long], [-half.wide, 5, half.long]) }, 'siren', 99))
  const wall = (x: number, z: number, yaw: number): void => { const m = new Cut(press); handA.wall(m, id); const w = m.finish(); w.position.set(x, 0, z); w.rotation.y = yaw; things.push(w) }
  for (let z = -half.long + 2; z < half.long; z += 4) { wall(-half.wide, z, Math.PI / 2); wall(half.wide, z, -Math.PI / 2) }
  for (let x = -half.wide + 2; x < half.wide; x += 4) if (Math.abs(x) > 2) wall(x, -half.long, 0)
  const row = new Group()
  pieces.forEach((p, i) => { const o = cut((m) => handA.piece(m, id, p.own), `${id} piece ${p.own}`, 1600); o.position.set((i - (pieces.length - 1) / 2) * 4.4, 0, 0); row.add(o) })
  const thing = handA.thing(press, id), all = [...handA.shellLamps(id, 1, 0), ...handA.thingLamps(id, 0, null)]
  const lamps = all.map(([x, y, z, power]) => [x, y, z, Math.max(0.5, power * 0.5)] as const), W = work!
  const S = { width: 1120, height: 640, lamps }
  const at = (share: number, since: number | null): void => thing.pose(share, since)
  const look = (name: string, view: Omit<View, 'width' | 'height' | 'lamps'>, more: readonly Object3D[] = []): void => shoot(`${dir}/${id}-${name}.png`, [...things, thing.root, ...more], { ...S, ...view })
  at(0, null)
  look('door', { eye: [-half.wide * 0.4, 1.62, -half.long + 0.8], at: [0.6, 1.7, 2], fov: 62 })
  look('back', { eye: [2.4, 1.62, half.long - 2], at: [-0.8, 1.5, -4], fov: 62 })
  const out = (d: number, side: number): readonly [number, number, number] => [W.at.x + Math.sin(W.turn) * d + Math.cos(W.turn) * side, 1.62, W.at.z + Math.cos(W.turn) * d - Math.sin(W.turn) * side]
  look('thing', { eye: out(2.6, 0.7), at: [W.at.x, 1.35, W.at.z], fov: 58 })
  at(1, 1.6)
  look('done', { eye: out(2.6, 0.7), at: [W.at.x, 1.6, W.at.z], fov: 58 })
  shoot(`${dir}/${id}-pieces.png`, [cut((m) => m.quad('#4a463c', [-11, 0, 4], [11, 0, 4], [11, 0, 0], [-11, 0, 0]), 'floor', 9), row], { eye: [0, 1.9, 9.5], at: [0, 1.3, 0], fov: 62, width: 1280, height: 560, light: 'day' })
}
