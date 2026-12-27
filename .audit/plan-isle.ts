// What lies under his hand on the island: node .audit/see.ts OUT plan-isle.ts 'areas=1&seed=5&days=12&player=sensible'
import type { See } from './see.ts'
import { AREAS } from '../src/core/data/areas.ts'

const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
export async function plan(h: See): Promise<void> {
  const step = (n: number, s = 0.1): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s } as any)
  const look = (area: string, x: number, z: number, half: number): Promise<void> => h.js((run, v: any) => { run.enter(v.area); run.step(0.1); run.look(v); for (let i = 0; i < 4; i++) run.step(0.1) }, { area, x: AT[area]![0] + x, z: AT[area]![1] + z, half } as any)
  const press = (sel: string, has = ''): Promise<string | null> => h.js((_r, v: any) => { const b = [...document.querySelectorAll<HTMLElement>(v.sel)].find((e) => e.getClientRects().length > 0 && e.innerText.includes(v.has)); b?.click(); return b?.innerText.replace(/\s+/g, ' ') ?? null }, { sel, has } as any)
  const page = (area: string, x: number, z: number): Promise<{ x: number; y: number }> => h.js((run, v: any) => run.pageOf(v.x, v.z), { x: AT[area]![0] + x, z: AT[area]![1] + z } as any)
  await h.js((run) => { const r = run.run(); r.isle = { ...r.isle, cashM: 900, big: null } })
  const errs = async (at: string): Promise<void> => { const e = await h.js(() => { const w = window as any, out = w.__errs; w.__errs = []; return [...new Set(out)] }) as string[]; for (const x of e.slice(0, 3)) h.log('ERROR', at, x.slice(0, 700)) }
  await step(20, 0.5)
  await errs('start')
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .fb-letter button')) b.click() })
  h.log('areas', await h.js((run) => run.isle().areas.map((a: any) => `${a.id} pens ${a.site.pens.map((p: any) => p.name)} resorts ${a.resorts.length} lines ${a.site.lines?.length ?? 0} coasters ${a.site.coasters?.length ?? 0}`)))

  // A day of his own: the card, its foot, a stop at the animal's own pen, what stands before the way.
  await h.page.keyboard.press('Space')
  h.log('button', await press('[data-do="lastDay"]'))
  await step(12)
  const foot = (): Promise<unknown> => h.js(() => { const f = document.querySelector<HTMLElement>('.own-day .foot'); return f && { top: Math.round(f.getBoundingClientRect().top), says: f.innerText.replace(/\s+/g, ' ') } })
  h.log('foot', JSON.stringify(await foot()))
  h.log('past', await press('.own-day [data-action="points"]', 'Past what'))
  await step(30)
  const who = await h.js((run) => { const n = document.querySelector<HTMLSelectElement>('.own-day select')!.value; const [area, pen] = n.split(':'); const p = run.isle().areas.find((a: any) => a.id === area).site.pens.find((x: any) => x.id === Number(pen)); return { area, name: p.name, corner: p.corner } }) as { area: string; name: string; corner: number }
  const own = await page(who.area, ((who.corner % 30) + 1.5) * 24, (Math.floor(who.corner / 30) + 1.5) * 24)
  h.log('its own pen', JSON.stringify(who), JSON.stringify(own))
  await h.page.mouse.click(own.x, own.y)
  await step(8)
  h.log('stops', await h.says('.own-day .pick'), '| hides', await h.says('.own-day .hides'), '| signs', await h.says('.chip.here'))
  await h.shot('day-past')
  await press('.own-day [data-action="points"]', 'Who goes')
  await step(2)
  for (let i = 0; i < 6; i++) { await press('.own-day .pick [data-action="who"]'); await step(2); h.log('foot', JSON.stringify(await foot())); await errs(`walker ${i}`) }
  await press('.own-day [data-action="go"]')
  await step(6)
  await errs('named')
  await press('[data-do="lastDay"]')
  await step(6)
  h.log('named', JSON.stringify(await foot()))
  await press('.own-day [data-action="off"]')
  await step(8)
  h.log('off once', JSON.stringify(await foot()))
  await h.shot('day-off')
  await press('.own-day [data-action="x"]')
  await step(3)
  await errs('closed')

  // Five fountains for lamps, hours between, and Z.
  await look('landing', 360, 216, 200)
  await press('.ar button', 'Garden')
  await step(3)
  h.log('fountain', await press('.ar .tools .dp-tile', 'Fountain'))
  const pieces = (): Promise<number> => h.js((run) => run.isle().areas[0].site.decor?.length ?? 0)
  h.log('pieces', await pieces())
  let laid = 0
  for (let y = 180; y < 700 && laid < 5; y += 46) for (let x = 330; x < 960 && laid < 5; x += 70) { const was = await pieces(); await h.page.mouse.move(x, y); await step(2); await h.page.mouse.click(x, y); await step(2); if (await pieces() > was) { laid++; await h.js((run) => { run.speed(0); run.skip(40) }); await step(3) } }
  h.log('laid', laid, 'pieces', await pieces(), 'cash', await h.js((run) => run.isle().cashM))
  await h.shot('fountains')
  await h.page.keyboard.press('Escape')
  await step(3)
  for (let i = 0; i < 6; i++) { await h.page.keyboard.press('z'); await step(3); h.log('Z', await pieces(), (await h.js((run) => run.isle().cashM) as number).toFixed(2), await h.says('.dp-no')) }

  // The airline waits for a statue: what the hand says on the landing and elsewhere, over ground that takes it and ground that does not.
  await h.js((run) => { const r = run.run(), p = r.isle.areas[1].site.pens[0], day = r.isle.day + 1; r.isle = { ...r.isle, party: { kind: 'sets', nth: 0, on: day, by: day + 4, paysM: 44, who: [p.who], sets: { piece: 'statue', n: 1, at: 'landing' }, said: 'great:airline', way: 'set', costM: 1.5 } } })
  await step(3)
  h.log('row', await h.says('.ar .wish'))
  await press('.ar button', 'Garden')
  await step(2)
  h.log('statue', await press('.ar .tools .dp-tile', 'Statue') ?? await press('.ar .tools .dp-tile', 'Stone'))
  await step(3)
  const seen = new Set<string>()
  for (let y = 180; y < 720; y += 90) for (let x = 330; x < 1000; x += 110) { await h.page.mouse.move(x, y); await step(2); const t = await h.says('.ar .tip'); if (!seen.has(t)) { seen.add(t); h.log('statue at', x, y, t) } }
  await h.shot('airline')
  h.log('fold', await h.says('.run-fold'))
  const other = await h.js((run) => run.isle().areas[1].id) as string
  await look(other, 360, 216, 200)
  await press('.ar button', 'Garden')
  await step(2)
  await press('.ar .tools .dp-tile', 'Statue') ?? await press('.ar .tools .dp-tile', 'Stone')
  for (const [x, y] of [[520, 420], [640, 520], [760, 380]] as const) { await h.page.mouse.move(x, y); await step(2); h.log('elsewhere', x, y, await h.says('.ar .tip')) }
  await h.page.keyboard.press('Escape'); await step(2)

  // Somebody asks for a day while he has a resort in his hand: a row, and the window's words.
  await h.js((run) => { const r = run.run(), p = r.isle.areas[0].site.pens[0], day = r.isle.day + 1; r.isle = { ...r.isle, party: { kind: 'rail', nth: 0, on: day, by: day + 2, paysM: 20, who: [p.who], costM: 8, fewer: 20 } } })
  await look('landing', 360, 216, 330)
  await step(4)
  h.log('offer', await h.says('.run-offer'))
  await press('.ar button', 'Build')
  await step(2)
  h.log('resort', await press('.ar .tools .tile', 'esort'))
  await step(3)
  h.log('fold', await h.says('.run-fold'), '| offer', await h.says('.run-offer'))
  const said = new Set<string>()
  for (let y = 200; y < 700; y += 40) for (let x = 340; x < 960; x += 50) { await h.page.mouse.move(x, y); await step(1); const t = await h.says('.ar .tip'); if (/square over/.test(t) && !said.has(t)) { said.add(t); if (said.size === 1) await h.shot('window-over'); h.log('over', x, y, t) } }
  await press('.run-fold')
  await step(4)
  h.log('unfolded', await h.says('.run-offer'), '| hand', await h.says('.ar .tip'))
  await h.page.keyboard.press('Escape'); await step(2)
  await errs('before the seat')

  // The front seat is spoken of on a morning after the night, and a press on the sentence goes to the ride.
  await h.js((run) => { const r = run.run(), day = r.isle.day; r.isle = { ...r.isle, party: null, big: { came: day - 4 }, seat: { since: day, on: day }, crew: { ...(r.isle.crew ?? {}), men: [{ name: 'Reyes' }, { name: 'Dana' }] } } })
  h.log('rides', await h.js((run) => run.isle().areas.map((a: any) => `${a.id}: ${(a.site.coasters ?? []).filter((c: any) => c.open !== undefined).length} coasters, ${(a.site.lines ?? []).filter((l: any) => l.open).length} gondolas`)))
  for (let i = 0; i < 12; i++) { await step(5); const t = await h.says('.run-say, .run-line, .run-tell'); if (/front|cabin|gates/.test(t)) { h.log('seat', i, t); await h.shot('seat'); break } }
  h.log('told', JSON.stringify(await h.js((run) => run.isle().seat)))
  h.log('pressed', await h.js(() => { const e = [...document.querySelectorAll<HTMLElement>('div,span,button')].filter((x) => x.getClientRects().length > 0 && /before the gates/.test(x.innerText)).at(-1); e?.click(); return e?.className ?? null }))
  await step(12)
  await h.shot('seat-ride')
}
