// What is pressed is what was read (a newcomer read "Build here $22.2M" for a hotel and had his security station moved for $2.8M, 2027-01-02). It presses the built page as a person does: for each thing that can be pressed the eye chooses it from
// where the pointer rests, the pointer goes there from twelve places in small steps, straight or slightly bent, with a rest now and then, and presses. Held against each other: what stood on it when it was chosen, what stands
// on it when the press lands, and what the game wrote down then. Three lists: it moved or vanished on the way; it said something else on arrival; it did something else than it said.
//   pnpm vite build
//   node tools/areas/asRead.ts zoos 1-6 [--days=14: in the closing year]       node tools/areas/asRead.ts isles 1-6 --days=12
//   node tools/areas/asRead.ts games boat-in/games/C/games/0451.json.gz ...    games a player has left
//   --only=still,trays,hand,rides,windows,sides   those parts alone; --hold=WORD what is taken into the hand has this word on its tile
//   --every   every tile into the hand and every start for each thing; without it each number takes its third of the tiles, and what does not belong to the hand is gone for from three of the twelve places
//   --list each fault; --json=FILE every way; --dist=DIR a build that lies there; --kept=DIR games played once are kept there; --jobs=N pages at once (4); --seconds=150 for a part and --scene=20 for a scene of it; --tell with --one: each way as it goes
// It is advice and blocks nothing. What it finds is to be looked at on the page before it is believed.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Isle } from '../../src/core/areas/state.ts'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { act } from '../../src/core/frontback/actions.ts'
import { NO_COASTER, headsFor } from '../../src/core/view/coasterView.ts'
import { KIND, type FbPark } from '../../src/core/frontback/park.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { stepFor } from '../../src/gfx/rigs/iso.ts'
import { installEye, type Eyed, type Seen, type Stands, type Where } from './asRead/eye.ts'
import { judged } from './asRead/judge.ts'
import { keptGame, openGame, type Hooked } from './twoRules/harness.ts'
import { again, isleOf, keep, parkOf, sumIn } from './twoRules/page.ts'

type List = 'moved' | 'words' | 'deed'
interface Row { readonly game: string; readonly part: string; readonly scene: string; readonly where: Where; readonly what: string; readonly from: string; readonly list: List | ''; readonly says: string }

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const [kind = 'zoos', ...rest] = args.filter((a) => !a.startsWith('--')), every = args.includes('--every'), dist = resolve(flag('dist', join(import.meta.dirname, '../../dist'))), kept = resolve(flag('kept', 'out/asRead-kept'))
const PARTS = { zoos: ['still', 'trays', 'hand', 'rides', 'windows'], isles: ['still', 'trays', 'hand', 'sides', 'windows'] } as const
/** Zoos and islands of four ages, where none is asked for. */
const AGES = { zoos: [3, 6, 9, 12], isles: [4, 8, 12, 18] } as const, SIZES = [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }] as const
/** Of the window, where the pointer rests before it sets out: twelve places over the land. */
const STARTS = [0.2, 0.42, 0.64].flatMap((y) => [0.3, 0.5, 0.7, 0.9].map((x) => [x, y] as const))
/** Dots between two pictures, as a hand goes; and the last ones, slower. */
const STEP = 28, LAST = [0.94, 0.98, 1] as const
/** Nothing is pressed that leaves the game, or ends the year for good. */
const NOT = /\b(new game|leave|delete|close the zoo|reload|download|walk|night|full screen|sound|music|photo|camera|title|continue|save|front seat|ride it)\b/i

// ---------------------------------------------------------------- one page

