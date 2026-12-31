/** Rule 1 of tools/areas/threeRules.ts, of what has a wheel of its own: a tray, a window, a table or a card stays where he has scrolled it, while the days run, as something is taken from it, and over an alarm. */
import { sideOf, cellOf, xOf, yOf } from '../../../src/core/frontback/park.ts'
import { areaSpec } from '../../../src/core/data/areas.ts'
import type { Isle } from '../../../src/core/areas/state.ts'
import type { Asked, Hooked } from './harness.ts'
import { LISTS, clear, isleOf, open, parkOf, press, type List } from './page.ts'
import { over } from './prices.ts'

/** What is open on the page, and how far each is scrolled; with `sel` that one alone. */
const seen = ({ page }: Asked, sel: string): Promise<{ readonly open: boolean; readonly left: number; readonly top: number; readonly most: number; readonly says: string; /** What of it is in view, each so far down. */ readonly marks: readonly { readonly b: string; readonly down: number }[] }> => page.evaluate((q) => {
  const e = [...document.querySelectorAll<HTMLElement>(q)].find((x) => x.getBoundingClientRect().width > 0)
  if (!e) return { open: false, left: 0, top: 0, most: 0, says: '', marks: [] }
  // The one inside it that scrolls.
  const s = [e, ...e.querySelectorAll<HTMLElement>('*')].filter((x) => { const c = getComputedStyle(x); return (/auto|scroll/.test(c.overflowY) && x.scrollHeight > x.clientHeight + 4) || (/auto|scroll/.test(c.overflowX) && x.scrollWidth > x.clientWidth + 4) })[0] ?? e
  return { open: true, left: Math.round(s.scrollLeft), top: Math.round(s.scrollTop), most: Math.max(s.scrollHeight - s.clientHeight, s.scrollWidth - s.clientWidth), says: (e.querySelector('h2')?.textContent ?? e.className).slice(0, 30), marks: ((r) => [...s.querySelectorAll<HTMLElement>('[data-b]')].map((x) => ({ b: x.dataset.b!, r: x.getBoundingClientRect() })).filter((x) => x.r.height > 0 && x.r.bottom > r.top && x.r.top < r.bottom).map((x) => ({ b: x.b, down: Math.round(x.r.top - r.top) })))(s.getBoundingClientRect()) }
}, sel)
async function wheels({ page, step }: Asked, sel: string, dy: number): Promise<void> {
  const at = await page.evaluate((q) => { const r = [...document.querySelectorAll<HTMLElement>(q)].map((x) => x.getBoundingClientRect()).find((b) => b.width > 0); return r ? { x: r.left + r.width / 2, y: r.top + r.height * 0.6 } : null }, sel)
  if (!at) return
  const had = await seen({ page } as Asked, sel)
  await page.mouse.move(at.x, at.y); await page.mouse.wheel(0, dy)
  // The browser takes its time over it, and on a machine that is busy a good deal more: read before it had come, the list seemed to have moved by itself.
  for (let k = 0; k < 20; k++) { await page.waitForTimeout(200); const now = await seen({ page } as Asked, sel); if (had.most < 8 || now.left !== had.left || now.top !== had.top) break }
  await page.waitForTimeout(250); await step(0.2)
}
/** What he looked at is where it was, though others have come over it. */
const same = (his: Awaited<ReturnType<typeof seen>>, now: Awaited<ReturnType<typeof seen>>): boolean => { const m = his.marks.find((x) => now.marks.some((y) => y.b === x.b)); return m !== undefined && Math.abs(now.marks.find((y) => y.b === m.b)!.down - m.down) <= 24 }
interface Opened { readonly kind: string; readonly what: string; readonly sel: string; readonly open: () => Promise<void> }

