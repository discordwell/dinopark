/**
 * The inbox stands where he has scrolled it, over an alarm: once in 44 it was back at its top (2027-01-02). One game on one page, alarm after alarm with the inbox open and scrolled:
 *   node tools/areas/overAlarm.ts zoos|isles SEED, or games C458 [--games=boat-in/games], [--times=12] [--high=800: of the window, low for a short list] [--dist=dist] [--kept=DIR] [--age=8]; --runs=400: and so many steps of the clock with it open, alarms among them        a line for each time it did not stand, with what stood in view before and after, and how many of how many
 */
import { resolve } from 'node:path'
import { roadFor } from '../../src/core/areas/escapes.ts'
import { breakOf, caseSeed } from '../../src/core/running/unrest.ts'
import { keptGame } from './keptGames.ts'
import { openGame, type Hooked } from './twoRules/harness.ts'
import { isleOf, parkOf } from './twoRules/page.ts'

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or, [where = 'isles', seed = '1'] = args.filter((a) => !a.startsWith('--')) as ['isles' | 'zoos' | 'games', string], left = where === 'games' ? keptGame(flag('games', 'boat-in/games'), seed) : null, where_ = left?.where ?? (where as 'isles' | 'zoos')
const game = await openGame({ dist: resolve(flag('dist', 'dist')), where: where_, seed: Number(seed) || 1, ...(left ? { game: left } : {}), age: Number(flag('age', where_ === 'isles' ? '8' : '9')), kept: resolve(flag('kept', 'out/kept')), size: { width: 1280, height: Number(flag('high', '800')) }, noCard: true, light: true, escapes: true, threw: (says) => console.log(`threw: ${says}`) }), { page, step } = game
interface Stands { readonly open: boolean; readonly top: number; readonly most: number; readonly marks: readonly { readonly b: string; readonly down: number }[] }
const stands = (): Promise<Stands> => page.evaluate(() => {
  const win = document.querySelector<HTMLElement>('.b-win')!, list = win.querySelector<HTMLElement>('.in')
  if (!list || win.getBoundingClientRect().width === 0) return { open: false, top: 0, most: 0, marks: [] }
  const at = list.getBoundingClientRect()
  return { open: true, top: Math.round(list.scrollTop), most: list.scrollHeight - list.clientHeight, marks: [...list.querySelectorAll<HTMLElement>('[data-b]')].map((e) => ({ b: e.dataset.b!, r: e.getBoundingClientRect() })).filter((x) => x.r.height > 0 && x.r.bottom > at.top && x.r.top < at.bottom).map((x) => ({ b: x.b, down: Math.round(x.r.top - at.top) })) }
})
async function goes(n: number): Promise<boolean> {
  const e = await (where_ === 'isles' ? isleOf(page).then((isle) => { const a = isle.areas.filter((x) => x.site.pens.length), at = a[n % a.length]!, pen = at.site.pens[(n * 5) % at.site.pens.length]!.id; return { kind: 'out' as const, area: at.id, case: { ...breakOf(at.site, [pen], caseSeed(isle.seed, n)), ...roadFor(isle, at.id, pen) } } })
    : parkOf(page).then((park) => ({ kind: 'out' as const, case: breakOf(park, [park.pens[(n * 5) % park.pens.length]!.id], caseSeed(Number(seed) || 1, n)) })))
  await page.evaluate((x) => { const w = window as Hooked; if (w.__areas) w.__areas.enterLog(x as never); else w.__run!.enter(x as never) }, e)
  await step(0.05)
  return page.evaluate(() => { const w = window as Hooked; return (w.__areas ?? w.__run)!.run().escape !== null })
}
let asked = 0, off = 0
/** With it open and scrolled, step by step of the clock: what he looks at stands where it stood in the picture before, or has gone. */
async function runs(steps: number): Promise<void> {
  const jumps = await page.evaluate(async (n) => {
    const w = window as Hooked, g = (w.__areas ?? w.__run)!, out: string[] = []
    const list = (): HTMLElement | null => { const e = document.querySelector<HTMLElement>('.b-win'); return e && e.getBoundingClientRect().width > 0 && e.querySelector('h2')?.textContent === 'Inbox' ? e.querySelector<HTMLElement>('.in') : null }
    const look = (): { top: number; most: number; high: string; marks: Map<string, number> } | null => { const l = list(); if (!l) return null; const at = l.getBoundingClientRect(); return { top: l.scrollTop, most: l.scrollHeight - l.clientHeight, high: `${l.clientHeight} px high`, marks: new Map([...l.querySelectorAll<HTMLElement>('[data-b]')].map((e) => [e.dataset.b!, e.getBoundingClientRect()] as const).filter(([, r]) => r.height > 0 && r.bottom > at.top && r.top < at.bottom).map(([b, r]) => [b, r.top - at.top])) } }
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))
    let was: ReturnType<typeof look> = null, seen = 0, his: ReturnType<typeof look> = null, back = 0, kept = 0
    // Where the game has gone on to its night there is no page of the day any more.
    const there = (): boolean => (w.__areas ?? w.__run) !== undefined && !(g.run() as { cut?: unknown }).cut
    for (let k = 0; k < n && there(); k++) {
      if (g.run().escape) { for (let i = 0; i < 4 && there(); i++) g.step(0.1); await (w.__areas ? w.__areas.answer() : w.__run?.answer()); for (let i = 0; i < 12 && there(); i++) g.step(0.1); if (!there()) break }
      if (!list()) { document.querySelector<HTMLElement>('.b-bar [data-b="book:inbox"]:not(.on)')?.click(); g.step(0.1); was = null }
      if (k % 40 === 0) { const l = list(); if (his && was) { const m = [...his.marks.keys()].find((b) => was!.marks.has(b)); if (his.top > 4 && was.most >= his.top) { kept++; if (was.top < 4 && !(m !== undefined && Math.abs(was.marks.get(m)! - his.marks.get(m)!) <= 24)) { back++; out.push(`step ${k}: back at its top, he had it at ${Math.round(his.top)} of ${his.most}, and it has ${was.most} to scroll`) } } } if (l) { l.scrollTop = (l.scrollHeight - l.clientHeight) * [1, 0.5, 0.75][(k / 40) % 3]!; was = his = look() } }
      g.skip(20); g.step(0.1)
      if (!there()) break
      const now = look()
      if (was && now && was.top > 4) {
        seen++
        const m = [...was.marks.keys()].find((b) => now.marks.has(b)), by = m === undefined ? null : now.marks.get(m)! - was.marks.get(m)!
        if (by === null ? now.top < 4 && now.most >= was.top : Math.abs(by) > 24) out.push(`step ${k}: ${m ?? 'nothing of it is there'} ${by === null ? '' : `by ${Math.round(by)}`}; stood at ${Math.round(was.top)} of ${was.most} (${was.high}), stands at ${Math.round(now.top)} of ${now.most} (${now.high}); saw ${[...was.marks].slice(0, 4).map(([b, d]) => `${b} ${Math.round(d)}`).join(', ')}; sees ${[...now.marks].slice(0, 5).map(([b, d]) => `${b} ${Math.round(d)}`).join(', ')}`)
      }
      was = now
    }
    return { out, seen, back, kept }
  }, steps)
  for (const j of jumps.out.slice(0, 8)) console.log(`${where} ${seed}, ${j}`)
  console.log(`${where} ${seed}: what he looked at jumped ${jumps.out.length - jumps.back} times in ${jumps.seen} steps; after forty of them back at its top ${jumps.back} of ${jumps.kept} times`)
}
if (flag('runs', '')) await runs(Number(flag('runs', '')))
for (let n = 0; n < Number(flag('times', flag('runs', '') ? '0' : '12')); n++) {
  await page.evaluate(() => { const b = document.querySelector<HTMLElement>('.b-bar [data-b="book:inbox"]'); if (b && !b.classList.contains('on')) b.click() })
  await step(0.4)
  const most = (await stands()).most
  if (most < 8) { await page.evaluate(() => { const g = ((window as Hooked).__areas ?? (window as Hooked).__run)!; g.skip(400) }); await step(0.3); continue }
  await page.evaluate((to) => { document.querySelector<HTMLElement>('.b-win .in')!.scrollTop = to }, Math.round(most * [1, 0.5, 0.8, 0.3][n % 4]!))
  await step(0.2)
  const was = await stands()
  // One of them goes, by the game's own log, as the clock would let it.
  const out = await goes(n)
  if (!out) { console.log(`${where} ${seed}, ${n}: nobody broke out`); break }
  await step([0.05, 0.5, 1.2][n % 3]!)
  await page.evaluate(async () => { const w = window as Hooked; if (w.__areas) w.__areas.answer(); else await w.__run!.answer() })
  for (let k = 0; k < 20 && !(await stands()).open; k++) await step(0.15)
  await step(0.3)
  const now = await stands(), m = was.marks.find((x) => now.marks.some((y) => y.b === x.b)), same = m !== undefined && Math.abs(now.marks.find((y) => y.b === m.b)!.down - m.down) <= 24
  asked++
  if (!now.open || (!same && Math.abs(now.top - was.top) > 24)) { off++; console.log(`${where} ${seed}, ${n}: ${now.open ? '' : 'not open; '}stood at ${was.top} of ${was.most}, stands at ${now.top} of ${now.most}; saw ${was.marks.slice(0, 4).map((x) => `${x.b} ${x.down}`).join(', ')}; sees ${now.marks.slice(0, 5).map((x) => `${x.b} ${x.down}`).join(', ')}`) }
}
console.log(`${where} ${seed}: ${off} of ${asked} times elsewhere`)
await game.close()
