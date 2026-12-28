// The high land's lift (src/assets/looks/brochure/lift, R402) photographed in Node with no browser, in seconds: node tools/look/lift-pieces.ts [folder] [plain|hand] [names, by commas]
//   cabin   as he stands in its door, its lamp on; dark: the same with its lamp out; ahead: from the middle of it, over its front; brake: down at the brake; running: brake off; crank: turned round, down at the crank; beside: from another deck, ten metres off
//   gate    from the deck; steps: from three treads below it
//   raptor, crested, horn, spikes, jaws, whip   at the side of his cabin. Add -dark for the same without the lamp, -low from a crouch, -rake along the side.
//   house   the house over the shaft from the ground, nine metres off; far: from sixty; over: coming in over it, as he does; into: straight down into it from the cabin; well: in the shaft, looking down to the hall's light; day: all of it in plain light
//   sign    the board from 14 metres; sign-far: from 60. Its triangles against the seam's most.
import { Group, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { nightCabin, nightStation } from '../../src/assets/looks/brochure/gondola/night.ts'
import { lineInk } from '../../src/assets/looks/brochure/gondola/index.ts'
import { Cut, PI, type Press } from '../../src/assets/looks/brochure/ink.ts'
import * as lift from '../../src/assets/looks/brochure/lift/index.ts'
import { WORKS, type LiftHand } from '../../src/assets/looks/brochure/lift/seam.ts'
import { hand as ways } from '../../src/assets/looks/brochure/ways/index.ts'
import { cablewayOf } from '../../src/core/breach/cableways.ts'
import { CABLE } from '../../src/core/data/ownNight.ts'
import { LIFT } from '../../src/core/data/chair.ts'

const press = { night: true, stock: undefined } as unknown as Press, [dir = 'shots/lift', which = 'hand', only] = process.argv.slice(2), hand: LiftHand = which === 'plain' ? lift.plain : lift.hand
const count = (o: Object3D): number => { let n = 0; o.traverse((x) => { const g = (x as { geometry?: { attributes: { position?: { count: number } } } }).geometry; if (g?.attributes.position) n += g.attributes.position.count / 3 }); return n }
const cut = (what: string, most: number, draw: (m: Cut) => void): Object3D => { const m = new Cut(press); draw(m); const o = m.finish(false), n = count(o); console.log(`${what}: ${n} triangles${n > most ? ` OVER ${most}` : ''}`); return o }
const put = (o: Object3D, x: number, y: number, z: number, yaw = 0, tilt = 0): Object3D => { const g = new Group(); g.add(o); g.position.set(x, y, z); g.rotation.set(tilt, yaw, 0); return g }
type Lamp = readonly [number, number, number, number]
const names = only?.split(','), look = (name: string, view: Omit<View, 'width' | 'height'>, things: readonly Object3D[]): void => { if (names === undefined || names.includes(name)) shoot(`${dir}/${name}.png`, [...things], { width: 960, height: 540, light: 'night', fov: 64, ...view }) }

const { brake: B, lamp: L, crank: C } = WORKS.hands, S = LIFT.shaft, inks = { cabins: lineInk.gold, towers: lineInk.cream, lamps: lineInk.orange }
/** The cabin with all that is in it: the old lift's own, open over its sides. */
const brake = put(cut('brake', 90, (m) => hand.brake(m)), B.x, B.y - 0.6, B.z, 0, -0.42)
const crank = put(cut('crank', 140, (m) => hand.crank(m)), C.x, C.y, C.z, PI)
const cabin = (lit: boolean): Object3D[] => {
  const tub = nightCabin.make(256 + 64 + 8 + 6, 'breach')
  tub.setPose(lit ? 'on' : 'dead', 0)
  return [tub.root, cut(`works ${lit ? 'lit' : 'dark'}`, 500, (m) => hand.works(m, lit)), brake, crank]
}
const lamp: Lamp = [L.x, L.y, L.z, 1.4], on = cabin(true), off = cabin(false)
look('cabin', { eye: [1.9, 1.62, 0.2], at: [-0.4, 0.8, 0.3], lamps: [lamp] }, on)
look('dark', { eye: [1.9, 1.62, 0.2], at: [-0.4, 0.8, 0.3], lamps: [[3, 4, 2, 0.5]] }, off)
look('ahead', { eye: [0, 1.62, -0.3], at: [0, 1.3, 4], lamps: [lamp] }, on)
look('brake', { eye: [0.1, 1.62, 0.1], at: [B.x, B.y - 0.15, B.z], lamps: [lamp] }, on)
look('crank', { eye: [0.05, 1.62, 0], at: [C.x, C.y - 0.1, C.z], lamps: [lamp] }, on)
look('beside', { eye: [9, 0.6, 4], at: [0, 0.8, 0], lamps: [lamp], fov: 40 }, on)
brake.rotation.x = 0.13
look('running', { eye: [0, 1.62, -0.3], at: [0.25, 1.06, 2], lamps: [lamp] }, on)
brake.rotation.x = -0.42

// The real stair runs south. Put the hinge at the left post as seen from below.
const station = cablewayOf({ ...LIFT.old, id: LIFT.id, name: '', ring: false,
  posts: [{ what: 'station', x: 0, z: 0, turn: 'south' }, { what: 'station', x: 0, z: -60 }] }, () => 0, []).stations[0]!
const { head } = station.stair, w = CABLE.stair.half, rise = station.deck - station.y
const deck = new Cut(press)
nightStation(deck, station, inks, '')
const landing = [put(deck.finish(false), w - head.x, -rise, -head.z), cut('gate', 200, (m) => hand.gate(m))]
const lamps: Lamp[] = [[station.lamp.x - head.x + w, station.lamp.y - station.deck, station.lamp.z - head.z, 2]]
look('gate', { eye: [1.56, 1.62, -1.48], at: [w, 0.84, 0], lamps }, landing)
const down = 3 / 17 // nightStation cuts seventeen treads
look('steps', { eye: [0.91, 1.62 - rise * down, CABLE.stair.run * down], at: [w, 0.75, 0], fov: 70, lamps }, landing)

for (const [kind, name] of ['raptor', 'crested', 'horn', 'spikes', 'jaws', 'whip'].entries()) {
  const hold = put(cut(name, 220, (m) => hand.claws(m, kind)), -WORKS.half.x, WORKS.side, 0, PI / 2)
  const side: View = { eye: [-0.21, 1.62, 0.28], at: [-WORKS.half.x, WORKS.side + 0.09, 0], fov: 53 }
  look(name, { ...side, lamps: [lamp] }, [...on, hold])
  look(name + '-dark', side, [...off, hold])
  look(name + '-low', { ...side, eye: [-0.34, 1.13, -0.31], fov: 64, lamps: [lamp] }, [...on, hold])
  look(name + '-rake', { ...side, eye: [-0.58, 1.57, 0.76], lamps: [lamp] }, [...on, hold])
}
const floor = CABLE.floorM.shaft, house = cut('house', 1400, (m) => hand.house(m, { wheel: [0, -CABLE.gaugeM], floor, cable: floor + CABLE.hangM, inks })), its: Lamp = [S.lamp.x, S.lamp.y, S.lamp.z, 1.9]
look('house', { eye: [6.5, 1.62, 7], at: [0, 3, 0], lamps: [its] }, [house])
look('far', { eye: [30, 1.62, 52], at: [0, 4, 0], lamps: [its], fov: 40 }, [house])
look('over', { eye: [0.4, floor + 1.62, 9], at: [0, 1.5, 0], lamps: [its] }, [house])
look('into', { eye: [0, 4.6, 1.2], at: [0, 0, 0], lamps: [its, [0, 3.4, 0.6, 0.7]] }, [house])
look('well', { eye: [0.2, -0.8, 1.1], at: [-0.3, -7, -0.6], lamps: [[-0.5, -1, 0.9, 1.2], [0, -9, 0, 2]] }, [cut('well', 260, (m) => hand.well(m, 6.4))])
look('day', { eye: [9, 7, 11], at: [0, 3, 0], light: 'day', fov: 50 }, [house])
const sign = cut('sign', 420, (m) => ways.sign(m, 'cable')), lights = ways.signLamps('cable').map(([x, y, z, power]): Lamp => [x, y, z, Math.abs(power) / 2.4])
look('sign', { eye: [5, 1.62, 13], at: [0, 3, 0], lamps: lights, fov: 40 }, [sign])
look('sign-far', { eye: [10, 1.62, 60], at: [0, 3, 0], lamps: lights, fov: 40 }, [sign])
