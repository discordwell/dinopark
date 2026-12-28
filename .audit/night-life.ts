// What burns and stirs on a calm night, and what it costs: SAVE=... AREA=landing node .audit/run.mjs .audit/night-life.ts
import { advanceGame } from '../src/core/game.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { layVisit, visitFrom } from '../src/core/visit/lay.ts'
import { headUp } from '../src/core/visit/calm.ts'
import { viewOf, IDLE_UI } from '../src/core/view/screen.ts'
import { isleOf } from './isles.ts'

const { isle } = isleOf('d7').run
for (const area of (process.env.AREAS ?? isle.areas.map((a: any) => a.id).join('|')).split('|')) {
  let night: any
  try { night = layVisit(isle as never, area as never, 'calm') } catch (e) { console.log(area, 'NOT LAID:', (e as Error).message); continue }
  let g: any = visitFrom(night, { x: night.breach.player.at.x, z: night.breach.player.at.z, yaw: 0 })
  const owls: number[] = [], lifted = new Set<number>()
  let spent = 0, n = 0, greeted = 0, burn = 0, far = 0, windows = 0
  for (let i = 0; i < 90 * 30; i++) {
    const o = advanceGame(g, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1, yawDelta: i % 70 === 0 ? 0.6 : 0 } } as never) as any
    if (!o.ok) throw new Error('refused')
    g = o.state
    for (const a of g.breach.actors) if (headUp(a, g.breach.tick) > 0.9) lifted.add(a.id)
    if (g.keeper?.greets === g.breach.tick) greeted++
    if (i % 5) continue
    const t = performance.now(), v = (viewOf(g, IDLE_UI, []) as any).view
    spent += performance.now() - t; n++
    burn = v.lamps.filter((l: any) => l.on).length; far = v.lamps.filter((l: any) => l.far).length; windows = v.lamps.filter((l: any) => l.key.startsWith('lamp:visit:window:')).length
    for (const m of v.moments) if (m.key.startsWith('visit:owl') && !owls.includes(Number(m.key.slice(10)))) owls.push(Number(m.key.slice(10)))
  }
  console.log(`${area}: a picture's view ${(spent / n).toFixed(1)} ms; lamps burning ${burn}, seen as points ${far}, windows lit ${windows}; owls in 90 s ${owls.length}; heads lifted ${lifted.size}; nods ${greeted}`)
}
