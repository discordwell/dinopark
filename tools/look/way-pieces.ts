// The areas' own ways down (src/assets/looks/brochure/ways) photographed in Node with no browser, in seconds: node tools/look/way-pieces.ts [folder] [plain|a] [feed,nest,nets]
// For each way: `along` as he sees it going in from its outer end (four bays and the thing in the third), `low` the same on his knees, `foot` from the passage to its outer end, `well` as he comes down,
// `turn` the corner, `mouth-shut`, `mouth-loose`, `mouth-open` from where he stands over it, `mouth-far` from ten metres, `door` from the hall shut and half open, `sign` from 14 and from 60 metres, `day` all
// of it in plain light. nets: `flash` by lightning. feed: `gap` straight up at the missing boards. nest: heaps at 0, 0.5 and 1; nets: the sleepers at 0, 0.5 and 1. Its triangles against the seam's most.
import { Group, type Object3D } from 'three'
import { shoot, type View } from './cut-view.ts'
import { Cut, PI, type Press } from '../../src/assets/looks/brochure/ink.ts'
import * as ways from '../../src/assets/looks/brochure/ways/index.ts'
import { WAY_SHAPE, type WayHand } from '../../src/assets/looks/brochure/ways/seam.ts'
import type { Light } from '../../src/assets/looks/brochure/press.ts'
import { WAY_IDS, type WayBelow, type WayIn } from '../../src/core/data/waysIn.ts'

const press = { night: true, stock: undefined } as unknown as Press
const [dir = 'shots/ways', which = 'a', only] = process.argv.slice(2)
const hand: WayHand = which === 'plain' ? ways.plain : ways.hand
const count = (o: Object3D): number => { let n = 0; o.traverse((x) => { const g = (x as { geometry?: { attributes: { position?: { count: number } } } }).geometry; if (g?.attributes.position) n += g.attributes.position.count / 3 }); return n }
const told = new Set<string>()
const said = (o: Object3D, what: string, most: number): Object3D => { const n = count(o); if (!told.has(what)) console.log(`${what}: ${n} triangles${n > most ? ` OVER ${most}` : ''}`); told.add(what); return o }
const cut = (draw: (m: Cut) => void, what: string, most: number): Object3D => { const m = new Cut(press); draw(m); return said(m.finish(false), what, most) }
type Lamp = readonly [number, number, number, number]
/** A lamp of a piece that stands at `x`, `z` turned by `yaw`, as cut-view takes them. */
const set = (of: readonly Light[], x = 0, z = 0, yaw = 0): Lamp[] => of.map(([a, y, b, power]): Lamp => [x + a * Math.cos(yaw) + b * Math.sin(yaw), y, z - a * Math.sin(yaw) + b * Math.cos(yaw), Math.abs(power) / 2.4])
const stand = (o: Object3D, x: number, z = 0, yaw = 0, y = 0): Object3D => { const g = new Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = yaw; return g }
const S = { width: 960, height: 540, fov: 64 }
const look = (name: string, view: Omit<View, 'width' | 'height' | 'fov'> & { fov?: number }, things: readonly Object3D[]): void => shoot(`${dir}/${name}.png`, [...things], { ...S, light: 'night', ...view })

