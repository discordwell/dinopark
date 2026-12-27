// The stops of a day of his own, and the front seat told of on a morning: node .audit/see.ts OUT plan-seat.ts 'areas=1&seed=5&days=8&player=sensible&morning=Reyes,Dana'
import type { See } from './see.ts'
import { tryAct } from '../src/core/areas/acts.ts'
import { lent } from '../src/core/areas/site.ts'
import { areaOf, type Isle } from '../src/core/areas/state.ts'
import { AREAS } from '../src/core/data/areas.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { createRng } from '../src/core/rng.ts'
import { goodCoaster } from '../src/core/running/coasterBuilders.ts'
import { goodLine } from '../src/core/running/lineBuilders.ts'

const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
export async function plan(h: See): Promise<void> {
  const step = (n: number, s = 0.1): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s } as any)
  const press = (sel: string, has = ''): Promise<string | null> => h.js((_r, v: any) => { const b = [...document.querySelectorAll<HTMLElement>(v.sel)].find((e) => e.getClientRects().length > 0 && e.innerText.includes(v.has)); b?.click(); return b?.innerText.replace(/\s+/g, ' ') ?? null }, { sel, has } as any)
  await step(10, 0.5)
  let isle = await h.js((run) => run.isle()) as Isle
  for (const lays of [(p: FbPark) => goodCoaster(p, createRng(5), 90), (p: FbPark) => goodLine(p, createRng(5), 60)]) {
    const id = isle.areas[0]!.id, a = lays(lent(areaOf(isle, id)!, isle.day)), t = a && tryAct({ ...isle, cashM: 900 }, { do: 'site', area: id, action: a })
    if (t && t.ok) isle = t.isle
  }
  await h.js((run, isle) => { const r = run.run(); r.isle = { ...(isle as any), cashM: 900 } }, isle as any)
  h.log('rides', isle.areas[0]!.site.coasters?.length ?? 0, isle.areas[0]!.site.lines?.length ?? 0, 'came', JSON.stringify(isle.big), 'men', JSON.stringify(isle.crew?.men.map((m) => m.name)))

  // What the morning says, day by day, until the ride is spoken of.
  const heard = new Set<string>()
  let told = false
  for (let day = 0; day < 6 && !told; day++) {
    for (let i = 0; i < 26 && !told; i++) {
      await step(6, 0.5)
      const lines = await h.js(() => [...document.querySelectorAll<HTMLElement>('.overlay *')].filter((e) => e.children.length === 0 && e.getClientRects().length > 0 && /[.?!]$/.test(e.innerText.trim()) && e.innerText.length > 24).map((e) => e.innerText.trim())) as string[]
      for (const l of lines) if (!heard.has(l)) { heard.add(l); if (/gates|front|morning/i.test(l)) h.log('day', day, 'step', i, l) }
      told = lines.some((l) => /before the gates/.test(l))
      await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .fb-letter button')) if (b.getClientRects().length) b.click() })
    }
    if (!told) { h.log('after day', day, JSON.stringify(await h.js((run) => [run.isle().day, run.isle().seat, run.isle().big]))); await h.js((run) => { const left = 1080 - (run.run().tick % 1080); run.skip(left) }) }
  }
  h.log('told', told, JSON.stringify(await h.js((run) => run.isle().seat)))
  if (told) {
    await h.shot('seat')
    h.log('pressed', await h.js(() => { const e = [...document.querySelectorAll<HTMLElement>('.overlay *')].filter((x) => x.getClientRects().length > 0 && /before the gates/.test(x.innerText)).at(-1); e?.click(); return e?.className ?? null }))
    await step(20)
    h.log('card', await h.says('.run-ride'))
    await h.shot('seat-ride')
    await h.page.keyboard.press('Escape'); await step(3)
  }

  // A day of his own: a stop at a pen that is in sight, what it says of it, and what stands before the way.
  h.log('button', await press('[data-do="lastDay"]'))
  await step(12)
  for (let i = 0; i < 3; i++) { await press('.own-day .pick [data-action="who"]'); await step(2) }
  h.log('past', await press('.own-day [data-action="points"]', 'Past what'))
  await step(30)
  for (const area of ['landing']) {
    const pens = await h.js((run, area) => run.isle().areas.find((a: any) => a.id === area).site.pens.map((p: any) => ({ name: p.name, corner: p.corner })), area as any) as { name: string; corner: number }[]
    h.log('where', await press('.own-day button', 'The landing'))
    await step(20)
    let n = 0
    for (const p of pens) {
      const at = await h.js((run, v: any) => run.pageOf(v.x, v.z), { x: AT[area]![0] + ((p.corner % 30) + 1.5) * 24, z: AT[area]![1] + (Math.floor(p.corner / 30) + 1.5) * 24 } as any) as { x: number; y: number } | null
      if (!at || at.x < 380 || at.x > 1050 || at.y < 170 || at.y > 740 || n >= 3) continue
      await h.page.mouse.move(at.x, at.y); await step(2); await h.page.mouse.click(at.x, at.y); await step(4); n++
      h.log('pen', p.name, Math.round(at.x), Math.round(at.y), '| stops', await h.says('.own-day .pick'), '| hides', await h.says('.own-day .hides'), '| signs', await h.says('.chip.here'))
    }
  }
  h.log('the card', await h.says('.own-day'))
  await h.shot('day-stops')
}
