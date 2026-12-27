// What lies under his hand in the zoo: node .audit/see.ts OUT plan-zoo.ts 'played=careful&days=7&seed=3&cash=200'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const press = (sel: string, has = ''): Promise<string | null> => h.js((_r, v: any) => { const b = [...document.querySelectorAll<HTMLElement>(v.sel)].find((e) => e.getClientRects().length > 0 && e.innerText.includes(v.has)); b?.click(); return b?.innerText.replace(/\s+/g, ' ') ?? null }, { sel, has } as any)
  await h.step(6)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .fb-letter button')) b.click() })
  await h.js((run) => run.speed(-1))
  await h.step(2)
  // The sign of the land for sale.
  const cell = async (c: number): Promise<{ x: number; y: number } | null> => h.js((run, c) => run.screenAt(c), c) as Promise<{ x: number; y: number } | null>
  h.log('pieces', await h.js((run) => run.run().park.decor?.length ?? 0), 'bought', await h.js((run) => run.run().park.bought))
  // A raptor held where nobody feeds it.
  h.log('raptor', await press('.fb-pal button', 'Velociraptor'))
  await h.step(1)
  const said = new Set<string>()
  for (let y = 170; y < 700; y += 88) for (let x = 250; x < 1040; x += 96) {
    await h.page.mouse.move(x, y); await h.step(0.24)
    const t = await h.says('.run-hand')
    const k = t.replace(/[\d.]+/g, '#')
    if (/yard/.test(t) && !said.has(k)) { said.add(k); h.log('at', x, y, t); if (said.size <= 2) await h.shot(`yard-${said.size}`) }
  }
  await h.page.keyboard.press('Escape'); await h.step(0.5)
  // Lamps by the walk, and Z.
  h.log('garden', await press('.fb-pal button', 'Garden'))
  await h.step(1)
  h.log('lamp', await press('.fb-pal button', 'Lamp'))
  await h.step(1)
  const pieces = (): Promise<number> => h.js((run) => run.run().park.decor?.length ?? 0)
  const had = await pieces()
  let laid = 0
  for (let y = 200; y < 700 && laid < 4; y += 44) for (let x = 300; x < 1000 && laid < 4; x += 64) { const was = await pieces(); await h.page.mouse.move(x, y); await h.step(0.3); await h.page.mouse.click(x, y); await h.step(0.3); if (await pieces() > was) { laid++; await h.js((run) => { run.speed(0) }); await h.step(1); await h.js((run) => run.speed(-1)) } }
  h.log('laid', laid, had, await pieces())
  await h.shot('garden')
  await h.page.keyboard.press('Escape'); await h.step(0.5)
  for (let i = 0; i < 6; i++) { await h.page.keyboard.press('z'); await h.step(0.6); h.log('Z', await pieces(), await h.says('.dp-no')) }
  // The strip next door.
  const sign = await h.js(() => { const e = [...document.querySelectorAll<HTMLElement>('.dp-label, .fb-sign, button')].find((x) => /^\$\d/.test(x.innerText.trim()) && x.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, cls: e.className } }) as { x: number; y: number; cls: string } | null
  h.log('sign', JSON.stringify(sign), JSON.stringify(await cell(100)))
}
