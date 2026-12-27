// What lies under his hand in the zoo: node .audit/see.ts OUT plan-zoo.ts 'played=careful&days=7&seed=3&cash=200'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const press = (sel: string, has = ''): Promise<string | null> => h.js((_r, v: any) => { const b = [...document.querySelectorAll<HTMLElement>(v.sel)].find((e) => e.getClientRects().length > 0 && e.innerText.includes(v.has)); b?.click(); return b?.innerText.replace(/\s+/g, ' ') ?? null }, { sel, has } as any)
  await h.step(6)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .fb-letter button')) b.click() })
  // The key that stops the clock, as a person does: speed(-1) is no speed, and poses people with NaN.
  await h.page.keyboard.press('Space')
  await h.step(2)
  // The sign of the land for sale.
  const cell = async (c: number): Promise<{ x: number; y: number } | null> => h.js((run, c) => run.screenAt(c), c) as Promise<{ x: number; y: number } | null>
  h.log('pieces', await h.js((run) => run.run().park.decor?.length ?? 0), 'bought', await h.js((run) => run.run().park.bought))
  // A raptor held where nobody feeds it.
  h.log('raptor', await press('.fb-pal button', 'Velociraptor'))
  await h.step(1)
  const said = new Set<string>()
  const over = async (what: string, x: number, y: number): Promise<void> => {
    await h.page.mouse.move(x, y); await h.step(0.72)
    const t = await h.says('.run-hand'), k = t.replace(/[\d.]+/g, '#')
    if (!said.has(k)) { said.add(k); h.log(what, Math.round(x), Math.round(y), t); if (/yard/.test(t)) await h.shot(`yard-${said.size}`) }
  }
  for (const corner of [39, 10, 75, 105, 135, 165]) { const at = await cell(corner + 31); if (at && at.x > 240 && at.x < 1040 && at.y > 100 && at.y < 740) await over(`corner ${corner}`, at.x, at.y); else h.log('off the page', corner, JSON.stringify(at)) }
  const sale = await h.js(() => { const b = document.querySelector('.fb-sale')?.getBoundingClientRect(); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null }) as { x: number; y: number } | null
  if (sale) for (const [dx, dy] of [[0, 60], [-60, 60], [-40, -90], [-120, -120], [-60, 100]] as const) await over('for sale', sale.x + dx, sale.y + dy)
  await h.page.keyboard.press('Escape'); await h.step(0.5)
  // Lamps by the walk, and Z.
  h.log('garden', await press('.fb-pal button', 'Garden'))
  await h.step(1)
  h.log('lamp', await press('.fb-pal button', 'Lamp'))
  await h.step(1)
  const pieces = (): Promise<number> => h.js((run) => run.run().park.decor?.length ?? 0)
  const had = await pieces()
  let laid = 0
  for (let y = 200; y < 700 && laid < 4; y += 44) for (let x = 300; x < 1000 && laid < 4; x += 64) { const was = await pieces(); await h.page.mouse.move(x, y); await h.step(0.3); await h.page.mouse.click(x, y); await h.step(0.3); if (await pieces() > was) { laid++; await h.js((run) => { run.speed(0) }); await h.step(1); await h.page.keyboard.press('Space') } }
  h.log('laid', laid, had, await pieces())
  await h.shot('garden')
  await h.page.keyboard.press('Escape'); await h.step(0.5)
  for (let i = 0; i < 6; i++) { await h.page.keyboard.press('z'); await h.step(0.6); h.log('Z', await pieces(), await h.says('.dp-no')) }
  // The strip next door.
  const sign = await h.js(() => { const e = [...document.querySelectorAll<HTMLElement>('.dp-label, .fb-sign, button')].find((x) => /^\$\d/.test(x.innerText.trim()) && x.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, cls: e.className } }) as { x: number; y: number; cls: string } | null
  h.log('sign', JSON.stringify(sign), JSON.stringify(await cell(100)))
}
