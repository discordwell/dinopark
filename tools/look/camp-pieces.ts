// The people of the evenings and what stands about them (R432; src/assets/looks/brochure/assets/person.camp.ts, camp.day.ts), photographed in Node with no browser, in seconds:
//   node tools/look/camp-pieces.ts [folder] [people,easel,scenes,roof]
// roof: the small roof he may set over them; people: the seven, in the pose each has out there; easel: the picture evening after evening; scenes: each camp as it is laid out by day (src/game/areas/camps.ts).
import { Group, type Object3D } from 'three'
import { shoot } from './cut-view.ts'
import campDay from '../../src/assets/looks/brochure/assets/camp.day.ts'
import campRoof from '../../src/assets/looks/brochure/assets/camp.roof.ts'
import personCamp, { CAMPERS } from '../../src/assets/looks/brochure/assets/person.camp.ts'
import personKeeper from '../../src/assets/looks/brochure/assets/person.keeper.ts'
import propStill from '../../src/assets/looks/brochure/assets/prop.still.ts'
import { Cut, type Press } from '../../src/assets/looks/brochure/ink.ts'
import { EASEL_STAGES } from '../../src/assets/looks/brochure/still/a-easel.ts'
import type { CampKind } from '../../src/contract/journey.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { createCamps } from '../../src/game/areas/camps.ts'

const [dir = 'shots/camps', only = 'people,easel,scenes'] = process.argv.slice(2), parts = only.split(',')
const press = { night: false, stock: undefined } as unknown as Press
const cut = (draw: (m: Cut) => void): Object3D => { const m = new Cut(press); draw(m); return m.finish(false) }
const floor = cut((m) => m.quad('#a9b96b', [-30, 0, 30], [30, 0, 30], [30, 0, -30], [-30, 0, -30]))
const DEFS = { 'camp.roof': campRoof, 'person.camp': personCamp, 'person.keeper': personKeeper, 'camp.day': campDay, 'prop.still': propStill } as const
const put = (e: Pick<EntityView, 'asset' | 'variant' | 'at' | 'facing' | 'clip' | 'clipTime'>): Object3D[] => {
  if (!(e.asset in DEFS)) return []
  const a = DEFS[e.asset as keyof typeof DEFS].make(e.variant ?? 0, 'builder')
  if (e.clip) a.setPose(e.clip, e.clipTime)
  a.root.position.set(e.at.x, e.at.y - 0.12, e.at.z)
  a.root.rotation.y = e.facing
  const g = new Group()
  g.add(a.root)
  return [g]
}
const DAY = { light: 'day' as const, width: 800, height: 420 }
if (parts.includes('people')) {
  const poses = ['sit', 'sit', 'dance', 'dance', 'paint', 'fly', 'hold'] as const
  const row = CAMPERS.flatMap((_, i) => put({ asset: 'person.camp', variant: i, at: { x: (i - 3) * 1.15, y: 0.12, z: 0 }, facing: i === 3 ? Math.PI * 0.8 : 0.35, clip: poses[i]!, clipTime: 0.4 }))
  shoot(`${dir}/people.png`, [floor, ...row], { ...DAY, eye: [0.6, 2.1, 6.6], at: [0, 0.85, 0], fov: 44 })
}
if (parts.includes('easel')) {
  const row = Array.from({ length: EASEL_STAGES }, (_, i) => put({ asset: 'camp.day', variant: 10 + i, at: { x: (i - 2.5) * 1.75, y: 0.12, z: 0 }, facing: 0, clip: 'on', clipTime: 0 })).flat()
  shoot(`${dir}/pictures.png`, [floor, ...row], { ...DAY, eye: [0, 1.5, 8.6], at: [0, 0.95, 0], fov: 40 })
}
if (parts.includes('roof')) {
  const camps = createCamps(() => 1), roof = put({ asset: 'camp.roof', variant: 0, at: { x: 0, y: 0.12, z: 0 }, facing: Math.PI / 4, clip: null, clipTime: 0 })
  camps.frame([{ kind: 'kettle', by: 'high', at: { x: 0, z: 0 }, nth: 1, after: false }], 1.2, 1.2, 60, false)
  shoot(`${dir}/roof.png`, [floor, ...camps.views().flatMap(put), ...roof], { ...DAY, eye: [5.6, 4, 5.6], at: [0, 1.1, 0], fov: 46 })
}
if (parts.includes('scenes')) for (const after of [false, true]) for (const kind of ['kettle', 'gramophone', 'easel', 'kite'] as const satisfies readonly CampKind[]) {
  const camps = createCamps(() => 1)
  camps.frame([{ kind, by: 'high', at: { x: 0, z: 0 }, nth: after ? 1 : 4, after, ...(after && kind === 'kettle' ? { third: { man: 'Reyes', of: null } } : {}) }], 1.2, 1.2, 60, false)
  const d = kind === 'kite' ? 13 : 5.2, c = Math.SQRT1_2
  shoot(`${dir}/${kind}${after ? '-after' : ''}.png`, [floor, ...camps.views().flatMap(put)], { ...DAY, eye: [d * c, d * 0.62, d * c], at: kind === 'kite' ? [1.4 * c, 4, -1.4 * c] : [0, 0.65, 0], fov: 46 })
}