async function asks(asked: Asked, all: readonly Opened[]): Promise<void> {
  const { page, step, row, only } = asked, off = (a: { readonly left: number; readonly top: number }, b: { readonly left: number; readonly top: number }): number => Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top))
  const runs = async (seconds: number): Promise<void> => { await page.keyboard.press('Space'); await step(seconds); await page.keyboard.press('Space'); await step(0.1) }
  const answers = (): Promise<void> => page.evaluate(async () => { const w = window as Hooked; if (w.__areas) { if (w.__areas.run().escape) w.__areas.answer() } else if (w.__run!.run().escape) await w.__run!.answer() })
  if (!only || only === 'list') for (const o of all) {
    await clear(asked); await o.open(); await step(0.4)
    await wheels(asked, o.sel, 160)
    const his = await seen(asked, o.sel)
    if (!his.open) continue
    if (his.most < 8) { row(`${o.kind}, a week on`, o.what, '', 'nothing to scroll'); continue }
    // From off the list: under the pointer some keep still by themselves.
    await page.mouse.move(900, 300); await step(0.2); await runs(2.5); await answers()
    const now = await seen(asked, o.sel)
    // A window that is as short as its rows has less to scroll as a row goes.
    row(`${o.kind}, a week on`, o.what, now.open && !same(his, now) && off(his, now) > 24 && now.most >= Math.max(his.left, his.top) ? 'scrolled back' : '', `stood at ${his.left},${his.top} of ${his.most}, stands at ${now.left},${now.top} of ${now.most}`)
    if (o.kind !== 'tray') continue
    await clear(asked); await o.open(); await step(0.3); await wheels(asked, o.sel, 400); const before = await seen(asked, o.sel)
    // One in the middle of what is seen of the list.
    const took = await page.evaluate((q) => { const box = [...document.querySelectorAll<HTMLElement>(q)].find((x) => x.getBoundingClientRect().width > 0)!.getBoundingClientRect(), b = [...document.querySelectorAll<HTMLElement>(`${q} [data-a="hold"], ${q} [data-action="hold"], ${q} [data-action="shelf"]`)].find((x) => { const r = x.getBoundingClientRect(); return r.left > box.left + 200 && r.right < box.right - 10 && x.getAttribute('aria-disabled') !== 'true' && !x.dataset.in }), r = b?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }, o.sel)
    if (!took) continue
    await page.mouse.move(took.x, took.y); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.8)
    await page.mouse.move(900, 300); await step(0.2); await page.keyboard.press('Escape'); await step(0.8)
    const after = await seen(asked, o.sel)
    row('tray, one taken and put back', o.what, !after.open ? 'shut' : off(before, after) > 24 ? 'scrolled back' : '', `stood at ${before.left} of ${before.most}, stands at ${after.left}`)
  }
  if (only && only !== 'alarm') return
  // What stood open as one broke out: the clock runs on in the page till one does.
  for (const o of all.filter((x) => x.kind !== 'tray')) {
    await clear(asked); await o.open(); await step(0.4); await wheels(asked, o.sel, 160)
    const his = await seen(asked, o.sel)
    if (!his.open) continue
    const out = await page.evaluate(() => {
      const w = window as Hooked, g = (w.__areas ?? w.__run)!, end = performance.now() + 9000
      // Nobody has a strong fence any more, so that somebody goes soon.
      if (w.__areas) { const r = w.__areas.run() as { isle: Isle }; r.isle = { ...r.isle, areas: r.isle.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: 'wire' as const })) } })) } }
      document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))
      // Where the game has gone on to its night there is no page of the day any more.
      const there = (): boolean => w.__areas !== undefined || w.__run !== undefined
      while (there() && !g.run().escape && performance.now() < end) { g.skip(20); for (let k = 0; k < 12 && there() && !g.run().escape && !(g.run() as { cut?: unknown }).cut; k++) g.step(0.1); if (there() && (g.run() as { cut?: unknown }).cut) break }
      return !there() || (g.run() as { cut?: unknown }).cut ? null : g.run().escape !== null
    })
    if (out === null) return
    if (!out) { row(`${o.kind}, over an alarm`, o.what, '', 'nobody broke out'); await answers(); continue }
    // On the control screen he presses buttons, all of them outside of what had stood open.
    await step(0.5); await page.mouse.click(700, 420); await step(0.2); await answers(); await step(1.2)
    const now = await seen(asked, o.sel)
    row(`${o.kind}, over an alarm`, o.what, !now.open ? 'shut' : !same(his, now) && off(his, now) > 24 && now.most >= Math.max(his.left, his.top) ? 'scrolled back' : '', `stood at ${his.top} of ${his.most}; ${now.open ? `stands at ${now.top} of ${now.most}` : 'is not open'}; saw ${his.marks.slice(0, 3).map((m) => `${m.b} ${m.down}`).join(', ')}, sees ${now.marks.slice(0, 4).map((m) => `${m.b} ${m.down}`).join(', ')}`)
  }
}

