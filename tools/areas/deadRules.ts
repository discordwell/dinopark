// A rule of style that is written and beaten by another wherever it should count: "each sign has its own row" stood in the style, and a stronger rule showed every row under both signs (2027-01-02).
//   node tools/areas/deadRules.ts zoos 2 | isles 2     the page is opened, its trays, windows, cards and what is in the hand gone through, and each rule asked of every element it speaks of
// A line for each declaration that is never the one in force: what it says, by what it is beaten, and on how many elements. Most are meant so (a rule for one case beside one for all); `hides` are those that were to take something away.
import { join, resolve } from 'node:path'
import { openGame } from './twoRules/harness.ts'

const [where = 'zoos', n = '2'] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as ['zoos' | 'isles', string], dist = resolve(process.argv.find((a) => a.startsWith('--dist='))?.slice(7) ?? join(import.meta.dirname, '../../dist'))
interface Found { readonly rule: string; readonly says: string; on: number; wins: number; by: string }
const game = await openGame({ dist, where, seed: Number(n), age: where === 'zoos' ? 9 : 8, kept: resolve('out/asRead-kept'), size: { width: 1280, height: 720 }, noCard: true, light: true, threw: (s) => console.log(`the page threw: ${s}`) }), { page, step } = game
await page.evaluate(() => {
  const w = window as unknown as { __dead: () => void; __found: Map<string, Found> }
  w.__found = new Map()
  /** How strong a selector is: ids, classes, elements. Inside :is and :not the strongest of them counts, inside :where nothing. */
  const strong = (sel: string): [number, number, number] => {
    let s = sel, out: [number, number, number] = [0, 0, 0]
    const add = (x: readonly number[]): void => { out = out.map((v, i) => v + x[i]!) as typeof out }
    for (let m = /:(is|not|has|where|matches)\(/.exec(s); m; m = /:(is|not|has|where|matches)\(/.exec(s)) {
      let deep = 1, i = m.index + m[0].length
      for (; i < s.length && deep; i++) deep += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0
      const inside = s.slice(m.index + m[0].length, i - 1)
      if (m[1] !== 'where') add(split(inside).map(strong).reduce((a, b) => (less(a, b) ? b : a)))
      s = `${s.slice(0, m.index)} ${s.slice(i)}`.replace(/^ /, '')
    }
    add([(s.match(/#[\w-]+/g) ?? []).length, (s.match(/\.[\w-]+|\[[^\]]*\]|(?<!:):(?!:)[\w-]+/g) ?? []).length, (s.replace(/\[[^\]]*\]|[.#:][\w-]+/g, ' ').match(/[a-z][\w-]*/gi) ?? []).length + (s.match(/::[\w-]+/g) ?? []).length])
    return out
  }
  const split = (s: string): string[] => { const out: string[] = []; let deep = 0, from = 0; for (let i = 0; i <= s.length; i++) { if (i === s.length || (s[i] === ',' && !deep)) { out.push(s.slice(from, i).trim()); from = i + 1 } else deep += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0 } return out }
  const less = (a: readonly number[], b: readonly number[]): boolean => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i]! < b[i]!; return false }
  interface One { readonly sel: string; readonly strength: readonly number[]; readonly at: number; readonly name: string; readonly value: string; readonly hard: boolean }
  w.__dead = () => {
    const all: One[] = []
    let at = 0
    const take = (rules: CSSRuleList): void => { for (const r of rules) { if (r instanceof CSSMediaRule) { if (matchMedia(r.conditionText).matches) take(r.cssRules) } else if (r instanceof CSSStyleRule) for (const sel of split(r.selectorText)) if (!/::|:hover|:active|:focus/.test(sel)) { at++; const strength = strong(sel); for (const name of ['display', 'visibility', 'pointer-events', 'position', 'z-index', 'opacity', 'color', 'background-color', 'cursor']) { const value = r.style.getPropertyValue(name); if (value) all.push({ sel, strength, at, name, value, hard: r.style.getPropertyPriority(name) === 'important' }) } } } }
    for (const s of document.styleSheets) try { take(s.cssRules) } catch { /* another site's */ }
    const on = new Map<Element, Map<string, One>>()
    const hits = all.map((o) => { let of: Element[] = []; try { of = [...document.querySelectorAll(o.sel)] } catch { /* not for a question */ } for (const e of of) { let m = on.get(e); if (!m) on.set(e, (m = new Map())); const had = m.get(o.name); if (!had || (o.hard !== had.hard ? o.hard : !less(o.strength, had.strength))) m.set(o.name, o) } return [o, of] as const })
    for (const [o, of] of hits) { if (!of.length) continue; const key = `${o.sel}|${o.name}:${o.value}`, f = w.__found.get(key) ?? { rule: o.sel, says: `${o.name}: ${o.value}`, on: 0, wins: 0, by: '' }; for (const e of of) { f.on++; const win = on.get(e)!.get(o.name)!; if (win === o || win.value === o.value) f.wins++; else f.by = `${win.sel} { ${win.name}: ${win.value} }` } w.__found.set(key, f) }
  }
})
const ask = async (): Promise<void> => { await step(0.3); await page.evaluate(() => (window as unknown as { __dead: () => void }).__dead()) }, click = (sel: string, i = 0): Promise<boolean> => page.evaluate(([s, k]) => { const b = [...document.querySelectorAll<HTMLElement>(s as string)].filter((e) => e.getBoundingClientRect().width > 0)[k as number]; b?.click(); return b !== undefined }, [sel, i] as const)
if (where === 'isles') { await page.evaluate(() => { const g = (window as unknown as { __areas: { isle(): { areas: { id: string; site: { pens: unknown[] } }[] }; enter(id: string): void } }).__areas; g.enter(g.isle().areas.find((a) => a.site.pens.length)!.id) }); await step(1.5) }
await ask()
for (const sign of ['land', 'animals', 'houses', 'rides', 'garden', 'evenings']) {
  await click(`.b-sign[data-sign="${sign}"]:not(.on)`); await ask()
  for (const i of [0, 2, 4]) { if (await click('.fb-pal [data-action="hold"],.fb-pal [data-action="shelf"],.ar .tools [data-a="hold"],.ar .tools [data-action="shelf"]', i)) await ask(); await page.keyboard.press('Escape') }
  for (let i = 1; i < 4 && (await click('.b-pages [data-b^="page:"]', i)); i++) await ask()
  await click(`.b-sign[data-sign="${sign}"].on`)
}
for (const b of ['book:inbox', 'book:goals', 'book:money', 'book:guests', 'do:threat', 'book:menu']) { await click(`.b-bar [data-b="${b}"]`); await ask(); await page.keyboard.press('Escape') }
if (where === 'zoos') { await click('.fb-name'); await ask(); await click('.run-animal [data-action="leaf"]', 1); await ask() }
const found = await page.evaluate(() => [...(window as unknown as { __found: Map<string, Found> }).__found.values()]), dead = found.filter((f) => f.wins === 0), hides = dead.filter((f) => /display: none|visibility: hidden|pointer-events: none|opacity: 0$/.test(f.says))
console.log(`${where} ${n}: ${found.length} declarations met an element, ${dead.length} are in force nowhere, ${hides.length} of them were to take something away`)
for (const f of [...hides, ...(process.argv.includes('--all') ? dead.filter((x) => !hides.includes(x)) : [])]) console.log(`  ${f.rule} { ${f.says} } on ${f.on}, beaten by ${f.by}`)
await game.close()
process.exit(0)
