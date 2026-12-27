// The keepers' trolley and its rails (src/assets/looks/brochure/rails) photographed in Node with no browser, in seconds: node tools/look/trolley-pieces.ts [folder] [plain|a]
// `door` as he sees it from the tunnel's door, `beside` from a step off, `ride` from its footboard with its lantern lit, `turn` the corner, `stop` its end, `sacks-10`, `-5` and `-3` what lies on the rails from so far off,
// `day` all of it in plain light. The tunnel is a grey one of its size; light is its own lamps, roughly.
import { Group, Mesh, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import * as rails from '../../src/assets/looks/brochure/rails/index.ts'
import { RAILS, TROLLEY_BODY as T, type RailsHand } from '../../src/assets/looks/brochure/rails/seam.ts'

const press = { night: true, stock: undefined } as unknown as Press
const [dir = 'shots/trolley', which] = process.argv.slice(2)
const hand: RailsHand = which === 'plain' ? rails.plain : rails.hand
const OFF = 0.3
const cut = (draw: (m: Cut) => void, what: string, most: number): Object3D => { const m = new Cut(press); draw(m); const n = m.vertexCount / 3; console.log(`${what}: ${n} triangles${n > most ? ` OVER ${most}` : ''}`); return m.finish(false) }
const tunnel = (from: number, to: number): Object3D => cut((m) => {
  for (let x = from; x < to; x += 4) {
    m.box('#8d8f81', x + 2, -0.05, 0, 4, 0.1, 3.2)
    m.box('#6c7166', x + 2, 1.5, -1.65, 4, 3, 0.1); m.box('#6c7166', x + 2, 1.5, 1.65, 4, 3, 0.1); m.box('#5a5f57', x + 2, 3.05, 0, 4, 0.1, 3.2)
    m.box('#4c7363', x + 2, 0.5, -1.59, 4, 1, 0.02); m.box('#4c7363', x + 2, 0.5, 1.59, 4, 1, 0.02)
    m.box('#474d48', x + 0.1, 1.5, -1.56, 0.2, 3, 0.1); m.box('#474d48', x + 0.1, 1.5, 1.56, 0.2, 3, 0.1)
  }
}, 'tunnel', 1e9)
const bay = cut(hand.rails, 'rails, a bay', 60), track = new Group()
for (let x = -8; x < 60; x += 4) { const b = new Mesh((bay as Mesh).geometry, (bay as Mesh).material); b.position.set(x + 2, 0, OFF); track.add(b) }
const trolley = (x: number): Object3D => {
  const g = new Group(), axle = cut(hand.axle, 'an axle', 160), flame = cut(hand.flame, 'its flame', 60)
  const bar = cut(hand.bar, 'its bar', 160)
  bar.position.set(T.hinge.x, T.hinge.y, 0)
  g.add(cut((m) => hand.body(m, 17), 'the trolley', 620), bar)
  for (const a of T.axles) { const w = axle.clone(); w.position.set(a, RAILS.top + T.wheel, 0); g.add(w) }
  flame.position.set(T.lantern.x, T.lantern.y, T.lantern.z); g.add(flame)
  g.position.set(x, 0, OFF)
  return g
}
const lamps: View['lamps'] = [4, 20, 36].map((x) => [x, 2.6, 0, 0.9] as const), S = { width: 960, height: 540, fov: 52 }
const at = (o: Object3D, x: number, z = OFF): Object3D => { o.position.set(x, 0, z); return o }
const look = (name: string, view: Omit<View, 'width' | 'height'>, things: readonly Object3D[]): void => shoot(`${dir}/${name}.png`, [...things], { ...S, lamps, ...view })
const T0 = tunnel(-8, 60)
look('door', { eye: [-6, 1.62, -0.1], at: [2, 0.9, 0.2] }, [T0, track, trolley(0)])
look('beside', { eye: [-2.1, 1.62, -1], at: [0.3, 0.5, 0.3] }, [T0, track, trolley(0)])
look('ride', { eye: [T.board.x + 0.02, T.board.y + 1.62, OFF], at: [8, 0.6, OFF], lamps: [[T.lantern.x + 0.5, T.lantern.y, OFF, 0.8], [30, 2.6, 0, 0.6]] }, [T0, track, trolley(0)])
for (const d of [10, 5, 3]) look(`sacks-${d}`, { eye: [0, 1.82, OFF], at: [d, 0.3, OFF], lamps: [[1.8, 0.86, OFF, 1.2]] }, [T0, track, at(cut(hand.sacks, 'sacks', 260), d)])
look('stop', { eye: [-3, 1.62, -0.3], at: [0.2, 0.4, 0.3], lamps: [[-1, 2.6, 0, 0.9]] }, [T0, track, at(cut(hand.stop, 'the stop', 160), 0)])
const floor = cut((m) => m.box('#8d8f81', 0, -0.05, 0, 14, 0.1, 14), 'floor', 99), bend = cut(hand.bend, 'the turn', 120), into = new Group()
for (const x of [-RAILS.radius - 2, -RAILS.radius - 6]) into.add(at(new Mesh((bay as Mesh).geometry, (bay as Mesh).material), x, 0))
for (const z of [RAILS.radius + 2, RAILS.radius + 6]) { const o = at(new Mesh((bay as Mesh).geometry, (bay as Mesh).material), 0, z); o.rotation.y = Math.PI / 2; into.add(o) }
look('turn', { eye: [-4, 2.6, -1.8], at: [-0.4, 0, 0.8], light: 'day' }, [floor, bend, into])
const row = new Group()
row.add(at(trolley(0), -2.6, 0), at(cut(hand.stop, 'the stop', 160), 0.4, 0), at(cut(hand.sacks, 'sacks', 260), 2.4, 0))
look('day', { eye: [0.4, 2.2, 5.2], at: [0, 0.4, 0], light: 'day' }, [floor, row])
