/**
 * What the page itself says to every press (refused.ts asks the rules; this presses the buttons): a hand that knows nothing presses what can be
 * pressed on every card, list and letter by day, and each button that is grey or that was refused is written down with what stood beside it.
 *
 *   node tools/play/presses.ts OUT [presses=400] 'QUERY' ['QUERY' ...]      on a machine with a build
 *
 * Zoo: 'day=run&played=optimiser&days=6&lines=good&coasters=good&cash=2'; island: 'areas=1&days=9&cash=5'. A line a button: how often it was met,
 * how often it was grey, and the words; "NOTHING" where a grey button has none. The last table is what was said after a press that no grey had told.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { createRng } from '../../src/core/rng.ts'
import { driveBuild } from '../drive.ts'
declare global { interface Window { __run?: RunHooks; __areas?: AreasHooks } }

interface Met { n: number; grey: number; readonly why: Set<string> }
interface Seen { readonly x: number; readonly y: number; readonly says: string; readonly grey: boolean; readonly why: string | null; readonly done: boolean }

const [, , out = 'shots', presses = '400', ...queries] = process.argv
mkdirSync(out, { recursive: true })
await driveBuild(3000, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const [q, query] of queries.entries()) {
    const met = new Map<string, Met>(), said = new Map<string, Set<string>>(), rng = createRng(q * 31 + 7)
    await page.goto(url(`index.html?${query}&headless=1`))
    await page.waitForFunction(() => window.__run !== undefined || window.__areas !== undefined, undefined, { timeout: 180_000 })
    const step = (s: number): Promise<void> => page.evaluate((n) => { const g = window.__run ?? window.__areas!; for (let t = 0; t < n; t += 0.1) g.step(0.1) }, s)
    await step(0.5)
    let shots = 0
    for (let k = 0; k < Number(presses); k++) {
      const all = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.overlay button, .overlay [data-a], .overlay [data-tool]')].flatMap((el): Seen[] => {
        const b = el.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, top = b.width > 4 && x > 0 && y > 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y) : null
        if (!top || !(el === top || el.contains(top) || top.contains(el))) return []
        const off = el instanceof HTMLButtonElement && el.disabled, no = el.dataset.no ?? (el.dataset.needs === undefined ? null : `(short of $${el.dataset.needs}M)`)
        const says = `${el.closest('.dp-panel,.p,.breed,.chip,.area')?.className.split(' ').slice(0, 2).join('.') ?? ''} | ${(el.innerText || el.getAttribute('aria-label') || el.title || el.className).trim().replace(/\s+/g, ' ').replace(/[$+−-]?\$?\d[\d.,]*[MK]?/g, '#').slice(0, 46)}`
        // One already chosen or bought is no refusal.
        return [{ x, y, says, grey: off || no !== null, why: no, done: off && (/✓|high$/.test(el.innerText) || el.classList.contains('on') || el.classList.contains('kin') || el.classList.contains('look')) }]
      }))
      for (const s of all) { const m = met.get(s.says) ?? { n: 0, grey: 0, why: new Set<string>() }; m.n++; if (s.grey && !s.done) { m.grey++; m.why.add(s.why ?? 'NOTHING') } met.set(s.says, m) }
      const names = [...new Set(all.map((a) => a.says))], roll = rng.next()
      if (roll < 0.8 && names.length) {
        const name = names[rng.int(names.length)]!, those = all.filter((a) => a.says === name), at = those[rng.int(those.length)]!
        await page.mouse.move(at.x, at.y)
        await step(0.1)
        await page.mouse.click(at.x, at.y)
        await step(0.2)
        const words = await page.evaluate(() => { const e = document.querySelector<HTMLElement>('.dp-no'); return e && !e.hidden ? e.innerText : null })
        if (words !== null) {
          const key = `${name}${at.grey ? '  (grey)' : ''}`
          if (!said.has(key) && shots < 12) { shots++; await page.screenshot({ path: join(out, `${q}-${String(k).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 80 }) }
          said.set(key, (said.get(key) ?? new Set()).add(words))
        } else if (at.grey && !at.done) said.set(`${name}  (grey)`, (said.get(`${name}  (grey)`) ?? new Set()).add('NOTHING'))
      } else if (roll < 0.95) { await page.mouse.click(280 + rng.int(760), 170 + rng.int(500)); await step(0.3) } else { await page.keyboard.press(['Escape', 'KeyZ', 'KeyR'][rng.int(3)]!); await step(0.2) }
    }
    console.log(`\n== ${query}: ${met.size} buttons met, ${[...met.values()].filter((m) => m.grey).length} grey at some time, ${[...met.values()].filter((m) => m.why.has('NOTHING')).length} of those without a word`)
    for (const [says, m] of [...met].filter(([, m]) => m.grey).sort()) console.log(`${says.padEnd(72)} ${String(m.grey).padStart(5)} of ${String(m.n).padEnd(5)} ${[...m.why].slice(0, 3).join(' / ')}`)
    console.log('-- said after a press')
    for (const [says, words] of [...said].sort()) console.log(`${says.padEnd(72)} ${[...words].slice(0, 3).join(' / ')}`)
  }
})