const asked = (only?.split(',') ?? WAY_IDS) as WayIn[]
for (const way of asked) {
  const sign = cut((m) => hand.sign(m, way), `${way} sign`, 420)
  look(`${way}-sign`, { eye: [5, 1.62, 13], at: [0, 3, 0], lamps: set(hand.signLamps(way)), fov: 40 }, [sign])
  look(`${way}-sign-far`, { eye: [10, 1.62, 60], at: [0, 3, 0], lamps: set(hand.signLamps(way)), fov: 40 }, [sign])
}
for (const way of asked.filter((w): w is WayBelow => w !== 'cable')) {
  const kinds = [0, 1, 3, 2, 0, 1], { high } = WAY_SHAPE[way], eye = way === 'nest' ? 0.85 : 1.62
  // The foot stands at x 4 (its front to the passage, which runs from there to -X), then six bays, the turn, and two bays more.
  const passage = [stand(cut((m) => hand.foot(m, way), `${way} foot`, 2200), 4, 0, -PI / 2), ...kinds.map((k, i) => stand(cut((m) => hand.bay(m, way, k), `${way} bay ${k}`, 900), 0.5 - 4 * i)), stand(cut((m) => hand.corner(m, way, true), `${way} corner`, 900), -23.1, 0, PI)]
  const lamps = (flash = 0): Lamp[] => [...set(hand.lamps(way, 'foot', 6, 1, flash), 4, 0, -PI / 2), ...kinds.flatMap((k, i) => set(hand.lamps(way, 'bay', k, 1, flash), 0.5 - 4 * i)), ...set(hand.lamps(way, 'corner', 4, 1, flash), -23.1, 0, PI)]
  const asleep = (share: number): Object3D[] => way === 'feed' ? [] : [stand(said((() => { const p = way === 'nest' ? hand.heap(press, 0) : hand.sleeper(press); p.pose(share, 1); return p.root })(), `${way} asleep`, way === 'nest' ? 1300 : 900), -7.5, way === 'nest' ? -1 : 0, 0, way === 'nest' ? 0.1 : high)]
  const past = way === 'nets' ? kinds.map((_, i) => stand(cut((m) => hand.beyond(m), 'beyond', 260), 0.5 - 4 * i)) : [], all = [...passage, ...past]
  look(`${way}-along`, { eye: [2.2, eye, 0.1], at: [-8, eye - 0.1, 0], lamps: lamps() }, [...all, ...asleep(0)])
  look(`${way}-low`, { eye: [-2, 0.85, 0.3], at: [-9, 0.8, -0.1], lamps: lamps() }, [...all, ...asleep(0.5)])
  look(`${way}-foot`, { eye: [-1.5, eye, 0], at: [5, 0.8, 0], lamps: lamps() }, all)
  look(`${way}-well`, { eye: [4, 5.6, 0], at: [3.7, 0, 0.01], lamps: lamps(), fov: 78 }, all)
  look(`${way}-turn`, { eye: [-17, eye, 0], at: [-24, eye - 0.3, -0.8], lamps: lamps() }, all)
  look(`${way}-day`, { eye: [-1.5, 9, 11], at: [-8, 0.5, 0], light: 'day', fov: 50 }, all)
  if (way === 'nets') { look('nets-flash', { eye: [-2, eye, -0.6], at: [-7, eye - 0.5, 6], lamps: [...lamps(1), [-8, 0, 20, 14]] }, [...all, ...asleep(0)]); look('nets-out', { eye: [-6, eye, 0.4], at: [-6.5, eye - 0.6, 8], lamps: [...lamps(1), [-8, 0, 20, 14]] }, all) }
  if (way === 'feed') look('feed-gap', { eye: [-5.6, 1.0, 0.2], at: [-7.5, 2.6, 0], lamps: lamps() }, all)
  for (const share of way === 'feed' ? [] : [0, 0.5, 1]) look(`${way}-asleep-${share * 10}`, { eye: [-5.4, way === 'nest' ? 0.8 : 1.4, 0.9], at: [-7.5, way === 'nest' ? 0.3 : 1.7, way === 'nest' ? -1 : 0], lamps: [...lamps(), [-5.6, 1.2, 0.9, 0.5]], fov: 44 }, [...all, ...asleep(share)])
  const mouth = hand.mouth(press, way); said(mouth.root, `${way} mouth`, 1500)
  for (const [name, loose, open] of [['shut', 0, 0], ['loose', 0.7, 0], ['open', 1, 1]] as const) { mouth.pose(loose, open); look(`${way}-mouth-${name}`, { eye: [0.2, 1.62, 1.75], at: [0, 0.5, 0], lamps: [...set(hand.mouthLamps(way)), [0.5, 2.2, 2.4, 0.35]] }, [mouth.root]) }
  mouth.pose(0, 0); look(`${way}-mouth-far`, { eye: [4, 1.62, 9], at: [0, 0.6, 0], lamps: set(hand.mouthLamps(way)), fov: 40 }, [mouth.root])
  const door = hand.door(press, way); said(door.root, `${way} door`, 800)
  for (const share of [0, 0.5]) { door.pose(share, 0); look(`${way}-door-${share * 10}`, { eye: [1.5, 1.62, 5.5], at: [0, 2, 0], lamps: set(hand.doorLamps(way)) }, [door.root]) }
}
