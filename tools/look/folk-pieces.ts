// The ten people with something of their own to do and what may be built for each (src/assets/looks/brochure/folk), photographed in Node with no browser, in seconds:
//   node tools/look/folk-pieces.ts [folder] [things,people,props,plan,night,scenes] [only these: telescope,phone]
// scenes: each of the ten before anything is built for him, a row each, six times three seconds apart.
// things: each by day from near, with whoever is on it, life size; plan: all of them from where one plays, aslant from above, people as large as they are drawn there; people: the new figures, each in its poses;
// props: what stands by them before; night: each thing from five metres by the little light a man carries.
import { Group, type Object3D } from 'three'
import { picture, sheet, shoot } from './cut-view.ts'
import campDay from '../../src/assets/looks/brochure/assets/camp.day.ts'
import folkPart, { folkParts } from '../../src/assets/looks/brochure/folk/part.ts'
import folkProp from '../../src/assets/looks/brochure/assets/folk.prop.ts'
import personCamp from '../../src/assets/looks/brochure/assets/person.camp.ts'
import personFolk from '../../src/assets/looks/brochure/assets/person.folk.ts'
import { folkHand } from '../../src/assets/looks/brochure/folk/index.ts'
import { FOLK_FIGURES, FOLK_PROPS, type FolkClip, type FolkFigure, type FolkPlace } from '../../src/assets/looks/brochure/folk/seam.ts'
import { GARDEN_INKS } from '../../src/assets/looks/brochure/garden/seam.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { tile } from '../../src/assets/looks/brochure/kit.ts'
import { gardenAssets, gardenPiece } from '../../src/assets/looks/brochure/garden/index.ts'
import { FOLK, FOLK_THINGS, FOLK_WANTS, type FolkThing } from '../../src/core/data/folk.ts'
import type { FbPark, FbPiece } from '../../src/core/frontback/park.ts'
import { middleOf, spotAt } from '../../src/core/frontback/pieces.ts'
import { partsOf } from '../../src/game/builder/playParts.ts'
import { createFolkShow, type FolkNow } from '../../src/game/running/folk.ts'
import { INK_COMES, SCENERY } from '../../src/core/data/scenery.ts'

