// What children play on (R439; src/assets/looks/brochure/garden/play.ts) with children on it as the plan has them (src/game/running/people.ts), for tools/look/play-pieces.ts:
// the three side by side with a bench and a lamp, seen as the plan is, `half` metres from the middle to the top; so many pictures, a third of a swing apart.
import { Group, type Object3D } from 'three'
import { shoot } from './cut-view.ts'
import { GARDEN_INKS, gardenAssets, gardenPiece } from '../../src/assets/looks/brochure/garden/index.ts'
import personGuest from '../../src/assets/looks/brochure/assets/person.guest.ts'
import { guestScale } from '../../src/assets/looks/brochure/guests.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import type { AssetInstance } from '../../src/contract/assets.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { INK_COMES, PLAY, type SceneryKind } from '../../src/core/data/scenery.ts'
import { act } from '../../src/core/frontback/actions.ts'
import { cellOf, newFbPark, penEnds, type FbPark, type FbPiece } from '../../src/core/frontback/park.ts'
import { spotAt } from '../../src/core/frontback/pieces.ts'
import { enters } from '../../src/core/running/guests.ts'
import { startRun } from '../../src/core/running/step.ts'
import { fromAfar } from '../../src/game/builder/gardenLayer.ts'
import { partsOf } from '../../src/game/builder/playParts.ts'
import { createPeople } from '../../src/game/running/people.ts'

const [dir = 'shots/play', half = '13', frames = '4', ink = '-1', over = '0,0'] = process.argv.slice(2), H = Number(half), [ox = 0, oz = 0] = over.split(',').map(Number)
const press = { night: false, stock: undefined } as unknown as Press
const cut = (draw: (m: Cut) => void): Object3D => { const m = new Cut(press); draw(m); return m.finish(false) }
const built = act({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 50 }, { type: 'pen', species: 'gallimimus', corner: cellOf(12, 8), turn: 'south', fence: 'wire' })
if (!built.ok) throw new Error(built.refusal.code)
const run = startRun({ seed: 1, endsAt: 3, park: built.park }), pen = built.park.pens[0]!, home = penEnds(pen).front
const X = 70, Y = 60, kinds: readonly (readonly [SceneryKind, number, number])[] = [['swing', 0, 0], ['seesaw', 1, 0], ['sandpit', 2, 0], ['bench', 1, 2], ['lamp', 3, 0]]
const decor = kinds.map(([kind, i, j], id): FbPiece => ({ id: id + 1, kind, spot: spotAt(X + i, Y + j), turn: 'south', look: 0, ink: Number(ink) < 0 ? INK_COMES[kind] ?? 0 : Number(ink) % GARDEN_INKS.length, day: 0 }))
run.park = { ...run.park, decor } as FbPark
let id = 0
const family = (seat: number, places: readonly number[], from: number): void => { const p = enters(run, { id: id++, size: 2 + places.length, home, came: pen.id, wants: 1, legs: 40 }); p.doing = 'rest'; p.seat = seat; p.play = { out: run.tick - 60, from: run.tick + from, to: run.tick + from + PLAY.ticks, places } }
family(1, [0], -48); family(1, [1], -22); family(1, [0], 30); family(2, [0, 1], -30); family(3, [0, 1], -20); family(3, [2], -9)

const defs = new Map(gardenAssets(new Map()).map((d) => [d.name as string, d]))
const put = (made: AssetInstance, at: { x: number; y: number; z: number }, facing: number, tilt = 0, roll = 0, scale = 1): Object3D => { const g = new Group(); made.root.position.set(at.x - (X + 1.5) * 6, at.y, at.z - (Y + 1) * 6); made.root.rotation.set(-tilt, facing, roll, 'YXZ'); made.root.scale.setScalar(scale); g.add(made.root); return g }
const entity = (e: EntityView): Object3D => put(defs.get(e.asset)!.make(e.variant ?? 0, 'builder'), e.at, e.facing, e.tilt, e.roll, e.scale)
const floor = cut((m) => m.quad('#8fc46f', [-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60])), people = createPeople(), size = guestScale(H)
const step = 0.1
let seen = people.frame(run, 0, step, undefined, undefined, false, H)
for (let i = 0; i < 40; i++) seen = people.frame(run, 0, step, undefined, undefined, false, H)
for (let n = 0; n < Number(frames); n++) {
  for (let i = 0; i < 7; i++) seen = people.frame(run, 0, step, undefined, undefined, false, H)
  const pieces = decor.map((p) => fromAfar(gardenPiece('g', p, () => undefined, null), H)), all = [...pieces, ...pieces.flatMap((e) => partsOf(e, seen.play.sways)), ...seen.play.coats]
  const guests = seen.guests.filter((g) => !g.hidden).map((g, i) => { const made = personGuest.make(g.variant % 12, 'builder'); made.setPose(g.clip ?? 'walk', g.clipTime ?? n * 0.7 + i * 0.37); return put(made, { x: g.x, y: g.y ?? 0, z: g.z }, g.facing, g.tilt, 0, size * (g.size ?? 1)) })
  // As the plan's own camera has it: 30 degrees down from the south-east, from so far that nothing comes nearer.
  const far = H / Math.tan((3 * Math.PI) / 180), k = Math.cos(Math.PI / 6) * Math.SQRT1_2
  shoot(`${dir}/play-${half}-${n}.png`, [floor, ...all.map(entity), ...guests], { eye: [ox + k * far, 0.5 * far + 1.4, oz + k * far], at: [ox, 1.4, oz], fov: 6, light: 'day', width: 800, height: 500 })
  console.log(`${dir}/play-${half}-${n}.png`)
}
