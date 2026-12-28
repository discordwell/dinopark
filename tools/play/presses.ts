/**
 * What the page itself says at every button that can do nothing (refused.ts asks the rules; this opens the cards and presses): with the purse empty and
 * the clock stopped it opens each animal's card, each ride's with each of its towers or pieces, every tab, and what the closing year has, or on the
 * island each area's tabs, animals and its own cards. Every grey button is written down with its reason, and pressed once.
 *
 *   node tools/play/presses.ts OUT 'QUERY' ['QUERY' ...]      on a machine with a build (it makes one unless DRIVE_NO_BUILD=1)
 *
 * Zoo: 'day=run&played=optimiser&days=6&lines=good&coasters=good&cash=1'; island: 'areas=1&days=9&cash=1'.
 * It runs on a build from before R380 too: there a grey button is `disabled`, and says NOTHING.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { letters, openList, type List } from '../onBar.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import type { FbLine } from '../../src/core/frontback/park.ts'
import { driveBuild } from '../drive.ts'
declare global { interface Window { __run?: RunHooks; __areas?: AreasHooks } }

interface Grey { readonly i: number; readonly x: number; readonly y: number; readonly says: string; readonly why: string | null }
interface Row { n: number; pressed: number; readonly why: Set<string>; readonly said: Set<string> }

const [, , out = 'shots', ...queries] = process.argv
mkdirSync(out, { recursive: true })
await driveBuild(3000, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const [q, query] of queries.entries()) await one(page, url(`index.html?${query}&headless=1`), query, q)
})

async function one(page: Page, address: string, query: string, q: number): Promise<void> {
  const rows = new Map<string, Row>()
  let shots = 0, cards = 0
  await page.goto(address)
  await page.waitForFunction(() => window.__run !== undefined || window.__areas !== undefined, undefined, { timeout: 180_000 })
  const isle = await page.evaluate(() => window.__areas !== undefined)
  const step = (s: number): Promise<void> => page.evaluate((n) => { const g = window.__run ?? window.__areas!; for (let t = 0; t < n; t += 0.1) g.step(0.1) }, s)
  const click = async (x: number, y: number): Promise<void> => { await page.mouse.move(x - 9, y); await page.mouse.move(x, y); await step(0.1); await page.mouse.click(x, y); await step(0.2) }
  const at = (selector: string, i = 0): Promise<{ x: number; y: number } | null> => page.evaluate(([s, k]) => {
    const e = [...document.querySelectorAll<HTMLElement>(s as string)].filter((b) => b.getBoundingClientRect().width > 4)[k as number]
    if (!e) return null
    e.scrollIntoView({ block: 'nearest' })
    const b = e.getBoundingClientRect()
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  }, [selector, i])
  const open = async (selector: string, i = 0): Promise<boolean> => { const p = await at(selector, i); if (p) await click(p.x, p.y); return p !== null }
  const many = (selector: string): Promise<number> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((b) => b.getBoundingClientRect().width > 4).length, selector)

  /** Every grey button there is now, written down, and each kind pressed once. */
  const look = async (where: string): Promise<void> => {
    cards++
    const greys = await page.evaluate((on) => [...document.querySelectorAll<HTMLElement>('.overlay button, .overlay option')].flatMap((el, i): Grey[] => {
      const off = (el instanceof HTMLButtonElement || el instanceof HTMLOptionElement) && el.disabled, own = el.dataset.no ?? (el.dataset.needs === undefined ? null : `short of $${el.dataset.needs}M`)
      if (!off && own === null) return []
      // What is worn, chosen or bought already is no refusal, nor is a figure in a button's clothes.
      if (off && (/✓/.test(el.innerText) || /high$/.test(el.innerText.trim()) || el.matches('.on, .kin, .look, .ink'))) return []
      el.dataset.grey = String(i)
      el.scrollIntoView({ block: 'nearest', inline: 'center' })
      const b = el.getBoundingClientRect(), text = (el.textContent || el.getAttribute('aria-label') || el.className).trim().replace(/\s+/g, ' ')
      if (el instanceof HTMLOptionElement) return el.closest('select')?.getBoundingClientRect().width ? [{ i, x: -1, y: -1, says: `${on}: in the list, a kind of cabin`, why: /short/.test(text) ? text : null }] : []
      return b.width > 4 ? [{ i, x: b.x + b.width / 2, y: b.y + b.height / 2, says: `${on}: ${text.replace(/[+−-]?\$?\d[\d.,]*[MK]?/g, '#').slice(0, 44)}`, why: own }] : []
    }), where)
    for (const g of greys) {
      const row = rows.get(g.says) ?? { n: 0, pressed: 0, why: new Set<string>(), said: new Set<string>() }
      rows.set(g.says, row)
      row.n++
      row.why.add(g.why ?? 'NOTHING')
      if (row.pressed || g.x < 0) continue
      // Where it is now: a tray went along as the others were looked at.
      const now = await page.evaluate((i) => { const e = document.querySelector<HTMLElement>(`[data-grey="${i}"]`); e?.scrollIntoView({ block: 'nearest', inline: 'center' }); const b = e?.getBoundingClientRect(); return b && b.width > 4 ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null }, g.i)
      if (!now || now.x < 0 || now.x > 1280 || now.y < 0 || now.y > 800) continue
      row.pressed++
      await page.mouse.move(now.x, now.y)
      await step(0.1)
      await page.mouse.click(now.x, now.y)
      await step(0.1)
      row.said.add(await page.evaluate(() => { const e = document.querySelector<HTMLElement>('.dp-no'); return e && !e.hidden ? e.innerText : 'NOTHING' }))
      if (shots < 9) await page.screenshot({ path: join(out, `${q}-${String(++shots).padStart(2, '0')}-${g.says.replace(/[^A-Za-z]+/g, '_').slice(0, 30)}.jpg`), type: 'jpeg', quality: 80 })
    }
  }

  await step(0.6)
  await page.keyboard.press('Space')
  await step(0.3)
  if (isle) {
    const areas = await page.evaluate(() => window.__areas!.isle().areas.map((a) => a.id))
    await look('the clock')
    for (const id of areas) {
      await page.evaluate((a) => window.__areas!.enter(a), id)
      await step(1.2)
      for (const list of await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools [data-a="tab"]')].map((b) => b.dataset.v!)) as List[]) {
        await openList(page, list, () => step(0.4))
        await look(`${id}, a list`)
      }
      // Every animal of ours here, by its board.
      for (const pen of await page.evaluate((a) => window.__areas!.isle().areas.find((x) => x.id === a)!.site.pens.slice(0, 6).map((p) => ({ corner: p.corner, id: p.id })), id)) {
        await page.evaluate(([a, c]) => { const s = document.createElement('i'); s.dataset.a = 'find'; s.dataset.area = String(a); s.dataset.id = String(c); document.querySelector('.ar')!.append(s); s.click(); s.remove() }, [id, pen.id] as const)
        await step(1.3)
        await look('an animal')
        await page.keyboard.press('Escape')
        await step(0.2)
      }
      await openList(page, 'build', () => step(0.4))
      for (let i = 0, n = await many('.ar .tools [data-a="inspect"]'); i < Math.min(n, 5); i++) { await open('.ar .tools [data-a="inspect"]', i); await look(`${id}, a card`); await page.keyboard.press('Escape'); await step(0.2) }
    }
    await page.keyboard.press('Home')
    await step(1.2)
    await look('the island')
  } else {
    // By their ground: from far few of them wear a board.
    for (const c of await page.evaluate(() => window.__run!.run().park.pens.map((p) => p.corner + 1))) {
      const p = await page.evaluate((x) => window.__run!.screenAt(x), c)
      if (!p) continue
      await click(p.x, p.y)
      await page.keyboard.press('Tab')
      await look('an animal')
      if (await open('.run-animal [data-action="leaf"][data-of="pen"]')) await look('its pen')
      await page.keyboard.press('Escape')
      await step(0.2)
    }
    if (await open('.b-shield')) { await look('THREAT'); await page.keyboard.press('Escape'); await step(0.2) }
    await openList(page, 'rides', () => step(0.4))
    if (await many('.fb-pal [data-action="shelf"]')) {
      await look('the rides')
      for (let i = 0, n = await many('.fb-pal [data-id^="line:"], .fb-pal [data-id^="coaster:"]'); i < n; i++) {
        await openList(page, 'rides', () => step(0.4))
        await open('.fb-pal [data-id^="line:"], .fb-pal [data-id^="coaster:"]', i)
        await look('a ride')
        // Each tower of a gondola, by a click on its foot.
        const cells = (await page.evaluate(() => { const name = document.querySelector<HTMLInputElement>('.run-ride input')?.value; return window.__run!.run().park.lines?.find((l) => l.name.toUpperCase() === name?.toUpperCase()) ?? null }) as FbLine | null)?.posts.flatMap((p) => { if (p.what === 'station') return []; const m = postAt(p); return [Math.floor(m.y) * 30 + Math.floor(m.x)] }) ?? []
        for (const c of cells) { const p = await page.evaluate((x) => window.__run!.screenAt(x), c); if (p) { await click(p.x, p.y); await look('a tower') } }
        // Pieces of a track, where the pointer finds one.
        if (!cells.length) for (const c of await page.evaluate(() => window.__run!.run().park.coasters?.[0]?.track.slice(0, 12).map((t) => t.cell) ?? [])) { const p = await page.evaluate((x) => window.__run!.screenAt(x), c); if (p) { await click(p.x, p.y - 14); await look('a piece of track') } }
        await page.keyboard.press('Escape')
        await step(0.2)
      }
    }
    await openList(page, 'garden', () => step(0.4))
    if (await many('.fb-pal [data-action="shelf"]')) await look('the garden')
    await page.keyboard.press('Escape')
    await step(0.2)
    if ((await letters(page, () => step(0.4))).length) { for (let i = 0, n = await many('.b-letter>.b-key'); i < n; i++) { await open('.b-letter>.b-key', i); await look('a letter') } await page.keyboard.press('Escape'); await step(0.2) }
    for (const b of ['.b-tray [data-b="tile:evening"]', '.b-tray [data-b="tile:lastDay"]']) if (await open('.b-sign[data-sign="evenings"]') && (await open(b))) { await look('the last year'); await page.keyboard.press('Escape'); await step(0.2) }
  }
  const all = [...rows].sort(([a], [b]) => a.localeCompare(b)), silent = all.filter(([, r]) => r.why.has('NOTHING'))
  console.log(`\n== ${query}: ${cards} cards and lists looked at, ${all.length} grey buttons, ${silent.length} without a word`)
  for (const [says, r] of all) console.log(`${says.padEnd(66)} ${String(r.n).padStart(4)}   ${[...r.why].slice(0, 2).join(' / ')}${r.pressed ? `   PRESSED: ${[...r.said].join(' / ')}` : ''}`)
}