export async function isleLists(asked: Asked): Promise<void> {
  const { page, seed, step } = asked, isle = await isleOf(page), zones = isle.areas.filter((a) => a.site.pens.length), home = zones[seed % zones.length]!, pen = home.site.pens[seed % home.site.pens.length]!, mid = cellOf(xOf(pen.corner) + (sideOf(pen) >> 1), yOf(pen.corner) + (sideOf(pen) >> 1))
  const book = (b: string): Promise<void> => press(asked, `.b-bar [data-b="book:${b}"]:not(.on)`).then(() => undefined)
  const at = areaSpec(home.id)
  const click = async (): Promise<void> => { await over(asked, home.id, mid, 130); const p = await page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [at.x + (xOf(mid) + 0.5) * 24, at.z + (yOf(mid) + 0.5) * 24]); await page.mouse.move(p.x - 4, p.y - 2); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(1) }
  await over(asked, home.id, mid)
  await asks(asked, [
    ...(['animals', 'build', 'rides', 'garden'] as const).map((l): Opened => ({ kind: 'tray', what: l, sel: '.ar .tools', open: () => open(asked, LISTS[l] as List) })),
    ...['money', 'guests', 'inbox', 'goals'].map((b): Opened => ({ kind: 'window', what: b, sel: '.b-win', open: () => book(b) })),
    { kind: 'table', what: 'money by things', sel: '.ar .acct', open: async () => { await book('money'); await step(0.2); await press(asked, '.b-win [data-do="acct"]'); await step(0.3); await page.evaluate(() => { if (document.querySelector<HTMLElement>('.ar .acct')?.hidden) document.querySelector<HTMLElement>('.b-win [data-do="acct"]')?.click() }); await step(0.3) } },
    { kind: 'card', what: 'an animal', sel: '.run-animal', open: click },
  ])
}
export async function zooLists(asked: Asked): Promise<void> {
  const { page, step, seed } = asked, park = await parkOf(page), pen = park.pens[seed % Math.max(1, park.pens.length)]
  const book = (b: string): Promise<void> => press(asked, `.b-bar [data-b="book:${b}"]:not(.on)`).then(() => undefined)
  const click = async (): Promise<void> => { if (!pen) return; const p = await page.evaluate((c) => (window as Hooked).__run!.screenAt(c), cellOf(xOf(pen.corner) + 1, yOf(pen.corner) + 1)); if (!p) return; await page.mouse.move(p.x - 4, p.y - 2); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(1) }
  await asks(asked, [
    ...(['animals', 'houses', 'rides', 'garden'] as const).map((s): Opened => ({ kind: 'tray', what: s, sel: '.fb-pal', open: () => open(asked, [s, s]) })),
    ...['money', 'guests', 'inbox', 'goals'].map((b): Opened => ({ kind: 'window', what: b, sel: '.b-win', open: () => book(b) })),
    ...(pen ? [{ kind: 'card', what: 'an animal', sel: '.run-animal', open: click }] : []),
  ])
}
