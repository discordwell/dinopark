// The four in the morning (R408) on the page: node .audit/see.ts OUT plan-crew.ts 'areas=1&seed=5&days=9&player=sensible&morning=Reyes,Dana,Marsh,Abara'
// The morning is made by the run's own entry, and the page opened on it by the hook that a finished night uses, where there is one; else the crew is put in and the day played.
import type { See } from './see.ts'
import { AREAS } from '../src/core/data/areas.ts'

const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
export async function plan(h: See): Promise<void> {
  await h.js((run) => { for (let i = 0; i < 3; i++) run.step(0.4) })
  h.log('first', await h.says('.ar .say'))
  await h.shot('good-morning')
  const crew = await h.js((run) => {
    const i = run.isle(), post = i.crew.men[0].post, b = i.areas.find((a: any) => a.id === post.area).site.buildings.find((x: any) => x.id === post.building)
    return { men: i.crew.men, kind: b.kind, area: post.area, corner: b.corner, id: b.id, fallen: i.areas.flatMap((a: any) => a.site.fallen.map((f: any) => [a.id, f.name, f.building])), hour: (run.run().tick % 1080) / 70 + 7 }
  }) as any
  h.log('post', JSON.stringify(crew))
  const near = async (corner: number, half: number, area = 'landing'): Promise<void> => { const o = AT[area]!; await h.js((run, v: any) => { run.enter(v.area); run.step(0.1); run.look(v); for (let i = 0; i < 6; i++) { if (run.run().escape) run.answer(); run.step(0.3) } }, { x: o[0] + ((corner % 30) + 1) * 24, z: o[1] + (Math.floor(corner / 30) + 1) * 24, half, area } as any) }
  await near(crew.corner, 75, crew.area)
  // Each point of the page near the door is tried till somebody speaks.
  let said = ''
  for (let y = 300; y < 640 && !said; y += 22) for (let x = 420; x < 900 && !said; x += 22) { await h.page.mouse.move(x, y); await h.js((run) => run.step(0.05)); const t = await h.says('.run-said'); if (/^(Reyes|Dana|Marsh|Abara):/.test(t)) said = `${x},${y} ${t}` }
  h.log('pointed at', said || 'nobody')
  await h.shot('at-work')
  await h.js((run, id: any) => run.inspect?.({ kind: 'building', id }), crew.id)
  await h.js(() => {})
  await h.page.mouse.move(640, 60)
  await h.click([640, 400])
  h.log('card', await h.says('.ar .card'))
  await h.shot('card')
  // On to the afternoon, at the wreath by the command center.
  await h.js((run) => { for (let i = 0; i < 80 && ((run.run().tick % 1080) / 70 + 7 < 13.7 || (run.run().tick % 1080) / 70 + 7 > 14.5); i++) { if (run.run().escape) run.answer(); run.skip(9); run.step(0.02) } })
  const control = await h.js((run) => run.isle().areas[0].site.buildings.find((b: any) => b.kind === 'control').corner) as number
  await near(control, 75)
  h.log('hour', await h.js((run) => (run.run().tick % 1080) / 70 + 7))
  await h.shot('wreath')
}
