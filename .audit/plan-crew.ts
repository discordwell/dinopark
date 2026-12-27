// The four in the morning (R408) on the page: node .audit/see.ts OUT plan-crew.ts 'areas=1&seed=5&days=9&player=sensible&morning=Reyes,Dana,Marsh,Abara'
import type { See } from './see.ts'
import { AREAS, TOWN } from '../src/core/data/areas.ts'

const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
export async function plan(h: See): Promise<void> {
  const steps = (n: number, s: number): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s })
  const cards = (): Promise<number> => h.js(() => [...document.querySelectorAll<HTMLElement>('.run-card')].filter((e) => e.getClientRects().length > 0).length)
  await steps(4, 0.5)
  h.log('first', await h.says('.ar .say'), '| cards up', await cards())
  await steps(34, 0.5)
  h.log('then', await h.says('.ar .say'), '| cards up', await cards())
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button')) b.click() })
  const near = async (corner: number, half: number, area = 'landing'): Promise<void> => { const o = AT[area]!; await h.js((run, v: any) => { run.enter(v.area); run.step(0.1); run.look(v); for (let i = 0; i < 4; i++) run.step(0.3) }, { x: o[0] + ((corner % 30) + 1) * 24, z: o[1] + (Math.floor(corner / 30) + 1) * 24, half, area } as any) }
  // The first pen's card: its animal was out.
  const pen = await h.js((run) => { const p = run.isle().areas[0].site.pens[0]; return { corner: p.corner, name: p.name, thatNight: p.thatNight } }) as any
  await near(pen.corner, 110)
  await h.page.mouse.move(640, 400)
  await h.click([640, 400])
  await steps(3, 0.3)
  h.log('pen', JSON.stringify(pen), await h.says('.run-animal, .run-pen, .run-panel'))
  await h.shot('its-card')
  await h.page.keyboard.press('Escape')
  // On to the afternoon, at the wreath by the command center: one of them comes on foot, or stands there.
  await h.js((run) => { for (let i = 0; i < 90 && ((run.run().tick % 1080) / 70 + 7 < 13.7 || (run.run().tick % 1080) / 70 + 7 > 14.5); i++) { if (run.run().escape) run.answer(); run.skip(9); run.step(0.02) } })
  const control = await h.js((run) => run.isle().areas[0].site.buildings.find((b: any) => b.kind === 'control').corner) as number
  await near(control, 75)
  for (let k = 0; k < 5; k++) { h.log('crew', JSON.stringify(await h.js((run) => run.crew())), 'hour', await h.js((run) => (run.run().tick % 1080) / 70 + 7)); await steps(8, 0.5) }
  let said = ''
  for (let y = 380; y < 620 && !said; y += 24) for (let x = 440; x < 860 && !said; x += 24) { await h.page.mouse.move(x, y); await h.js((run) => run.step(0.02)); const t = await h.says('.run-said'); if (/^(Reyes|Dana|Marsh|Abara):/.test(t)) said = `${x},${y} ${t}` }
  h.log('hour', await h.js((run) => (run.run().tick % 1080) / 70 + 7), 'at the wreath', said || 'nobody')
  await h.shot('wreath')
  await h.js((run, v: any) => { run.look(v); for (let i = 0; i < 4; i++) run.step(0.3) }, { x: TOWN.x - 165, z: TOWN.z, half: 70 })
  await h.shot('gate-by-day')
}
