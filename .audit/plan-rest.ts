// The town by its hours, the photograph, the glow, the list: node .audit/see.ts OUT plan-rest.ts 'areas=1&seed=5&days=9&player=sensible&morning=Reyes,Dana,Marsh,Abara&photo=1'
import type { See } from './see.ts'
import { AREAS, TOWN } from '../src/core/data/areas.ts'

const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
export async function plan(h: See): Promise<void> {
  const step = (n: number, s = 0.1): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s } as any)
  const hour = (): Promise<number> => h.js((run) => (run.run().tick % 1080) / 70 + 7) as Promise<number>
  const to = async (tick: number): Promise<void> => { await h.js((run, v: any) => { for (let i = 0; i < 400 && run.run().tick % 1080 < v; i++) { if (run.run().escape) run.answer(); run.skip(3); run.step(0.02) } }, tick as any); await step(3) }
  const look = (x: number, z: number, half: number, area = 'landing'): Promise<void> => h.js((run, v: any) => { run.enter(v.area); run.step(0.1); run.look(v); for (let i = 0; i < 4; i++) run.step(0.2) }, { x, z, half, area } as any)
  const tab = (name: string): Promise<boolean> => h.js((_r, v: any) => { const b = [...document.querySelectorAll<HTMLElement>('.ar button')].find((e) => e.innerText.trim() === v); b?.click(); return b !== undefined }, name as any) as Promise<boolean>
  await step(40, 0.5)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button')) b.click() })
  // D291: the glow round the command center.
  const control = await h.js((run) => run.isle().areas[0].site.buildings.find((b: any) => b.kind === 'control').corner) as number, o = AT.landing!
  await look(o[0] + ((control % 30) + 1) * 24, o[1] + (Math.floor(control / 30) + 1) * 24, 60)
  await h.shot('glow')
  // D298: the same tile at the same height before, in the hand, after, and after the tab again.
  await tab('Animals')
  await step(3)
  const last = (): Promise<unknown> => h.js(() => { const t = [...document.querySelectorAll<HTMLElement>('.ar .tools .tile')], p = document.querySelector<HTMLElement>('.ar .tools')!; return { scroll: Math.round(p.scrollTop), tiles: t.filter((e) => /Tyranno|Veloci/.test(e.innerText)).map((e) => `${e.innerText.slice(0, 8)} ${Math.round(e.getBoundingClientRect().top)}`) } })
  h.log('list', JSON.stringify(await last()))
  await h.page.mouse.move(110, 500)
  await h.page.mouse.wheel(0, 160)
  await h.page.waitForTimeout(150)
  h.log('scrolled', JSON.stringify(await last()))
  await h.js(() => { [...document.querySelectorAll<HTMLElement>('.ar .tools .tile')].find((e) => /Veloci/.test(e.innerText))?.click() })
  await step(4)
  h.log('in the hand', JSON.stringify(await last()))
  await h.page.keyboard.press('Escape'); await step(4)
  h.log('put down', JSON.stringify(await last()))
  await tab('Build'); await step(3); await tab('Animals'); await step(3)
  h.log('another tab and back', JSON.stringify(await last()))
  // D295: the photograph on the hotel, held up, in the hand, and standing.
  await tab('Garden')
  await step(3)
  h.log('photo tile', await h.js(() => { const b = document.querySelector<HTMLElement>('[data-a="photo"]'); b?.click(); return b?.innerText ?? null }))
  await step(3)
  for (const [x, y] of [[620, 420], [700, 520], [560, 560], [760, 450]] as const) { await h.page.mouse.move(x, y); await step(3); const says = await h.says('.ar .tip'); h.log('photo over', x, y, says); if (/Wherever/.test(says)) { await h.click([x, y]); await step(4); break } }
  await h.page.mouse.move(640, 790)
  await step(2)
  await h.shot('photo')
  // D288: the town by day and through its evening.
  await to(560)
  await look(TOWN.x, TOWN.z, 120)
  h.log('town', (await hour()).toFixed(1))
  await h.shot('town-noon')
  for (const [name, tick] of [['first', 885], ['some', 930], ['night', 985]] as const) { await to(tick); await look(TOWN.x - 70, TOWN.z, 150); h.log(name, (await hour()).toFixed(1)); await h.shot(`town-${name}`) }
}
