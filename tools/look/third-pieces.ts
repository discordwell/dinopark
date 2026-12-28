// What R418 has of its own to draw, photographed in Node with no browser, in seconds: node tools/look/third-pieces.ts [folder] [scale,small,ball,steam,wiper,card,lantern]
// `scale-near` the stables' great scale from four metres, its hand half round; `scale-far` from the siren, 27 m off, as he looks over his shoulder; `small` its small face beside the siren, from his eye; `ball-lid` the
// play ball from under a hatch's lid as it touches it, `ball-comes` five metres off; `steam-N` what goes up from the straw N seconds in, from nine metres; `wiper-N` the jeep's wiper parked, up and half way, from the
// seat; `bay-N` who sleeps in the first hall's bay N seconds after its siren holds (548; -1: asleep), from before the glass; `cards` two on the floor before the clock; `lantern` the old woods' lantern hung out of the upright. The triangles of each.
import { Group, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { moves, scale } from '../../src/assets/looks/brochure/halls/behind.ts'
import bay from '../../src/assets/looks/brochure/assets/keeper.bay.ts'
import bed from '../../src/assets/looks/brochure/assets/keeper.bed.ts'
import ball from '../../src/assets/looks/brochure/assets/prop.ball.ts'
import steam from '../../src/assets/looks/brochure/assets/prop.steam.ts'
import { wiper } from '../../src/assets/looks/brochure/journey/wiper.ts'
import { SCALE } from '../../src/core/data/silences.ts'

const press = { night: true, stock: undefined } as unknown as Press
const [dir = 'shots/third', only = 'scale,small,ball,steam,wiper,card,lantern'] = process.argv.slice(2), wants = new Set(only.split(','))
const count = (o: Object3D): number => { let n = 0; o.traverse((x) => { const g = (x as { geometry?: { attributes: { position?: { count: number } } } }).geometry; if (g?.attributes.position) n += g.attributes.position.count / 3 }); return n }
const cut = (what: string, draw: (m: Cut) => void): Object3D => { const m = new Cut(press); draw(m); const o = m.finish(false); console.log(`${what}: ${count(o)} triangles`); return o }
const stand = (o: Object3D, x: number, y: number, z: number, yaw = 0, roll = 0, tilt = 0, size = 1): Object3D => { const g = new Group(); g.add(o); g.position.set(x, y, z); g.rotation.set(tilt, yaw, roll, 'YXZ'); g.scale.setScalar(size); return g }
const S = { width: 960, height: 540, fov: 52, light: 'night' as const }
const look = (name: string, view: Omit<View, 'width' | 'height'>, things: readonly Object3D[]): void => shoot(`${dir}/${name}.png`, things, { ...S, ...view })
const floor = (y = 0, col = '#5b4c38'): Object3D => cut('floor', (m) => m.quad(col, [-30, y, 30], [30, y, 30], [30, y, -30], [-30, y, -30]))

if (wants.has('scale') || wants.has('small')) {
  const { face, small } = SCALE, turned = (share: number): number => -2 * Math.PI * SCALE.turns * share, hand = (): Object3D => cut('hand', (m) => moves(m, 0))
  const all = [cut('scale', scale), stand(hand(), 0, face.high, face.z, 0, turned(0.55), 0, face.radius), stand(hand(), small.x, small.high, small.z, small.turn, turned(0.55), 0, small.radius), floor()]
  const lamps = [[0, 3, -9, 1.2], [0, 3, 10, 1.2]] as const
  if (wants.has('scale')) { look('scale-near', { eye: [1.9, 1.68, -8.6], at: [0, 1.7, -13.4], lamps }, all); look('scale-far', { eye: [0, 1.68, 13], at: [0, 1.9, -16], lamps }, all) }
  if (wants.has('small')) look('small', { eye: [0, 1.68, 12.8], at: [-1.3, 1.7, 16], lamps }, all)
}
if (wants.has('ball')) {
  const at = (x: number, z: number, rolled: number): Object3D => { const b = ball.make(0, 'breach'); b.setPose('on', rolled); return stand(b.root, x, 0, z, Math.PI) }
  look('ball-lid', { eye: [0, 0.5, 0], at: [0, 0.42, 1], lamps: [[0.4, 0.4, 0.2, 0.8]] }, [at(0.1, 0.86, 2.2), floor(0, '#2f3a2c')])
  look('ball-comes', { eye: [0, 0.5, 0], at: [0, 0.4, 5], lamps: [[0.4, 0.4, 0.2, 1.4]] }, [at(0.8, 5, 0.9), floor(0, '#2f3a2c')])
}
if (wants.has('steam')) for (const t of [0.6, 3, 7.6]) {
  const s = steam.make(0, 'breach')
  s.setPose('on', t)
  look(`steam-${t}`, { eye: [0, 0.5, 9], at: [0, 0.9, 0], fov: 34, lamps: [[0, 2.2, -0.5, 1.6]] }, [bed.make(0, 'breach').root, stand(s.root, 0, 0.08, 0), floor(0, '#2f3a2c')])
}
if (wants.has('wiper')) for (const [name, roll] of [['parked', 1.42], ['up', -0.33], ['half', 0.51]] as const) {
  const pane = cut('pane', (m) => m.quad('#22303a', [-1, 1.25, 0.72], [1, 1.25, 0.72], [1, 1.95, 0.49], [-1, 1.95, 0.49]))
  look(`wiper-${name}`, { eye: [0.44, 1.62, -0.2], at: [0.44, 1.58, 1], fov: 58, lamps: [[0.4, 1.4, -0.1, 0.35]] }, [pane, stand(cut('wiper', wiper), 0.34, 1.34, 0.662, 0, roll, -0.315)])
}
if (wants.has('card')) look('cards', { eye: [0, 1.68, 2.2], at: [0, 0, 0], lamps: [[0, 2.6, 0.6, 1]] }, [stand(cut('card', (m) => moves(m, 4)), -0.25, 0.004, 0, 0.5), stand(cut('card', (m) => moves(m, 4)), 0.3, 0.004, 0.25, -0.3), floor(0, '#788887')])
if (wants.has('bay')) for (const t of [-1, 2.1, 5, 10, 14]) {
  const b = bay.make(0, 'breach')
  b.setPose(t < 0 ? 'idle' : 'stir', Math.max(0, t))
  look(`bay-${t}`, { eye: [-1.6, 1.68, 2.2], at: [-0.9, 1.35, -2.6], fov: 48, lamps: [[-1.7, 3.9, -1.7, 2.4], [1.3, 3.9, -1.7, 2.4]] }, [b.root])
}
if (wants.has('lantern')) look('lantern', { eye: [0, 1.68, 3.4], at: [0, 2.1, 0], lamps: [[0, 2, 0.3, 1.3]] }, [stand(cut('lantern', (m) => moves(m, 2)), 0, 2.69, 0, 0, 0.3), floor()])
