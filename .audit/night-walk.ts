// He walks in a visit by night by the rules alone: SAVE=d7 AREA=landing KIND=calm FROM=x,z,yaw SECS=10 node .audit/run.mjs .audit/night-walk.ts
import { advanceGame } from '../src/core/game.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { layVisit, visitFrom } from '../src/core/visit/lay.ts'
import { groundAt } from '../src/core/ground/world.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { isleOf } from './isles.ts'

const { isle } = isleOf((process.env.SAVE ?? 'd7') as never).run, area = (process.env.AREA ?? 'landing') as 'landing', kind = (process.env.KIND ?? 'calm') as 'calm'
const [x, z, yaw] = (process.env.FROM ?? '336.5,360.5,0.785').split(',').map(Number) as [number, number, number]
const night = layVisit(isle as never, area, kind), site = isle.areas.find((a: any) => a.id === area)!.site
const cell = (p: { x: number; z: number }): string => { const c = Math.floor(p.z / 24) * site.width + Math.floor(p.x / 24); return `cell ${Math.floor(p.x / 24)},${Math.floor(p.z / 24)} kind ${site.kind[c]} owner ${site.owner[c]}` }
let g: any = visitFrom(night, { x, z, yaw })
console.log('width', site.width, 'stands', JSON.stringify(g.breach.player.at), g.breach.player.feet?.toFixed(2))
for (let i = 0; i < Number(process.env.SECS ?? 10) * 30; i++) {
  const o = advanceGame(g, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1 } } as never)
  if (!o.ok) { console.log('refused', JSON.stringify((o as any).refusal)); break }
  g = o.state
  if (i % 30 === 29) { const p = g.breach.player; console.log(((i + 1) / 30).toFixed(0), p.at.x.toFixed(2), p.at.z.toFixed(2), 'feet', p.feet?.toFixed(2), 'ground', groundAt(night.level, p.at).toFixed(2), cell(p.at)) }
}
const p = g.breach.player.at
for (const c of night.level.geometry.colliders) { const d = signedDistance(c.shape, p).distance; if (d < 1.2) console.log('near', c.id, d.toFixed(2), JSON.stringify(c.band ?? null)) }