const [dir = 'shots/folk', kinds = 'things,people,props,plan', these = ''] = process.argv.slice(2), parts = kinds.split(','), some = these ? these.split(',') : null
const press = { night: false, stock: undefined } as unknown as Press
const cut = (draw: (m: Cut) => void): Object3D => { const m = new Cut(press); m.surface = tile.enamel; draw(m); return m.finish(false) }
const floor = cut((m) => m.quad('#a9b96b', [-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60]))
const at = (o: Object3D, x: number, y: number, z: number, turn = 0, size = 1): Object3D => { const g = new Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(size); return g }
const person = (who: FolkFigure | 'painter' | 'child' | 'him', clip: string, time: number): Object3D => {
  const camp = { painter: 4, child: 5, him: 1 } as const, a = who in camp ? personCamp.make(camp[who as keyof typeof camp], 'builder') : personFolk.make(FOLK_FIGURES.indexOf(who as FolkFigure), 'builder')
  a.setPose(clip, time)
  return a.root
}
const WHO: Readonly<Record<FolkThing, FolkFigure | 'painter' | 'child' | 'him'>> = { easel: 'painter', telescope: 'gazer', bandstand: 'bandmaster', kites: 'child', phone: 'reporter', tap: 'gardener', shelter: 'walker', cycles: 'postman', fireplace: 'him' }
/** A thing with what moves of it, and the first `n` of its places taken. */
function whole(thing: FolkThing, n: number, size = 1): Object3D[] {
  const ink = INK_COMES[thing] ?? 0, stands = cut((m) => folkHand.stands(m, thing, GARDEN_INKS[ink]!)), moves = folkParts(thing, ink).map(({ variant, pivot }) => { const a = folkPart.make(variant, 'builder'); a.setPose('on', 1.3); return at(a.root, ...pivot) })
  const who = (p: FolkPlace, i: number): Object3D => at(person(i === 0 ? WHO[thing] : i === 1 ? 'minder' : 'gazer', i === 0 || p.clip === 'sit' ? p.clip : 'idle', 0.7), p.x, p.y, p.z, p.facing, size)
  return [stands, ...moves, ...folkHand.places[thing].slice(0, n).map(who)]
}
const DAY = { light: 'day' as const, width: 720, height: 480 }, things = FOLK_THINGS.filter((t) => !some || some.includes(t))
if (parts.includes('things')) for (const t of things) {
  const d = t === 'bandstand' || t === 'kites' ? 15 : 8
  shoot(`${dir}/${t}.png`, [floor, ...whole(t, 3)], { ...DAY, eye: [d * 0.55, d * 0.5, d * 0.85], at: [0, 1.2, 0], fov: 46 })
}
if (parts.includes('night')) for (const t of things) {
  const d = t === 'bandstand' || t === 'kites' ? 9 : 5
  shoot(`${dir}/${t}-night.png`, [floor, ...whole(t, 0)], { ...DAY, light: 'night', eye: [d * 0.35, 1.65, d * 0.95], at: [0, 1.3, 0], fov: 62, lamps: [[d * 0.35, 1.7, d * 0.95, 1.4]] })
}
// From where one plays: 45 degrees round, 30 down, some seven points a metre.
if (parts.includes('plan')) {
  const row = things.flatMap((t, i) => whole(t, 2, 1.7).map((o) => at(o, ((i % 5) - 2) * 15 - Math.floor(i / 5) * 4, 0, Math.floor(i / 5) * 17 - 8)))
  shoot(`${dir}/plan.png`, [floor, ...row], { light: 'day', width: 1100, height: 560, eye: [150, 122, 150], at: [0, 0, 0], fov: 18 })
}
if (parts.includes('people')) {
  const POSES: Readonly<Record<FolkFigure, readonly (FolkClip | 'idle' | 'sit' | 'walk')[]>> = { gazer: ['gaze', 'peer'], small: ['swung', 'idle'], minder: ['swings', 'idle'], bandmaster: ['conduct', 'idle'], reporter: ['write', 'phone'], gardener: ['water', 'walk'], walker: ['sit', 'idle'], postman: ['steady', 'walk'] }
  const row = FOLK_FIGURES.flatMap((who, i) => POSES[who].map((clip, k) => at(person(who, clip, 0.5), (i % 4 - 1.5) * 2.9 + (k - 0.5) * 1.25, 0, 0, k ? -0.4 : 0.35)))
  for (const half of [0, 1]) shoot(`${dir}/people-${half + 1}.png`, [floor, ...row.slice(half * 8, half * 8 + 8)], { light: 'day', width: 1200, height: 420, eye: [0, 2, 9], at: [0, 0.95, 0], fov: 24 })
}
// Each of the ten before anything is built for him (game/running/folk.ts), a row each, at so many seconds of what he does.
if (parts.includes('scenes')) {
  const DEFS = { 'person.folk': personFolk, 'person.camp': personCamp, 'folk.prop': folkProp, 'camp.day': campDay } as const, W = 300, H = 210, rows: Uint8Array[] = []
  for (const who of FOLK.filter((f) => !some || some.includes(f))) {
    const show = createFolkShow(), now: FolkNow = { on: 'x', site: {} as FbPark, out: [{ who, on: 'x', piece: null, at: { x: 0, z: 0 }, nth: 2 }], run: false, gate: { x: 0, z: 0 } }
    for (let t = 0, shots = 0; shots < 6; t += 0.05) {
      show.frame(now, 0.05, 0.05, 20, () => true)
      if (t < shots * 3.1) continue
      shots++
      const seen = show.views().flatMap((e) => { const def = DEFS[e.asset as keyof typeof DEFS], a = def.make(e.variant ?? 0, 'builder'); if (e.clip) a.setPose(e.clip, e.clipTime); const g = new Group(); g.add(a.root); g.position.set(e.at.x, e.at.y - 0.12, e.at.z); g.rotation.set(-(e.tilt ?? 0), e.facing, e.roll ?? 0, 'YXZ'); g.scale.setScalar(e.scale); return [g] })
      const far = who === 'flyer' || who === 'gardener' ? 15 : 7.5
      rows.push(picture([floor, ...seen], { light: 'day', width: W, height: H, eye: [far * 0.62, far * 0.55, far * 0.62], at: who === 'flyer' ? [0, 2.4, 0] : [0, 0.7, 0], fov: 42 }))
    }
  }
  sheet(`${dir}/scenes.png`, rows, W, H, 6)
}
// And each at what was built for him, as the page lays it, five times four seconds apart.
if (parts.includes('there')) {
  const garden = new Map(gardenAssets(new Map()).map((d) => [d.name as string, d])), DEFS = new Map<string, { make: typeof personFolk.make }>([['person.folk', personFolk], ['person.camp', personCamp], ['folk.prop', folkProp]])
  const W = 340, H = 240, rows: Uint8Array[] = []
  for (const who of FOLK.filter((f) => !some || some.includes(f))) {
    const kind = FOLK_WANTS[who], piece: FbPiece = { id: 1, kind, spot: spotAt(20, 20), turn: 'south', look: 0, ink: INK_COMES[kind] ?? 0, day: 0 }, mid = middleOf(piece), show = createFolkShow()
    const now: FolkNow = { on: 'x', site: {} as FbPark, out: [{ who, on: 'x', piece, at: mid, nth: 2 }], run: false, gate: mid }, e = gardenPiece('p', piece, () => undefined, null)
    for (let t = 0, shots = 0; shots < 5; t += 0.05) {
      show.frame(now, 0.05, 0.05, 20, () => true)
      if (t < shots * 4.1) continue
      shots++
      const seen = [e, ...partsOf(e, show.swings({ sways: new Map(), coats: [] }).sways, t), ...show.views()].map((v) => { const a = (garden.get(v.asset) ?? DEFS.get(v.asset)!).make(v.variant ?? 0, 'builder'); if (v.clip) a.setPose(v.clip, v.clipTime); const g = new Group(); g.add(a.root); g.position.set(v.at.x - mid.x, v.at.y - (v.asset.startsWith('person') ? 0.12 : 0), v.at.z - mid.z); g.rotation.set(-(v.tilt ?? 0), v.facing, v.roll ?? 0, 'YXZ'); g.scale.setScalar(v.scale); return g })
      const far = SCENERY[kind].spots[0] === 2 ? 14 : 8
      rows.push(picture([floor, ...seen], { light: 'day', width: W, height: H, eye: [far * 0.6, far * 0.5, far * 0.75], at: [0, 1.2, 0], fov: 46 }))
    }
  }
  sheet(`${dir}/there.png`, rows, W, H, 5)
}
if (parts.includes('props')) {
  const row = FOLK_PROPS.map((_, i) => { const a = folkProp.make(i, 'builder'); a.setPose('on', 0.4); return at(a.root, (i - 2.5) * 1.7, 0, 0, 0.3) })
  shoot(`${dir}/props.png`, [floor, ...row], { light: 'day', width: 1200, height: 420, eye: [0, 1.7, 7.5], at: [0, 0.5, 0], fov: 32 })
}
