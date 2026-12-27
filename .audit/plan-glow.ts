// The band round the dome with the banks drawn (D291), and the colours' row (D289): node .audit/see.ts OUT plan-glow.ts 'areas=1&seed=5&days=9&player=sensible&morning=Reyes,Dana,Marsh,Abara&photo=1'
import type { See } from './see.ts'
import { AREAS } from '../src/core/data/areas.ts'

export async function plan(h: See): Promise<void> {
  const step = (n: number, s = 0.1): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s } as any), o = AREAS.find((a) => a.id === 'landing')!
  await step(40, 0.5)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button')) b.click() })
  const near = (corner: number, half: number): Promise<void> => h.js((run, v: any) => { run.enter('landing'); run.step(0.1); run.look(v); for (let i = 0; i < 4; i++) run.step(0.2) }, { x: o.x + ((corner % 30) + 1) * 24, z: o.z + (Math.floor(corner / 30) + 1) * 24, half } as any)
  await near(await h.js((run) => run.isle().areas[0].site.buildings.find((b: any) => b.kind === 'control').corner) as number, 60)
  for (let i = 0; i < 14; i++) { await h.page.waitForTimeout(500); await step(1, 0.02) }
  await h.shot('glow')
  const pen = await h.js((run) => { const p = run.isle().areas[0].site.pens[0]; return { corner: p.corner, id: p.id, coat: p.coat ?? null } }) as any
  await near(pen.corner, 90)
  await h.click([640, 400])
  await step(4)
  const coat = (): Promise<unknown> => h.js((run, id: any) => run.isle().areas[0].site.pens.find((p: any) => p.id === id).coat ?? 'its own', pen.id)
  h.log('coat', await coat(), 'way back', await h.js(() => document.querySelectorAll('.coat.own').length))
  await h.js(() => { document.querySelector<HTMLElement>('.run-animal .coat[data-coat]:not([disabled])')?.click() }); await step(3)
  h.log('painted', await coat(), 'way back', await h.js(() => document.querySelectorAll('.coat.own').length))
  await h.shot('painted')
  await h.js(() => { document.querySelector<HTMLElement>('.coat.own')?.click() }); await step(3)
  h.log('again', await coat(), 'way back', await h.js(() => document.querySelectorAll('.coat.own').length))
  // D296: Escape on a card that goes along with its animal leaves the map where it is.
  const view = (): Promise<string> => h.js((run) => { const v = run.view(); return `${Math.round(v.x)},${Math.round(v.z)},${Math.round(v.half)}` }) as Promise<string>
  h.log('closer', await h.js(() => { const b = [...document.querySelectorAll<HTMLElement>('.run-animal button')].find((e) => /Closer/.test(e.innerText) || e.dataset.action === 'closer'); b?.click(); return b !== undefined }))
  await step(12, 0.2)
  h.log('view with it', await view())
  await h.page.keyboard.press('Escape'); await step(12, 0.1)
  h.log('after Escape', await view())
}