async function ask(game: string, file: string | null, part: string, n: number): Promise<Row[]> {
  const rows: Row[] = [], where = file ? keptGame(file).where : (kind as 'zoos' | 'isles'), size = SIZES[file ? 0 : (n + PARTS[where].indexOf(part as never)) % 2]!, near = Math.floor((n + 1) / 2) % 2 === 0
  let scene = '', /** Where he sets out from in this scene, where it is no matter of the land. */ froms: readonly (readonly [number, number])[] = []
  const opened = await openGame({ dist, where, seed: n, age: Number(flag('days', '')) || AGES[where][(n - 1) % 4]!, ...(file ? { game: file } : { kept }), size, noCard: true, light: true, threw: (says) => rows.push({ game, part, scene, where: 'window', what: 'the page', from: '', list: 'deed', says: `it threw: ${says}` }) }), { page, step } = opened
  await installEye(page)
  if (args.includes('--tell')) { await page.evaluate(() => { for (const k of ['pointerdown', 'pointerup', 'click']) addEventListener(k, (e) => { if (e.isTrusted) console.log(`real ${k} on ${String((e.target as Element).className).slice(0, 40) || (e.target as Element).tagName} at ${(e as MouseEvent).clientX},${(e as MouseEvent).clientY}`) }, { capture: true }) }); page.on('console', (m) => { if (m.text().startsWith('real')) console.error(`   ${m.text()}`) }) }
  let t0 = performance.now()
  // Each scene has its slice of the time, or the first would eat it up; which things come first in it is another for each number.
  let ends = Infinity
  const late = (): boolean => performance.now() > Math.min(ends, t0 + Number(flag('seconds', '150')) * 1000)
  const stands = (): Promise<Stands> => page.evaluate(() => (window as Eyed).__eye!.stands()), seen = (): Promise<Seen[]> => page.evaluate(() => (window as Eyed).__eye!.seen()), one = (key: string): Promise<Seen | null> => page.evaluate((k) => (window as Eyed).__eye!.one(k), key)
  const walks = (way: readonly (readonly [number, number, number?])[]): Promise<void> => page.evaluate((w) => (window as Eyed).__eye!.walks(w), way)
  const click = (sel: string): Promise<boolean> => page.evaluate((s) => { const b = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0); b?.click(); return b !== undefined }, sel)
  const rich = (): Promise<void> => page.evaluate(() => { const w = window as Hooked; if (w.__areas) { const r = w.__areas.run() as { isle: Isle }; r.isle = { ...r.isle, cashM: 900 } } else { const r = w.__run!.run() as { park: FbPark; flowM: number }; r.park = { ...r.park, cashM: 900 }; r.flowM = 0 } })
  await rich(); await step(0.2); await keep(page)
  const clear = async (): Promise<void> => { for (let i = 0; i < 4; i++) await page.keyboard.press('Escape'); await again(page); await step(0.1); await click('.b-sign.on[data-b^="sign:"]'); await step(0.1) }

  /** One thing of the page gone for and pressed. `tool`: what is in the hand, as its tile names it; `set`: the page as it is to be before each. */
  async function goes(target: Seen, k: number, set: () => Promise<boolean>, tool: string | null, presses: boolean, tile: readonly [number, number] | null): Promise<boolean> {
    const [fx, fy] = STARTS[k % 12]!, his = froms.length ? froms[k % froms.length]! : null, start: readonly [number, number] = his ?? (tile && k % 4 === 0) ? his ?? tile! : [Math.round(fx * size.width), Math.round(fy * size.height)], name = tile && k % 4 === 0 ? 'its tile' : `${start[0]},${start[1]}`
    const clock: number[] = [], lap = (): void => void clock.push(Math.round(performance.now()))
    lap(); await page.mouse.move(start[0], start[1]); await walks([[...start, 0.35]]); lap()
    const said = await one(target.key)
    const tells = (x: object): void => { if (args.includes('--tell')) console.error(JSON.stringify({ scene, what: target.key, words: target.words, from: name, ...x })) }
    if (!said || !said.live) { tells({ not: said ? 'grey' : 'not there' }); return false }
    const spot = k % 3, [l, t, r, b] = said.box, to: readonly [number, number] = said.where === 'painted' || spot === 0 ? [(l + r) / 2, (t + b) / 2] : spot === 1 ? [l + (r - l) * 0.75, t + (b - t) * 0.25] : [l + (r - l) * 0.2, t + (b - t) * 0.8], row = (list: List | '', says: string): void => { rows.push({ game, part, scene, where: said.where, what: said.words.slice(0, 70) || said.key, from: name, list, says }) }
    if (to[0] < 1 || to[1] < 1 || to[0] > size.width - 1 || to[1] > size.height - 1) return false
    const lies = said.over[said.where === 'painted' ? 0 : spot]
    // Cut off by a panel that is seen it is not what he would go for.
    if (lies && said.where !== 'painted' && !lies.startsWith('unseen')) { tells({ not: `behind ${lies}` }); return false }
    const zone = (await stands()).zone, long = Math.hypot(to[0] - start[0], to[1] - start[1]), bend = [0, 0.07, -0.07][Math.floor(k / 2) % 3]! * long, steps = Math.max(2, Math.ceil(long / STEP)), way: [number, number, number?][] = []
    for (const u of [...Array.from({ length: steps }, (_, i) => ((i + 1) / steps) * 0.9), ...LAST]) { const s = bend * 4 * u * (1 - u); way.push([start[0] + (to[0] - start[0]) * u - ((to[1] - start[1]) / (long || 1)) * s, start[1] + (to[1] - start[1]) * u + ((to[0] - start[0]) / (long || 1)) * s]); if (k % 3 === 2 && way.length === steps >> 1) way.push([way.at(-1)![0], way.at(-1)![1], 0.4]) }
    lap(); await walks(way); lap(); await page.mouse.move(to[0], to[1]); await walks([to, to]); lap()
    const there = await one(target.key), under = await page.evaluate(([x, y]) => (window as Eyed).__eye!.under(x!, y!), to), was = await stands()
    const on = there !== null && to[0] >= there.box[0] - 1 && to[0] <= there.box[2] + 1 && to[1] >= there.box[1] - 1 && to[1] <= there.box[3] + 1, far = there ? Math.hypot(there.box[0] - l, there.box[1] - t) : 0, covered = said.where !== 'painted' && there !== null && there.over[spot] !== ''
    const astray = there === null ? `gone, and there is ${under}` : !on ? `${far.toFixed(0)} dots away, and there is ${under}` : covered ? `under ${there.over[spot]}` : '', other = there !== null && there.words !== said.words ? `"${said.words}" was "${there.words}"` : ''
    if (said.where !== 'sign' || there !== null) { if (astray) row('moved', astray) }
    if (other) row('words', other)
    let deed = ''
    if (presses || astray || other) {
      await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3)
      const judge = async (): Promise<string> => (NOT.test(said.words) ? '' : judged(said, zone, tool, was, await stands()))
      // Where the view goes there first, the card opens as it has come.
      for (let i = 0; i < 4 && (deed = await judge()) !== ''; i++) { await page.waitForTimeout(120); await step(0.4) }
      if (said.key.includes('action=co-home') && !deed) deed = await finished(was)
      // The handbook is fetched as it is first asked for, and would come up over the next way.
      if (said.key.includes('article=')) await page.waitForTimeout(400)
      if (deed) row('deed', deed)
      else if (said.where === 'sign' && there === null && !/Build here|Best place/i.test(said.words)) row('moved', astray)
      lap(); await clear(); lap(); await set(); lap()
    }
    tells({ words: said.words, box: said.box.map(Math.round), there: there?.box.map(Math.round), to, over: said.over, astray, other, deed, under, ms: clock.slice(1).map((t, i) => t - clock[i]!).join(' ') })
    if (!astray && !other && !deed) row('', '')
    return true
  }
  /** "Finished: $X" beside "Finish the track" is what it asks then (A 303 of 2027-01-02: $101M, and $45.4M asked). */
  const finished = async (was: Stands): Promise<string> => { await step(0.3); const said = /Finished: (\$[\d.,]+\s*M)/.exec(was.text)?.[1], asks = await page.evaluate(() => document.querySelector<HTMLElement>('[data-action="co-yes"]')?.innerText ?? ''), m = sumIn(asks); return said && m !== null && Math.abs(sumIn(said)! - m) > 0.11 ? `beside it stood Finished: ${said}, and it asks ${asks.replace(/\s+/g, ' ')}` : '' }

  /** All that can be pressed as the page is now. `tool`: what is in the hand. */
  async function all(name: string, set: () => Promise<boolean>, tool: string | null = null, wants: (s: Seen) => boolean = () => true, tile: readonly [number, number] | null = null, pressed: (s: Seen) => boolean = () => true): Promise<void> {
    scene = name
    ends = performance.now() + Number(flag('scene', '20')) * 1000
    if (late()) { rows.push({ game, part, scene: name, where: 'window', what: 'out of time', from: '', list: '', says: 'it was not asked at all' }); return }
    await clear()
    if (!(await set())) return
    // Looked for with the pointer over the middle, and with something in the hand from two places more: what stands there may hang on the ground under it.
    const found = new Map<string, Seen>()
    for (const [fx, fy] of tool === null ? [[0.5, 0.4]] as const : [[0.5, 0.4], STARTS[3]!, STARTS[8]!]) { const at = [Math.round(size.width * fx), Math.round(size.height * fy)] as const; await page.mouse.move(at[0], at[1]); await walks([[...at, 0.5]]); for (const s of await seen()) if (!found.has(s.key)) found.set(s.key, s) }
    const list = [...found.values()].filter((s) => s.live && wants(s) && !/^b-bar\|b=(book:menu|clock)/.test(s.key)), own = (s: Seen): boolean => s.where === 'hand' || (s.where === 'sign' && tool !== null) || s.key.includes('=co-home')
    list.push(...list.splice(0, (n * 5) % Math.max(1, list.length)))
    const first = (s: Seen): number => (s.where === 'painted' ? 2 : own(s) ? 1 : 0)
    list.sort((a, b) => first(b) - first(a))
    for (const [i, s] of list.entries()) {
      const starts = own(s) || every ? 12 : s.key === 'sale:yes' ? 4 : tool !== null || s.where === 'painted' ? 1 : 3
      for (let j = 0; j < starts; j++) { if (late()) { rows.push({ game, part, scene: name, where: s.where, what: 'out of time', from: '', list: '', says: `${list.length - i} things of it were not gone for` }); return } if (!(await goes(s, starts === 12 || s.key === 'sale:yes' ? j : (i + n + j * 4) % 12, set, tool, pressed(s) && !NOT.test(s.words) && (own(s) || s.key === 'sale:yes' || j === 0), tile)) && j === 0 && !own(s)) break }
    }
  }

  // ---- the views
  const isle = where === 'isles' ? await isleOf(page) : null, zones = isle?.areas.filter((a) => a.site.squares?.length || a.id === 'landing') ?? [], M = 24
  const at = (id: HeartId, half: number, to?: HeartId): Promise<void> => page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [id, (() => { const mid = (z: HeartId): readonly [number, number] => { const s = areaSpec(z), q = zones.find((a) => a.id === z)?.site.squares ?? [0, 1, 2, 3, 4, 5]; return [s.x + (q.reduce((m, x) => m + (x % 3) + 0.5, 0) / q.length) * 10 * M, s.z + (q.reduce((m, x) => m + Math.floor(x / 3) + 0.5, 0) / q.length) * 10 * M] }, [x, z] = mid(id), [x2, z2] = to ? mid(to) : [x, z]; return { x: (x + x2) / 2, z: (z + z2) / 2, half } })()] as const)
  const NEAR = 170, HIGH = 300
  /** The zoo so many metres from the middle of his pens, half the window so many metres high. */
  const over = async (east: number, south: number, half: number): Promise<void> => { const v = [east, south, stepFor(half)]; await page.evaluate(([e, s, k]) => (window as Hooked).__run!.look(e!, s!, k!), v); await step(1.2) }
  const share = <T>(list: readonly T[]): readonly T[] => (every || file ? list : list.filter((_, i) => (i + n) % 3 === 0))
  const SIGNS = [['animals', 'animals'], ['houses', 'build'], ['houses', 'net'], ['animals', 'range'], ['rides', 'rides'], ['garden', 'garden']] as const
  const tray = async ([sign, leaf]: (typeof SIGNS)[number]): Promise<boolean> => { await click(`.b-sign[data-sign="${sign}"]:not(.on)`); await step(0.2); const has = where === 'zoos' || (await page.evaluate((l) => document.querySelector(`.b-pages [data-b="page:${l}"]`) !== null || l === 'animals' || l === 'rides' || l === 'garden', leaf)); if (!has) return false; await click(`.b-pages [data-b="page:${leaf}"]:not(.on)`); await step(0.2); return true }
  const TILE = '.fb-pal [data-action="hold"],.fb-pal [data-action="shelf"],.ar .tools [data-a="hold"],.ar .tools [data-action="shelf"]'
  /** What of a tray can be taken into the hand, and where its tile lies. */
  const tiles = (): Promise<{ sel: string; id: string; words: string }[]> => page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(q)].filter((e) => e.getBoundingClientRect().width > 0 && e.getAttribute('aria-disabled') !== 'true' && !e.classList.contains('on')).map((e) => ({ id: e.dataset.v ?? e.dataset.id ?? '', sel: e.dataset.v ? `.tools [data-v='${e.dataset.v}']` : `[data-action="${e.dataset.action}"][data-id="${e.dataset.id}"]`, words: e.innerText.replace(/\s+/g, ' ') })), TILE)
  const takes = async (t: (typeof SIGNS)[number], sel: string): Promise<readonly [number, number] | null> => {
    if (!(await tray(t)) || !(await click(sel))) return null
    for (let i = 0; i < 6; i++) await step(0.15)
    return page.evaluate((s) => { const e = [...document.querySelectorAll<HTMLElement>(s)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return [innerWidth * 0.1, innerHeight - 90] as const; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] as const }, sel)
  }
  /** Each tile of the trays into the hand, and what then belongs to it gone for. */
  async function inHand(name: string, view: () => Promise<void>, trays: readonly (typeof SIGNS)[number][]): Promise<void> {
    const hold = flag('hold', '').toLowerCase()
    for (const t of trays) {
      await clear(); await view()
      if (!(await tray(t))) continue
      const list = (await tiles()).filter((x) => !hold || x.words.toLowerCase().includes(hold) || x.id.includes(hold))
      for (const { sel, id, words } of hold ? list : share(list)) {
        if (late()) return
        let tile: readonly [number, number] | null = null
        const set = async (): Promise<boolean> => { await view(); tile = await takes(t, sel); return tile !== null }
        await clear()
        if (!(await set())) continue
        await all(`${name}: ${words.slice(0, 24)} in the hand`, set, id, (s) => s.where === 'hand' || s.where === 'sign' || s.where === 'painted' || (s.where === 'tile' && s.key.includes(id) === false && (s.key.length + n) % 5 === 0), tile)
      }
    }
  }

  try {
    const views: (readonly [string, () => Promise<void>])[] = where === 'zoos' ? [['near', () => over(0, 0, 150)], ['high', () => over(0, 0, 270)]] : share(zones).flatMap((a) => [[`${a.id} near`, async () => { await at(a.id, NEAR); await step(0.3) }] as const, [`${a.id} high`, async () => { await at(a.id, HIGH); await step(0.3) }] as const])
    if (file && where === 'zoos') views.unshift(['as he left it', async () => {}], ['as he left it, drawn back', async () => { const v = await page.evaluate(() => (window as Hooked).__run!.viewNow()); if (v.half < 250) { await page.mouse.move(400, 400); for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 100); await walks([[400, 400, 0.1]]) } await step(0.5) } }])
    const some = every || file || part === 'still' ? views : views.filter((_, i) => i % 2 === (near ? 0 : 1)).slice(0, 2)
    if (part === 'still') {
      if (where === 'zoos') for (const [name, view] of views) await all(`the SALE sign asks, ${name}`, async () => { await view(); if (!(await one('sale:yes')) && !(await click('.fb-sale'))) return false; await step(0.3); return true }, null, (s) => s.key === 'sale:yes')
      // The bar is the same from every view: it is gone for from the first.
      for (const [name, view] of views.slice(0, 4)) await all(`nothing in the hand, ${name}`, async () => { await view(); return true }, null, (s) => s.where !== 'bar' || name === views[0]![0])
      if (isle) await all('from over the whole island', async () => { await page.evaluate(() => (window as Hooked).__areas!.look({ ...(window as Hooked).__areas!.view(), half: 620 })); await step(0.4); return true }, null, (s) => s.where !== 'bar')
    } else if (part === 'trays') {
      const shows = new Map<string, string>()
      // In the zoo the houses are one leaf, and the animals one.
      for (const t of SIGNS.filter(([, leaf]) => where === 'isles' || (leaf !== 'net' && leaf !== 'range'))) {
        const view = some[0]![1]
        await all(`the tray ${t[1]}`, async () => { await view(); return tray(t) }, null, (s) => s.where === 'tile' || s.key.startsWith('page|b=page'))
        // Each sign has its own row: what stands under one is not under another, but for the path and the tunnel, which the Garden has as well on purpose.
        await clear(); await view(); if (!(await tray(t))) continue
        const { rows: lie } = await stands(), twice = [...shows].filter(([of]) => !of.startsWith(t[0])).flatMap(([of, had]) => { const both = lie.split('; ').filter((x) => x.length > 3 && !/:(Path|Tunnel)\b/.test(x.replace(/^house/, '')) && had.split('; ').includes(x)); return both.length ? [`${both.length} things of it lie under ${of.split(' ')[0]} as well: ${both.slice(0, 3).join(', ')}`] : [] })
        rows.push({ game, part, scene: 'the signs of the bar', where: 'bar', what: `${t[0]}, ${t[1]}`, from: '', list: twice.length ? 'deed' : '', says: twice.join(' / ') })
        shows.set(t.join(' '), lie)
      }
    } else if (part === 'hand') for (const [name, view] of some) await inHand(name, view, SIGNS.filter(([, leaf]) => where === 'isles' || (leaf !== 'net' && leaf !== 'range')))
    else if (part === 'sides' && isle) {
      // Two zones side by side, with what is held for the one, and the other on the way to its card.
      const next = zones.flatMap((a) => zones.filter((b) => a !== b).map((b) => { const p = areaSpec(a.id), q = areaSpec(b.id); return { a: a.id, b: b.id, m: Math.hypot(p.x - q.x, p.z - q.z) } })).sort((x, y) => x.m - y.m).filter(({ m }) => m < 900)
      for (const { a, b } of (every ? next : share(next)).slice(0, 4)) await inHand(`${a} beside ${b}`, async () => { await at(a, near ? 230 : HIGH, b); await step(0.3) }, [SIGNS[1], SIGNS[0]])
    } else if (part === 'rides') await track()
    else {
      const BOOKS = ['book:inbox', 'book:goals', 'book:money', 'book:guests', 'do:threat'] as const
      for (const b of BOOKS) await all(`the window ${b}`, async () => { await (some[0]?.[1] ?? (async () => {}))(); return (await click(`.b-bar [data-b="${b}"]:not(.on)`)) && (await step(0.5), true) }, null, (s) => s.where === 'window' || s.where === 'painted')
      // The cards of what stands there: an animal, each kind of house, a hotel.
      for (const a of isle ? share(zones).slice(0, 4) : []) for (const what of [...a.site.pens.slice(0, 1).map((p) => `the card of ${p.name}`), ...a.resorts.slice(0, 1).map(() => `the card of a hotel in ${a.id}`)]) await all(what, async () => { await cardAt(a.id, what); return true }, null, (s) => s.where === 'window' || s.where === 'painted')
      if (!isle) for (const p of share((await parkOf(page)).pens).slice(0, 4)) await all(`the card of ${p.name}`, async () => { await click(`.fb-name[data-pen="${p.id}"]`); await step(0.4); return true }, null, (s) => s.where === 'window' || s.where === 'painted')
    }
  } finally { await opened.close() }
  return rows

  /** The card of an animal or a hotel of a zone, opened by a press on the ground it stands on. */
  async function cardAt(id: HeartId, what: string): Promise<void> {
    const a = zones.find((z) => z.id === id)!, hotel = what.includes('hotel'), corner = hotel ? a.resorts[0]!.corner : a.site.pens[0]!.corner, s = areaSpec(id), x = s.x + ((corner % 30) + 1.5) * M, z = s.z + (Math.floor(corner / 30) + 1.5) * M
    await page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [id, { x, z, half: 130 }] as const); await step(0.3)
    const p = await page.evaluate(([px, pz]) => (window as Hooked).__areas!.pageOf(px!, pz!), [x, z]); await page.mouse.move(p.x, p.y); await step(0.1); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.5)
  }
  /** A coaster half laid, taken up again: over its rings to "Finish the track", to the answer, and to another thing. */
  async function track(): Promise<void> {
    await page.evaluate(() => { const r = (window as Hooked).__run!.run() as { park: FbPark; coaster?: number }; r.park = { ...r.park, round: Math.max(r.park.round, 3) } as FbPark; r.coaster ??= 1 })
    await keep(page)
    const park = { ...(await parkOf(page)), cashM: 900 }, lay = Array.from({ length: 6 }, (_, i) => goodCoaster(park, createRng(n + 7 * i), 45, 30)).find((a) => a?.type === 'coaster' && a.do === 'lay' && act(park, a).ok)
    if (lay?.type !== 'coaster' || lay.do !== 'lay') { rows.push({ game, part, scene: 'a coaster', where: 'hand', what: 'out of time', from: '', list: '', says: 'no coaster finds room in it' }); return }
    t0 = performance.now()
    // The hook counts from the middle of his pens.
    const pens = [...park.kind.keys()].filter((c) => park.kind[c] === KIND.pen), mid = (of: (c: number) => number): number => pens.reduce((m, c) => m + of(c), 0) / Math.max(1, pens.length)
    const before = lay.track.slice(0, Math.max(2, Math.floor(lay.track.length * (n % 2 ? 0.6 : 0.4)))), rings_ = headsFor(park, { ...NO_COASTER, station: lay.station, before, wish: before.at(-1)!.up }).map((r) => r.cell), mean = (of: (c: number) => number): number => rings_.reduce((m, c) => m + of(c), 0) / Math.max(1, rings_.length), end = rings_.reduce((a, c) => (Math.hypot((c % 30) - mean((q) => q % 30), Math.floor(c / 30) - mean((q) => Math.floor(q / 30))) < Math.hypot((a % 30) - mean((q) => q % 30), Math.floor(a / 30) - mean((q) => Math.floor(q / 30))) ? c : a), rings_[0] ?? before.at(-1)!.cell), where_ = (c: number): Promise<{ x: number; y: number } | null> => page.evaluate((q) => (window as Hooked).__run!.screenAt(q), c)
    const taken = async (): Promise<boolean> => {
      // The rings about its end low in the window: from its rings he comes to the tray with no ground between.
      await over(((end % 30) - mid((c) => c % 30)) * M, (Math.floor(end / 30) - mid((c) => Math.floor(c / 30))) * M, 150)
      const e = await where_(end)
      if (e) { await page.mouse.move(size.width / 2, size.height * 0.3); await page.mouse.down(); await page.mouse.move(size.width / 2 + (size.width / 2 - e.x) / 2, size.height * 0.3 + (size.height - 240 - e.y) / 2); await page.mouse.move(size.width / 2 + size.width / 2 - e.x, size.height * 0.3 + size.height - 240 - e.y); await step(0.1); await page.mouse.up(); await step(0.3) }
      await page.evaluate((chalk) => { const r = (window as Hooked).__run!.run() as { park: object }; r.park = { ...r.park, chalk } }, { station: lay.station, before, after: [] }); await step(0.3)
      if (!(await tray(SIGNS[4])) || !(await click('[data-id="coaster:lay"]'))) return false
      // From its rings, the lowest first, as he does who looks where it may go.
      const all = await Promise.all(rings_.map((c) => where_(c)))
      froms = all.flatMap((p) => (p && p.y < size.height - 180 && p.y > 40 && p.x > 20 && p.x < size.width - 20 ? [[p.x, p.y] as const] : [])).sort((a, b) => b[1] - a[1]).slice(0, 12)
      if (args.includes('--tell')) console.error(`rings ${JSON.stringify(all.map((p) => p && [Math.round(p.x), Math.round(p.y)]))}, the end ${JSON.stringify(await where_(end))}`)
      return froms.length > 0
    }
    await all('a track half laid in the hand', taken, 'coaster', (s) => s.where === 'hand' || s.where === 'sign' || s.key.includes('co-') || (s.where === 'tile' && s.key.includes('shelf')))
    await all('the coaster asks', async () => (await taken()) && (await click('[data-action="co-home"]')) && (await step(0.5), true), 'coaster', (s) => s.where === 'hand' || (s.where === 'tile' && s.key.includes('shelf')))
  }
}

// ---------------------------------------------------------------- all of them

if (args.includes('--one')) {
  const [game, part, n] = rest as [string, string, string], rows = await ask(game, kind === 'games' ? game : null, part, Number(n))
  process.stdout.write(`\n@@${JSON.stringify(rows)}\n`, () => process.exit(0))
} else {
  const numbers = kind === 'games' ? rest : rest.flatMap((r) => r.split(',')).flatMap((r) => { const [a, b = a] = r.split('-').map(Number) as [number, number?]; return Array.from({ length: b! - a + 1 }, (_, i) => String(a + i)) }), only = flag('only', '').split(',').filter(Boolean)
  const waiting = numbers.flatMap((g, i) => (kind === 'games' ? PARTS[keptGame(g).where] : PARTS[kind as 'zoos' | 'isles']).filter((p) => !only.length || only.includes(p)).map((p) => [g, p, kind === 'games' ? i + 1 : Number(g)] as const)), rows: Row[] = [], broke: string[] = [], t0 = performance.now()
  // Each number is played once, and kept, before its parts are asked beside each other.
  const first = kind === 'games' ? [] : waiting.filter(([g], i) => waiting.findIndex((w) => w[0] === g) === i), after = waiting.filter((w) => !first.includes(w))
  const one = ([g, part, n]: (typeof waiting)[number]): Promise<void> => new Promise((done) => {
    const child = spawn(process.execPath, [import.meta.filename, kind, g, part, String(n), '--one', `--dist=${dist}`, `--kept=${kept}`, ...args.filter((a) => /^--(every|days|hold|seconds|scene)/.test(a))], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    child.stdout.on('data', (d: Buffer) => (out += String(d))); child.stderr.on('data', (d: Buffer) => (err += String(d)))
    child.on('close', () => { const line = out.split('\n').find((l) => l.startsWith('@@')); if (line) rows.push(...(JSON.parse(line.slice(2)) as Row[])); else broke.push(`${g} ${part}: ${err.split('\n').slice(0, 5).join(' / ').slice(0, 500)}`); if (flag('json', '')) writeFileSync(flag('json', ''), JSON.stringify(rows)); done() })
  })
  for (const queue of [first, after]) await Promise.all(Array.from({ length: Number(flag('jobs', '4')) }, async () => { for (let w = queue.shift(); w; w = queue.shift()) await one(w) }))
  const LISTS = [['moved', 'moved or gone'], ['words', 'other words'], ['deed', 'other deed']] as const, WHERE: readonly (readonly [Where, string])[] = [['hand', 'beside the hand'], ['sign', 'signs on the ground'], ['tile', 'tiles'], ['bar', 'the bar'], ['board', 'boards'], ['window', 'windows and cards'], ['painted', 'painted like a key']], went = rows.filter((r) => r.what !== 'out of time')
  console.log(`${kind} ${rest.join(' ')}${flag('days', '') ? ` at ${flag('days', '')}` : ''}: ${went.length} ways in ${((performance.now() - t0) / 60_000).toFixed(1)} minutes\n${'what was gone for'.padEnd(24)}${'ways'.padStart(7)}${LISTS.map(([, l]) => l.padStart(15)).join('')}`)
  for (const [w, name] of [...WHERE, ['', 'all'] as const]) { const of = went.filter((r) => !w || r.where === w), ways = of.filter((r, i) => i === 0 || !(of[i - 1]!.what === r.what && of[i - 1]!.from === r.from && of[i - 1]!.scene === r.scene)); if (of.length) console.log(`${name.padEnd(24)}${String(ways.length).padStart(7)}${LISTS.map(([l]) => String(of.filter((r) => r.list === l).length).padStart(15)).join('')}`) }
  if (args.includes('--list')) for (const [l, title] of LISTS) { console.log(`\n${title}`); const by = new Map<string, Row[]>(); for (const r of went.filter((x) => x.list === l)) { const k = `${r.game} | ${r.scene} | ${r.what}`; by.set(k, [...(by.get(k) ?? []), r]) } for (const [k, all] of by) console.log(`  ${all.length} x ${k.replace(/^.*games\//, '')}: ${all[0]!.says} (from ${all[0]!.from})`) }
  for (const r of rows.filter((x) => x.what === 'out of time')) console.log(`OUT OF TIME ${r.game} ${r.part}, ${r.scene}: ${r.says}`)
  for (const b of broke) console.log(`BROKE OFF ${b}`)
  if (broke.length) process.exitCode = 1
}
