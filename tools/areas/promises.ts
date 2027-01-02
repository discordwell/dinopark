/**
 * Three questions the page is asked of everything at once, on scripted zoos and islands (2026-12-30: ten people did the same fifteen jobs, and each place that was mended was made up for by another):
 *   node tools/areas/promises.ts all OUT [--zoos=1-12] [--isles=1-12] [--at=3] [--only=press,why,laid]     builds the page first (DRIVE_NO_BUILD=1: takes the dist/ that is there); every game a process, `at` at once
 *   node tools/areas/promises.ts table OUT          the tables of what lies there, in Markdown
 *   node tools/areas/promises.ts press|why|laid zoo|isle SEED     one game, about a minute
 * press  What does a press do that promises something? Every line the bar can say (src/game/bar/newsLines.ts), those it says by itself in the next months, and every button of every window, card and tray: which of them carries
 *        an arrow or is a button, and changes nothing on the page. A line is pressed with nothing open and with the inbox open.
 * why    Whatever is less than it could be, at which of its signs is no reason told? Of an animal with fewer stars than can be had, or hungry: its card, its tab "Pen", its stars on the card, its sign in the park, its row in the Guests
 *        window. Of a house with empty rooms: its card. Of everything grey: what the pointer says of it.
 * laid   One of each thing that can be laid is laid with the mouse, a third of them in each game (--every: all; --things=hedge,trail: those; --tell: each press), a tower, a field, a gondola and a coaster, which want a place of their own or several presses, where the rules would have them (`byRules`): how many pictures after the click most of its ground is bare, with neither the plan from his hand nor the thing on it, and when the thing itself stands. --keep=DIR keeps the pictures.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { runnerImport } from 'vite'
import { readIsle } from '../../src/core/areas/reading.ts'
import { tryAct } from '../../src/core/areas/acts.ts'
import { rideGates, rideOn } from '../../src/core/areas/ride.ts'
import { LENT_M, lent } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { RIDE, areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { ROSTER } from '../../src/core/data/risk.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { comesHome } from '../../src/core/frontback/coasterWay.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { stationSpots } from '../../src/core/frontback/lineAct.ts'
import { H, N, TURNS, W, cheb, endsOf, penEnds, sideOf, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { TOWER } from '../../src/core/data/frontBack.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'
import { animalName } from '../../src/core/view/fbWords.ts'
import { mostStars } from '../../src/core/view/whyGuests.ts'
import type { newsLines as Said } from '../../src/game/bar/newsLines.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { stepFor } from '../../src/gfx/rigs/iso.ts'
import { driveBuild, stillPage } from '../drive.ts'

type Hooked = Window & { __areas?: AreasHooks; __run?: RunHooks }
type Game = 'zoo' | 'isle'
type Ask = 'press' | 'why' | 'laid'
/** One thing asked: `ok`: it does what it promises; `n`: pictures with nothing of it, of the third question; `ms`, `stood`: the same in milliseconds, and pictures till it stands. */
interface Row { readonly ask: Ask; readonly game: Game; readonly seed: number; readonly what: string; readonly at: string; readonly ok: boolean; readonly says: string; readonly n?: number; readonly ms?: number; readonly stood?: number }

const M = 24, args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const [first = 'all', second = '', third = '1'] = args.filter((a) => !a.startsWith('--'))
const range = (t: string): number[] => { const [a, b] = t.split('-').map(Number) as [number, number?]; return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i) }

// ---------------------------------------------------------------- one game
async function one(ask: Ask, game: Game, seed: number): Promise<void> {
  const row = (what: string, at: string, ok: boolean, says = '', more: Pick<Row, 'n' | 'ms' | 'stood'> = {}): void => console.log(`ROW ${JSON.stringify({ ask, game, seed, what, at, ok, says: says.slice(0, 160), ...more } satisfies Row)}`)
  await driveBuild(400, async (from, url) => {
    // The page as large as a player's and drawn coarsely: a picture of the ground takes a machine without a graphics card longer than everything else, and only the third question looks at any.
    const page = await from.context().browser()!.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: ask === 'laid' ? 0.5 : 0.2 }), t0 = Date.now()
    page.setDefaultTimeout(60_000)
    // The words need no picture; only the third question looks at any.
    await page.addInitScript(stillPage, ask !== 'laid')
    page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
    await page.goto(url(game === 'isle' ? `index.html?areas=1&headless=1&seed=${seed}&days=${flag('days', '11')}` : `index.html?day=1&played=careful&headless=1&escape=none&seed=${seed}&days=${flag('days', String(seed % 3 === 1 ? 1 : 3 + (seed % 6)))}`))
    await page.waitForFunction(() => ((window as Hooked).__areas ?? (window as Hooked).__run) !== undefined)
    await page.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important;scroll-behavior:auto!important}' })
    const on = onPage(page)
    await on.step(1)
    await page.evaluate(() => { const g = (window as Hooked).__areas; if (g?.run().escape) g.answer() })
    await page.keyboard.press('Space')
    await on.step(0.3)
    console.log(`open after ${Date.now() - t0} ms`)
    if (ask === 'press') await pressed(page, on, game, row)
    else if (ask === 'why') await reasons(page, on, game, row)
    else await laid(page, on, game, row)
  })
}
type Tell = (what: string, at: string, ok: boolean, says?: string, more?: Pick<Row, 'n' | 'ms' | 'stood'>) => void
type On = ReturnType<typeof onPage>

/** What a person does on the page, and what stands there. */
function onPage(page: Page) {
  const step = (s: number): Promise<void> => page.evaluate((n) => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; for (let left = n; left > 0.001;) { const d = Math.min(left, 0.1); g.step(d); left -= d } }, s)
  const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => (e.innerText ?? '').trim().replace(/\s+/g, ' ')).join(' || ').slice(0, 600), q)
  const boxOf = (sel: string, nth = 0): Promise<{ x: number; y: number } | null> => page.evaluate(([s, n]) => {
    const e = [...document.querySelectorAll<HTMLElement>(s as string)].filter((o) => o.getBoundingClientRect().width > 0)[n as number]
    e?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const b = e?.getBoundingClientRect()
    return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null
  }, [sel, nth] as const)
  const over = async (p: { x: number; y: number }): Promise<void> => { await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.1) }
  const click = async (p: { x: number; y: number }): Promise<void> => { await over(p); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.05) }
  const press = async (sel: string, nth = 0): Promise<boolean> => { const at = await boxOf(sel, nth); if (at) await click(at); return at !== null }
  /** Everything put down and shut; with nothing open Escape would open the menu. */
  const bare = async (): Promise<void> => {
    // While one is out nothing leads anywhere, and that is meant.
    await page.evaluate(() => { const g = (window as Hooked).__areas; if (g?.run().escape) g.answer() })
    for (let n = 0; n < 6; n++) {
      const open = await page.evaluate(() => { const seen = (s: string): boolean => [...document.querySelectorAll<HTMLElement>(s)].some((e) => e.getBoundingClientRect().width > 0); return seen('.b-win,[data-win],.b-tray,.fb-pal,.ar .tools,.tile.on,.dp-tile.on,.ar .tip,.run-hand,.land-card,[role="dialog"]') })
      if (!open) return
      await page.keyboard.press('Escape')
      await step(0.1)
    }
  }
  /** All one sees change by a press, but for the line itself, the date and the money: the words, what is open, what is lit, what is in the hand, and where the view is. */
  const looks = (): Promise<string> => page.evaluate(() => {
    const w = window as Hooked, r1 = (n: number): number => Math.round(n), v = w.__areas ? w.__areas.view() : w.__run!.viewNow(), seen = [...document.querySelectorAll<HTMLElement>('.overlay *, body > div *')].filter((e) => e.childElementCount === 0 && !e.closest('.b-news,.b-date,.b-purse,.b-tip,.float,.fb-float') && e.getBoundingClientRect().width > 0)
    const lit = [...document.querySelectorAll<HTMLElement>('.on,.sure,.wanted,[aria-expanded="true"]')].filter((e) => e.getBoundingClientRect().width > 0 && !e.closest('.b-news')).map((e) => `${e.className}${e.dataset.b ?? e.dataset.v ?? e.dataset.id ?? ''}`)
    const fields = [...document.querySelectorAll<HTMLInputElement>('input')].map((i) => i.value)
    return JSON.stringify([r1(v.x), r1(v.z), r1(v.half), document.body.dataset.sign, document.body.dataset.page, seen.map((e) => e.textContent).join('|'), lit.join('|'), fields.join('|'), w.__areas ? [w.__areas.acts().length, w.__areas.isle().cashM.toFixed(2), JSON.stringify(w.__areas.zones())] : [w.__run!.log().entries.length, w.__run!.run().park.cashM.toFixed(2)]])
  })
  const isle = async (): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify((window as Hooked).__areas!.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), typed) as Isle
  const park = async (): Promise<FbPark> => JSON.parse(await page.evaluate(() => JSON.stringify((window as Hooked).__run!.run().park, (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), typed) as FbPark
  return { step, words, boxOf, over, click, press, bare, looks, isle, park }
}
const typed = (_: string, v: { readonly $?: string; readonly cells?: number[] } | null): unknown => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells) : v)

// ---------------------------------------------------------------- a: what a press does
/** One of each: names, sums and places left out of a button's own word. */
const alike = (t: string): string => t.replace(/[a-z]+\d@\d+,\d+/gi, 'zone').replace(/\d+(\.\d+)?/g, '#').replace(/"(name|key)":"[^"]*"/g, '')

/** A line that tells him to build, buy or put something. */
const ASKS = /\b(build|buy|put|plant) (a|an|the|trees|another|more)\b|would bring more/i

async function pressed(page: Page, on: On, game: Game, tell: Tell): Promise<void> {
  const { step, press, bare, looks, boxOf, over } = on, done = new Set<string>()
  const goes = (): Promise<{ readonly says: string; readonly goes: boolean }> => page.evaluate(() => { const b = document.querySelector<HTMLElement>('.b-news button[data-b="news"]'); return { says: b?.innerText.trim().replace(/\s+/g, ' ') ?? '', goes: b?.classList.contains('goes') === true } })
  // Whoever is breaking out has the line to himself: on every island of month 11 the tool had pressed that one 38 times, and none of the others. They get their fence, and else are waited for.
  const quiet = async (): Promise<void> => {
    for (let n = 0; n < 30 && /breaking out/.test((await goes()).says); n++) {
      await page.evaluate((first) => {
        const g = (window as Hooked).__areas
        if (!g) return (window as Hooked).__run!.skip(100)
        if (g.run().escape) g.answer()
        else if (first) for (const a of g.isle().areas) for (const p of a.site.pens) { if (p.fence !== 'electric') g.act({ do: 'site', area: a.id, action: { type: 'fence', id: p.id, fence: 'electric' } }) }
        else g.skip(100)
      }, n === 0)
      await step(0.1)
    }
  }
  /** The line that is up now, pressed with nothing open and with the inbox open. */
  const line = async (from: string, again: () => Promise<void>): Promise<void> => {
    for (const open of ['nothing', 'the inbox'] as const) {
      interface Is { readonly says: string; readonly arrow: boolean; readonly does: boolean; /** Of a line that tells him to build a thing: it lies before him. */ readonly there: boolean | null }
      const once_ = async (): Promise<Is | null> => {
        await bare(); await quiet(); await again()
        if (open === 'the inbox') { await press('.b-bar [data-b="book:inbox"]'); await again() }
        // A press as the line comes meets a button that is just being drawn anew.
        await step(0.4)
        const { says, goes: arrow } = await goes()
        if (!says || !arrow) return says ? { says, arrow, does: true, there: null } : null
        const was = await looks(), on_ = await boxOf('.b-news button[data-b="news"]')
        if (!on_) return null
        await over(on_)
        // Another line came meanwhile, of itself.
        if ((await goes()).says !== says) return null
        await page.mouse.down(); await step(0.05); await page.mouse.up()
        await step(1.2)
        // The inbox shut, and nothing else, is no answer.
        await page.evaluate(() => document.querySelector<HTMLElement>('.b-bar [data-b="book:inbox"].on')?.click()); await step(0.1)
        const is = await looks()
        // The map may have stood there already, or moved with its tray still shut: whoever is told to build a thing wants it before him. A tower's button is on the animal's card, and so is what goes between, laid whole there at one press; a loan lies in Money's window.
        const there = ASKS.test(says) && !/under Money/.test(says) ? await page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(q)].some((e) => e.getBoundingClientRect().width > 0), `.b-tray,.fb-pal,.ar .tools${/viewing tower|between/.test(says) ? ',.run-animal' : ''}`) : null
        if (open === 'the inbox') { await bare(); await again() }
        return { says, arrow, does: is !== was && !(open === 'the inbox' && is === (await looks())), there }
      }
      const first_ = await once_(), it = first_?.does && first_.there !== false ? first_ : (await once_()) ?? first_
      if (!it) return
      if (!it.arrow) { if (open === 'nothing') tell(`line, ${from}`, 'no arrow', true, it.says); return }
      if (it.there !== null) tell('line that asks for a thing', `with ${open} open`, it.there, it.says)
      tell(`line, ${from}`, `with ${open} open`, it.does, it.says)
    }
  }
  const names = game === 'isle' ? (await on.isle()).areas.flatMap((a) => a.site.pens.map((p) => p.name)) : (await on.park()).pens.map((p) => p.name), [NAME = 'Max', SECOND = NAME] = names
  /** Two pictures: the island's bar has it with the second. */
  const say = (text: string) => async (): Promise<void> => { await page.evaluate((t) => { const w = window as Hooked; (w.__areas ?? w.__run)!.said(t) }, text); await step(0.2) }
  if (args.includes('--lines') || !args.includes('--buttons')) {
    // By vite: the words come with the page's pictures, which node alone does not read.
    const { newsLines } = (await runnerImport<{ readonly newsLines: typeof Said }>('./src/game/bar/newsLines.ts')).module
    const lines = Object.entries(newsLines({ NAME, SECOND, MAN: ROSTER[0]!, KIND: animalName('triceratops').toLowerCase(), SPECIES: 'triceratops' })).flatMap(([t, of]) => of.flatMap((l) => (l ? [[t, l] as const] : [])))
    // A twelfth of them in each game: together the games of a table say all of them.
    const mine = lines.filter((_, i) => flag('lines', '') === 'all' || i % 12 === Number(third) % 12)
    for (const [t, l] of mine) await line(t, say(l))
    // And what is said by itself, a week at a time.
    for (let n = 0; n < 24; n++) {
      await bare()
      await page.evaluate(() => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; g.skip(120); if (w.__areas?.run().escape) w.__areas.answer() }); await step(0.2)
      const { says, goes: arrow } = await goes()
      if (!says || !arrow || done.has(alike(says))) continue
      done.add(alike(says))
      await line('said by itself', async () => {})
    }
  }
  if (args.includes('--lines')) return
  /** Every button within `win`, one of each, each pressed as the window has just been opened. */
  const buttons = async (what: string, open: () => Promise<void>, win: string, most = 14): Promise<void> => {
    await bare(); await open()
    const all = await page.evaluate((w) => [...document.querySelectorAll<HTMLElement>(w)].filter((e) => e.getBoundingClientRect().width > 0).flatMap((e) => [...e.querySelectorAll<HTMLElement>('button,[data-do],[data-b]')]).filter((b) => b.getBoundingClientRect().width > 0 && !(b as HTMLButtonElement).disabled && b.getAttribute('aria-disabled') !== 'true' && b.dataset.needs === undefined && b.dataset.no === undefined && !b.classList.contains('on')).map((b) => ({ key: JSON.stringify({ ...b.dataset, html: undefined, tip: undefined }), says: b.innerText.trim().replace(/\s+/g, ' ') || b.getAttribute('aria-label') || '' })), win)
    const kinds = all.map((b, i) => ({ ...b, i })).filter((b) => { const k = `${what}|${alike(b.key)}`; if (done.has(k)) return false; done.add(k); return true }).slice(0, most)
    for (const b of kinds) {
      // Pressed a second time, as he would, before it is said that it does nothing: a list may have moved under the first.
      const presses = async (): Promise<boolean | null> => {
        await bare(); await open()
        const was = await looks(), at = await page.evaluate(([w, key]) => { const b_ = [...document.querySelectorAll<HTMLElement>(w!)].filter((e) => e.getBoundingClientRect().width > 0).flatMap((e) => [...e.querySelectorAll<HTMLElement>('button,[data-do],[data-b]')]).find((x) => JSON.stringify({ ...x.dataset, html: undefined, tip: undefined }) === key); b_?.scrollIntoView({ block: 'center', inline: 'center' }); const r = b_?.getBoundingClientRect(); return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }, [win, b.key] as const)
        if (!at) return null
        await on.click(at); await step(1)
        return (await looks()) !== was || b.key.includes('"article"')
      }
      const does = (await presses()) ?? undefined
      if (does === undefined) continue
      tell(what, alike(b.key).slice(0, 90), does || (await presses()) !== false, b.says)
      // Another month, or a game that is over: nothing after it is the same.
      await page.evaluate(() => { for (const c of document.querySelectorAll<HTMLElement>('.hb-close,[data-close]')) c.click() })
    }
  }
  for (const book of ['inbox', 'goals', 'money', 'guests']) await buttons(`window ${book}`, async () => { await press(`.b-bar [data-b="book:${book}"]:not(.on)`); await step(0.2) }, '.b-win')
  await buttons('window threat', async () => { await press('.b-shield:not(.none)'); await step(0.2) }, '[data-win]:not([hidden])')
  for (const sign of ['land', 'animals', 'houses', 'rides', 'garden', 'evenings']) await buttons(`tray ${sign}`, async () => { await press(`.b-sign[data-sign="${sign}"]:not(.on)`); await step(0.2) }, '.b-tray,.b-pages,.fb-pal,.ar .tools', 5)
  // A card of his: the animal with the fewest stars, and one house of each kind.
  for (const { what, open } of await cards(page, on, game)) await buttons(`card ${what}`, open, '.run-animal,.ar .card,.fb-card,.run-place', 12)
}

/** The cards of his things: each with how it is opened. */
async function cards(page: Page, on: On, game: Game): Promise<readonly { readonly what: string; readonly open: () => Promise<void> }[]> {
  const pen = async (): Promise<void> => { await on.press('.b-bar [data-b="book:guests"]:not(.on)'); await on.step(0.2); await on.press('.b-pen'); await on.step(1.3) }
  if (game === 'zoo') return [{ what: 'animal', open: pen }]
  const isle = await on.isle(), houses = isle.areas.flatMap((a) => [...a.resorts.slice(0, 1).map((h) => ({ what: 'hotel', area: a.id, corner: h.corner, side: 2 })), ...a.site.buildings.filter((b) => b.kind !== 'visitorCenter').slice(0, 1).map((b) => ({ what: b.kind, area: a.id, corner: b.corner, side: 2 }))]), once = new Set<string>()
  return [{ what: 'animal', open: pen }, ...houses.filter((h) => !once.has(h.what) && once.add(h.what)).map((h) => ({ what: h.what, open: async (): Promise<void> => { await at(page, on, h.area, h.corner, h.side); await on.step(0.4) } }))]
}
/** The view over a thing of a zone, and a click on its middle. */
async function at(page: Page, on: On, area: HeartId, corner: number, side: number, click = true): Promise<{ x: number; y: number }> {
  const s = areaSpec(area), p = { x: s.x + (xOf(corner) + side / 2) * M, z: s.z + (yOf(corner) + side / 2) * M }
  await page.evaluate(([id, x, z]) => { const g = (window as Hooked).__areas!; g.enter(id as HeartId); g.look({ x: x as number, z: z as number, half: 110 }) }, [area, p.x, p.z] as const)
  await on.step(0.3)
  const to = await page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [p.x, p.z])
  if (click) await on.click(to)
  return to
}

// ---------------------------------------------------------------- b: where the reason stands
/** What of an animal's reason must be read at a sign: a word of it, whatever sentence it stands in. */
const REASONS: Readonly<Record<string, RegExp>> = { bowl: /not fed|hungry|tunnel|keeper yard|feed/i, eye: /staff areas?/i, path: /path|walk/i, goal: /goal|yard|not fed/i }

async function reasons(page: Page, on: On, game: Game, tell: Tell): Promise<void> {
  const { step, words, press, bare, over, boxOf } = on, tip = async (): Promise<string> => `${await words('.b-tip')} ${await words('.ar .tip,.fb-tip,.run-says,.ar .says,.dp-tip,.over-tip')}`.trim()
  /** The pointer on something: all that comes up which was not there before, the news in the bar among it. */
  const told = async (p: { x: number; y: number } | null): Promise<string> => {
    if (!p) return ''
    await page.mouse.move(640, 5); await step(0.2)
    const all = (): Promise<string[]> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.overlay *, body > div *')].filter((e) => e.childElementCount === 0 && e.getBoundingClientRect().width > 0).map((e) => (e.innerText ?? '').trim()).filter(Boolean))
    const before = new Set(await all())
    await over(p); await step(0.4)
    return [...new Set([...(await all()).filter((t) => !before.has(t)), await tip()])].join(' ').replace(/\s+/g, ' ').trim()
  }
  interface Below { readonly name: string; readonly why: string; readonly stars: number; readonly to: string; readonly pen: number; readonly area: HeartId | null; readonly front: { readonly x: number; readonly z: number } }
  const less: Below[] = []
  if (game === 'isle') {
    const isle = await on.isle()
    for (const a of readIsle(isle).areas) for (const p of a.site.pens) if (p.stars < 3) less.push({ name: p.pen.name, why: !p.kept ? 'bowl' : p.lack ?? 'path', stars: p.stars, to: `pen|${p.pen.id}|${a.area.id}`, pen: p.pen.id, area: a.area.id, front: middle(p.pen, areaSpec(a.area.id)) })
  } else {
    const park = await on.park(), most = mostStars(park)
    for (const p of reading(park).pens) if (p.stars < 3) less.push({ name: p.pen.name, why: p.lack ?? (p.stars >= most ? 'goal' : 'path'), stars: p.stars, to: `${p.pen.id}`, pen: p.pen.id, area: null, front: middle(p.pen, { x: 0, z: 0 }) })
  }
  // Two of each reason.
  const by = new Map<string, Below[]>()
  for (const b of less) by.set(b.why, [...(by.get(b.why) ?? []), b])
  for (const [why, of] of by) for (const b of of.slice(0, 2)) {
    const says = (at_: string, text: string): void => tell(`animal, ${why}`, at_, REASONS[why]!.test(text), `${b.name}: ${text}`), row = `.b-win [data-b="to:${b.to}"]`
    await bare()
    await press('.b-bar [data-b="book:guests"]:not(.on)'); await step(0.2)
    says('its row in the Guests window', `${await words(row)} ${await told(await boxOf(`${row} .b-stars`))} ${await told(await boxOf(`${row} > i:last-child`))}`)
    await press(row); await step(1.4)
    says('its card', await words('.run-animal .paper'))
    says('the stars on its card', await told(await boxOf('.run-animal .b-stars')))
    await press('.run-animal .leaves [data-of="pen"]'); await step(0.2)
    says('its tab Pen', await words('.run-animal .paper'))
    await bare()
    const sign = await signOf(page, b.pen)
    if (sign) { says('the stars on its sign', await told({ x: sign.left + sign.width * 0.45, y: sign.top + sign.height * 0.78 })); says('the badge on its sign', await told({ x: sign.left + sign.width * 0.94, y: sign.top + sign.height * 0.5 })) }
  }
  if (game === 'isle') {
    const isle = await on.isle()
    for (const { area, resort, rooms, beds } of readIsle(isle).areas.flatMap((a) => a.resorts.map((h) => ({ area: a.area.id, resort: h.resort, rooms: h.rooms, beds: h.beds }))).filter((h) => h.rooms < h.beds).slice(0, 3)) {
      await bare(); await at(page, on, area, resort.corner, 2); await step(0.4)
      const text = await words('.ar .card')
      tell('empty rooms', 'its card', /too |far|guests|planes|staff|near|want/i.test(text), `${rooms} of ${beds}: ${text}`)
    }
  }
  // What is grey says why under the pointer, wherever it lies.
  for (const sign of ['land', 'animals', 'houses', 'rides', 'garden', 'evenings']) {
    await bare()
    const shut = await page.evaluate((s) => document.querySelector<HTMLElement>(`.b-sign[data-sign="${s}"]`)?.getAttribute('aria-disabled') === 'true', sign)
    if (shut) { const says = await told(await boxOf(`.b-sign[data-sign="${sign}"]`)); tell('grey sign', sign, /:|from|own/i.test(says), says); continue }
    await press(`.b-sign[data-sign="${sign}"]:not(.on)`); await step(0.2)
    const n = await page.evaluate(() => { let k = 0; for (const b of document.querySelectorAll<HTMLElement>('.b-tray button,.fb-pal button,.ar .tools button')) if (b.getBoundingClientRect().width > 0 && ((b as HTMLButtonElement).disabled || b.getAttribute('aria-disabled') === 'true' || b.classList.contains('off'))) b.dataset.grey = String(k++); return k })
    for (let k = 0; k < Math.min(n, 4); k++) { const own = await words(`[data-grey="${k}"]`), says = await told(await boxOf(`[data-grey="${k}"]`)); tell('grey tile', sign, says.length > 4 || /no room|\$/i.test(own), `${own}: ${says}`) }
  }
}
const middle = (p: Parameters<typeof penEnds>[0], s: { readonly x: number; readonly z: number }): { readonly x: number; readonly z: number } => ({ x: s.x + (xOf(p.corner) + sideOf(p) / 2) * M, z: s.z + (yOf(p.corner) + sideOf(p) / 2) * M })
const signOf = (page: Page, pen: number): Promise<{ left: number; top: number; width: number; height: number } | null> => page.evaluate((id) => {
  const g = (window as Hooked).__areas, dom = document.querySelector<HTMLElement>(`.fb-name[data-pen="${id}"]`)?.getBoundingClientRect(), s = g ? g.signs().find((x) => x.pen === id) : dom
  return s && s.width > 0 ? { left: s.left, top: s.top, width: s.width, height: s.height } : null
}, pen)

// ---------------------------------------------------------------- c: what one sees of a thing as it is laid
/** The pictures after a click that are looked at, by their number at thirty a second; those between are not drawn. */
/** Where the pointer lies meanwhile: over the bar, for at the window's edge it moves the zoo's map. */
const AWAY = [900, 776] as const
const LOOKED = [1, 3, 8, 20, 45]
async function laid(page: Page, on: On, game: Game, tell: Tell): Promise<void> {
  const { step, press, bare, words } = on, draws = (yes: boolean): Promise<void> => page.evaluate((y) => { (window as unknown as { __still: boolean }).__still = !y }, yes), reads = await (await page.context().browser()!.newContext()).newPage(), clock = Date.now
  /** Of the pixels in which the ground with the thing differs from the bare ground: the share of them that are still the bare ground's in each picture. */
  const shares = (bare_: string, stood: string, later: string, between: readonly string[]): Promise<readonly number[]> => reads.evaluate(async (all) => {
    const of = async (t: string): Promise<Uint8ClampedArray> => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${t}`)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d')!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data }
    const [a, b, c, ...more] = await Promise.all(all.map(of)), off = (p: Uint8ClampedArray, q: Uint8ClampedArray, k: number): number => Math.abs(p[k]! - q[k]!) + Math.abs(p[k + 1]! - q[k + 1]!) + Math.abs(p[k + 2]! - q[k + 2]!), at: number[] = []
    // Not where something moves: both pictures of the thing are the same there.
    for (let k = 0; k < a!.length; k += 4) if (off(a!, b!, k) > 40 && off(b!, c!, k) < 12) at.push(k)
    return [at.length, ...more.map((p) => at.filter((k) => off(p, a!, k) < 20).length / Math.max(1, at.length)), ...more.map((p) => at.filter((k) => off(p, b!, k) < 20).length / Math.max(1, at.length))]
  }, [bare_, stood, later, ...between])
  const count = (): Promise<string> => page.evaluate(() => { const w = window as Hooked; return w.__areas ? `${w.__areas.acts().length}|${w.__areas.isle().cashM.toFixed(3)}` : `${w.__run!.log().entries.length}` })
  const rich = (): Promise<void> => page.evaluate(() => { const w = window as Hooked; if (w.__areas) { const r = w.__areas.run() as unknown as { isle: Isle }; r.isle = { ...r.isle, cashM: 900 } } else { const r = w.__run!.run() as unknown as { park: FbPark }; r.park = { ...r.park, cashM: 900 } } })
  const zone = game === 'isle' ? (await on.isle()).areas.map((a) => ({ id: a.id, room: (a.site.squares?.length ?? 6) * 100 - a.site.pens.length * 16 })).sort((a, b) => b.room - a.room)[0]!.id : null
  const view = async (half: number, dx = 0, dz = 0): Promise<void> => {
    if (zone) await page.evaluate(([id, h, x, z]) => { const g = (window as Hooked).__areas!; g.enter(id as HeartId); g.look({ x: x as number, z: z as number, half: h as number }) }, [zone, half, ...(await middleOf(on, zone)).map((v, i) => v + [dx, dz][i]!)] as const)
    // There the map glides to it: pictures taken on the way had the ground itself moving under the thing.
    else { await page.evaluate(([x, z]) => (window as Hooked).__run!.look(x!, z!, 1), [dx, dz]); await step(2.5) }
    await step(0.4)
  }
  /** Places of the window clear of the bar and the trays, from its middle outward. */
  const spots = Array.from({ length: 77 }, (_, i) => ({ x: 200 + (i % 11) * 88, y: 110 + Math.floor(i / 11) * 78 })).sort((p, q) => Math.hypot(p.x - 640, p.y - 340) - Math.hypot(q.x - 640, q.y - 340))
  const shot = async (p: { x: number; y: number }, wide = 220): Promise<string> => { const high = wide * 0.8, x = Math.max(0, Math.min(1280 - wide, p.x - wide / 2)), y = Math.max(0, Math.min(740 - high, p.y - high / 2)); return (await page.screenshot({ type: 'png', clip: { x, y, width: wide, height: high } })).toString('base64') }
  /** The ground as it is with nothing in the hand and no tray open, both of which wash it. */
  const bareAt = async (p: { x: number; y: number }, wide = 220): Promise<string> => { await bare(); await page.mouse.move(...AWAY); await draws(true); await step(0.1); const is = await shot(p, wide); await draws(false); return is }
  /** What stands under `p` from the press that sets it down on; false: nothing was set down. `press_`: that press. */
  const watched = async (name: string, says: string, ground: string, p: { x: number; y: number }, press_: () => Promise<void>, wide = 220): Promise<boolean> => {
    const was = await count()
    await draws(true)
    await press_()
    const t0 = clock(), after: string[] = [], ms: number[] = [], laid_ = (await count()) !== was
    // What stays in the hand for the next one washes the ground it was laid on: put down, so that what is seen is the thing.
    await page.mouse.move(...AWAY); if (laid_) await page.keyboard.press('Escape')
    for (const [i, n] of LOOKED.entries()) {
      if (!laid_) break
      await page.evaluate((k) => { const w = window as Hooked; (w.__areas ?? w.__run)!.step(k / 30) }, n - (LOOKED[i - 1] ?? 0))
      after.push(await shot(p, wide)); ms.push(clock() - t0)
    }
    await draws(false)
    if (!after.length) return false
    await page.mouse.move(...AWAY); await bare(); await page.waitForTimeout(400); await step(1.5); await draws(true); await step(0.1)
    const stood = await shot(p, wide); await step(0.1)
    if (flag('keep', '')) { mkdirSync(flag('keep', ''), { recursive: true }); for (const [i, s] of [ground, ...after, stood].entries()) writeFileSync(join(flag('keep', ''), `${name.replace(/\W+/g, '-')}-${i === 0 ? 'bare' : i > after.length ? 'stood' : `at-${String(LOOKED[i - 1]).padStart(2, '0')}`}.png`), Buffer.from(s, 'base64')) }
    const [n, ...share] = await shares(ground, stood, await shot(p, wide), after), gone = share.slice(0, after.length), is = share.slice(after.length)
    await draws(false)
    if (n! < 60) { tell(name, 'too small to be asked', true, `${n} pixels`); return true }
    const blank = LOOKED.slice(0, after.length).filter((_, i) => gone[i]! > 0.5), stands = is.findIndex((s) => s > 0.6), last = blank.length ? LOOKED.indexOf(blank.at(-1)!) : -1
    tell(name, says.slice(0, 60), blank.length === 0, `bare ${gone.map((g) => Math.round(g * 100)).join(' ')}; stands ${is.map((g) => Math.round(g * 100)).join(' ')}`, { n: blank.at(-1) ?? 0, ms: last < 0 ? 0 : ms[last]!, stood: stands < 0 ? 99 : LOOKED[stands]! })
    return true
  }
  const tiles: { readonly sign: string; readonly leaf: string; readonly key: string; readonly name: string }[] = []
  for (const sign of ['animals', 'houses', 'rides', 'garden']) {
    await bare()
    if (!(await press(`.b-sign[data-sign="${sign}"]:not(.on):not([aria-disabled="true"])`))) continue
    await step(0.2)
    const leaves = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-pages button[data-b^="page:"]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.dataset.b!))
    for (const leaf of leaves.length ? leaves : ['']) {
      if (leaf) { await page.evaluate((l) => document.querySelector<HTMLElement>(`.b-pages [data-b="${l}"]:not(.on)`)?.click(), leaf); await step(0.2) }
      tiles.push(...(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.fb-pal button,.ar .tools button')].filter((b) => (b.dataset.a === 'hold' || b.dataset.action === 'hold' || b.dataset.action === 'shelf' || b.dataset.action === 'tower') && b.dataset.id !== 'take').map((b) => ({ key: JSON.stringify({ a: b.dataset.a, action: b.dataset.action, id: b.dataset.id, v: b.dataset.v }), name: b.querySelector('b')?.textContent ?? b.innerText.trim().split('\n')[0]! })))).map((t) => ({ ...t, sign, leaf })))
    }
  }
  // The riding trail, drawn as he draws it: from the red arch to a place, and on to the blue one.
  if (game === 'isle' && (flag('things', '') === '' || flag('things', '').includes('trail'))) for (const a of (await on.isle()).areas.filter((x) => rideGates(x) && !x.ride?.length).slice(0, 1)) {
    const g = rideGates(a)!, s = areaSpec(a.id), at_ = (c: number): Promise<{ x: number; y: number }> => page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [s.x + (xOf(c) + 0.5) * M, s.z + (yOf(c) + 0.5) * M])
    const way = Array.from({ length: 600 }, (_, c) => { const out = rideOn(a, [g.out], c), home = out?.length ? rideOn(a, [g.out, ...out], g.home) : null; return { c, all: home ? [g.out, ...out!, ...home] : [] } }).filter((w) => w.all.length >= RIDE.least + 4).sort((p, q) => p.all.length - q.all.length)[0]
    if (!way) continue
    await bare(); await rich(); await page.evaluate(([id, x, z]) => { const h = (window as Hooked).__areas!; h.enter(id as HeartId); h.look({ x: x as number, z: z as number, half: 170 }) }, [a.id, s.x + ((xOf(way.c) + xOf(g.home)) / 2) * M, s.z + ((yOf(way.c) + yOf(g.home)) / 2) * M] as const); await step(0.4)
    const mid = await at_(way.all[Math.floor(way.all.length / 2)]!), ground = await bareAt(mid, 640)
    await press('.b-sign[data-sign="rides"]:not(.on)'); await step(0.2)
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools [data-a="hold"]')].find((b) => b.dataset.v?.includes('loop'))?.click()); await step(0.3)
    await on.click(await at_(way.c)); await step(0.2)
    const home = await at_(g.home)
    if (!(await watched('Riding trail', `${way.all.length} squares`, ground, mid, async () => { await page.mouse.move(home.x - 3, home.y - 2); await page.mouse.move(home.x, home.y); await step(0.2); await page.mouse.down(); await page.evaluate(() => (window as Hooked).__areas!.step(1 / 30)); await page.mouse.up() }, 640))) tell('Riding trail', 'not laid', true, 'not laid')
  }
  // Of the animals two are enough, and what is laid in several presses is asked for by hand (tools/areas/hands.ts far, loop).
  let animals = 0
  await draws(false)
  const some = flag('things', '').toLowerCase().split(',').filter(Boolean), wanted = tiles.filter((t) => (t.sign !== 'animals' || t.leaf === 'page:range' || animals++ < 2) && (some.length === 0 || some.some((w) => t.name.toLowerCase().includes(w)))).filter((_, i) => some.length > 0 || args.includes('--every') || i % 3 === Number(third) % 3)
  for (const t of wanted) {
    await bare(); await rich(); await view(t.sign === 'garden' ? 90 : 170)
    let set = false, seenBare = ''
    for (const [vx, vz] of [[0, 0], [90, 60], [-90, -60], [120, -90]] as const) {
      if (set) break
      await bare(); await view(t.sign === 'garden' ? 90 : 170, vx, vz)
      const takes_ = async (): Promise<boolean> => {
        await press(`.b-sign[data-sign="${t.sign}"]:not(.on)`); await step(0.2)
        if (t.leaf) { await page.evaluate((l) => document.querySelector<HTMLElement>(`.b-pages [data-b="${l}"]:not(.on)`)?.click(), t.leaf); await step(0.2) }
        return page.evaluate((k) => { const b = [...document.querySelectorAll<HTMLElement>('.fb-pal button,.ar .tools button')].find((x) => JSON.stringify({ a: x.dataset.a, action: x.dataset.action, id: x.dataset.id, v: x.dataset.v }) === k); b?.click(); return b !== undefined }, t.key)
      }
      const rules = /tower|range|"id":"(coaster:)?lay"/.test(t.key) ? await byRules(page, on, zone, t.key, takes_, async (at, wide) => { seenBare = await bareAt(at, wide) }) : undefined
      if (rules !== undefined) {
        set = true
        if (rules === null || typeof rules === 'string') { tell(t.name, rules ?? 'the rules know no place for it here', true, 'not laid'); break }
        if (!(await watched(t.name, rules.says, seenBare, rules.p, rules.last, rules.wide))) tell(t.name, `the last press laid nothing: ${rules.says.slice(0, 80)}`, false, 'not laid')
        break
      }
      if (!(await takes_())) break
      await step(0.3)
      for (const p of spots.slice(0, 26)) {
        if (!(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y) instanceof HTMLCanvasElement, p))) continue
        await page.mouse.move(p.x, p.y); await step(0.15)
        const says = await words('.ar .tip,.run-hand,.fb-hand,.over-hand')
        // A click takes it where its price is told: a refusal has none, and a yard that costs a star says so in red and stands all the same.
        const takes = game === 'isle' && !t.key.includes('"shelf"') ? await page.evaluate(() => (window as Hooked).__areas!.zones().priceM !== null) : /\$\d|free/i.test(says)
        if (!takes) continue
        const down = async (): Promise<void> => { await page.mouse.move(p.x - 3, p.y - 2); await page.mouse.move(p.x, p.y); await step(0.15); await page.mouse.down(); await page.evaluate(() => { const w = window as Hooked; (w.__areas ?? w.__run)!.step(1 / 30) }); await page.mouse.up() }
        const ground = await bareAt(p)
        await takes_(); await step(0.2)
        if (!(await watched(t.name, says, ground, p, down))) { await takes_(); continue }
        set = true
        break
      }
    }
    if (!set) tell(t.name, 'no place found for it', true, 'not laid')
    await draws(false)
  }
}
/** What wants a place that few squares have, or more than one press: found by the rules, every press but the last one made with the mouse, and the last handed back to be watched. `bareAt`: the ground there, before anything is in the hand. Null: there is none here, or the page took one of the presses otherwise. */
async function byRules(page: Page, on: On, zone: HeartId | null, key: string, takes: () => Promise<boolean>, bareAt: (p: { x: number; y: number }, wide: number) => Promise<void>): Promise<{ readonly p: { x: number; y: number }; readonly last: () => Promise<void>; readonly says: string; readonly wide: number } | string | null> {
  const { step, over, press, words } = on, isle = zone ? await on.isle() : null, park: FbPark = { ...(isle && zone ? lent(areaOf(isle, zone)!) : await on.park()), cashM: 900 }, s = zone ? areaSpec(zone) : { x: 0, z: 0 }
  const does = (action: Action): Promise<boolean> => page.evaluate(([id, a]) => { const w = window as Hooked; return w.__areas ? w.__areas.act({ do: 'site', area: id as HeartId, action: a as Action }) : w.__run!.act(a as Action) }, [zone, action] as const)
  /** The ground about a square in the middle of the window, `half` metres of it up and down; the zoo's map glides there. */
  const view = async (c: number, half: number): Promise<void> => {
    if (zone) { await page.evaluate(([id, x, z, h]) => { const g = (window as Hooked).__areas!; g.enter(id as HeartId); g.look({ x: x as number, z: z as number, half: h as number }) }, [zone, s.x + (xOf(c) + 0.5) * M, s.z + (yOf(c) + 0.5) * M, half] as const); return step(0.4) }
    const near = stepFor(half)
    // It glides nearer, and never farther off: that he does with the wheel.
    await page.mouse.move(640, 300)
    for (let n = 0; n < 24 && (await page.evaluate(() => (window as Hooked).__run!.viewNow().half)) < half * 0.9; n++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(60); await step(0.3) }
    await page.evaluate((n) => (window as Hooked).__run!.look(0, 0, n), near); await step(2.5)
    await page.evaluate(([x, z, n]) => { const g = (window as Hooked).__run!, v = g.viewNow(); g.look(x! - v.x, z! - v.z, n!) }, [(xOf(c) + 0.5) * M, (yOf(c) + 0.5) * M, near] as const); await step(2.5)
  }
  const spot = (c: number): Promise<{ x: number; y: number }> => page.evaluate(([cell, x, z]) => { const w = window as Hooked; return w.__areas ? w.__areas.pageOf(x!, z!) : w.__run!.screenAt(cell!) ?? { x: -1, y: -1 } }, [c, s.x + (xOf(c) + 0.5) * M, s.z + (yOf(c) + 0.5) * M] as const)
  const hand = (): Promise<string> => words('.ar .tip,.run-hand,.fb-hand,.over-hand'), down = async (): Promise<void> => { await page.mouse.down(); await page.evaluate(() => { const w = window as Hooked; (w.__areas ?? w.__run)!.step(1 / 30) }); await page.mouse.up() }
  const button = (sel: string) => async (): Promise<void> => { const at = await on.boxOf(sel); if (at) { await page.mouse.move(at.x, at.y); await down() } }
  const middle = (cells: readonly number[]): number => Math.round(cells.reduce((n, c) => n + yOf(c), 0) / cells.length) * W + Math.round(cells.reduce((n, c) => n + xOf(c), 0) / cells.length)
  if (/tower/.test(key)) {
    // Three kinds with their platforms close together: those he has, or three more laid by the rules.
    const may = (p: FbPark): number | undefined => p.pens.find((q) => !q.tower && act(p, { type: 'tower', id: q.id }).ok)?.id, kinds = ['gallimimus', 'stegosaurus', 'triceratops'] as const, his = zone ? new Set(areaOf(isle!, zone)!.site.squares ?? [0, 1, 2, 3, 4, 5]) : null
    const cells = Array.from({ length: N }, (_, k) => (k * 151 + 47) % N).filter((c) => !his || his.has(Math.floor(yOf(c) / 10) * 3 + Math.floor(xOf(c) / 10)))
    const three = (p: FbPark, k: number, by: number | null, laid: readonly Action[]): readonly Action[] | null => {
      if (may(p) !== undefined) return laid
      if (k === kinds.length) return null
      let tried = 0
      for (const corner of cells) for (const turn of TURNS) {
        const species = kinds[k]!, { front } = endsOf(corner, sideOf({ species }), turn), a: Action = { type: 'pen', species, corner, turn, fence: 'wire' }
        if (tried > 6 || front < 0 || (by !== null && cheb(front, by) > TOWER.view[0])) continue
        const out = act(p, a)
        if (!out.ok) continue
        tried++
        const all = three({ ...out.park, cashM: 900 }, k + 1, by ?? front, [...laid, a])
        if (all) return all
      }
      return null
    }
    const laid = three(park, 0, null, [])
    if (!laid) return null
    for (const a of laid) await does(a)
    const now: FbPark = { ...(zone ? lent(areaOf(await on.isle(), zone)!) : await on.park()), cashM: 900 }, id = may(now), pen = now.pens.find((p) => p.id === id)
    if (!pen) return 'the three stand, and the rules know no tower there'
    const at = penEnds(pen).front
    await on.bare(); await view(at, 150); await bareAt(await spot(at), 220)
    if (!(await takes())) return 'its tile is gone'
    await step(0.3); await over(await spot(at)); await step(0.2)
    return { p: await spot(at), last: down, says: await hand(), wide: 220 }
  }
  if (/range/.test(key) && isle && zone) {
    const rich: Isle = { ...isle, cashM: LENT_M }, sizes = [[8, 6], [6, 8], [7, 5], [5, 7], [6, 5], [5, 6], [5, 5]] as const
    const rect = sizes.flatMap(([w, h]) => Array.from({ length: N }, (_, c) => c).filter((c) => xOf(c) + w <= W && yOf(c) + h <= H).map((from) => ({ from, to: from + (h - 1) * W + w - 1 }))).find((r) => tryAct(rich, { do: 'range', area: zone, range: null, ...r }).ok)
    if (!rect) return null
    const at = middle([rect.from, rect.to])
    await view(at, 170); await bareAt(await spot(at), 320)
    if (!(await takes())) return 'its tile is gone'
    const [p, q] = [await spot(rect.from), await spot(rect.to)]
    await step(0.3); await over(p); await page.mouse.down(); await step(0.1); await page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2); await step(0.2); await page.mouse.move(q.x, q.y); await step(0.4)
    return { p: await spot(at), last: () => page.mouse.up(), says: await hand(), wide: 320 }
  }
  if (/"id":"lay"/.test(key)) {
    const near = (posts: readonly { readonly what: string; readonly corner?: number; readonly cell?: number }[]): number[] => posts.map((p) => p.corner ?? p.cell!)
    const line = Array.from({ length: 10 }, (_, k) => goodLine(park, createRng(k + 1), 60, 0)).flatMap((l) => (l?.type === 'line' && l.do === 'lay' && !l.ring && l.posts.every((p) => p.what !== 'mouth') ? [l.posts] : [])).sort((p, q) => p.length - q.length)[0]
    if (!line) return null
    const cells = near(line)
    await view(middle(cells), 230); if (args.includes('--tell') && !zone) console.log(`posts ${cells.join()}, the view over ${middle(cells)}: ${JSON.stringify(await page.evaluate(() => (window as Hooked).__run!.viewNow()))}, ${JSON.stringify(await spot(middle(cells)))}`); await bareAt(await spot(cells.at(-1)!), 260)
    if (!(await takes())) return 'its tile is gone'
    await step(0.3)
    for (const [k, p] of line.entries()) {
      if (k > 0) { await press(`[data-action="next"][data-next="${p.what === 'station' ? 'station' : p.what === 'mast' && p.high ? 'high' : 'low'}"]`); await step(0.2) }
      await over(await spot(cells[k]!)); await step(0.2); await down(); await step(0.3)
      if (args.includes('--tell')) console.log(`post ${k + 1}, a ${p.what} on ${cells[k]!}, at ${JSON.stringify(await spot(cells[k]!))}: ${await hand()}`)
    }
    const says = await hand()
    await step(0.8)
    return (await on.boxOf('.run-ride [data-action="build"]')) ? { p: await spot(cells.at(-1)!), last: button('.run-ride [data-action="build"]'), says, wide: 260 } : `its plan is not whole: ${says}`
  }
  if (/"id":"coaster:lay"/.test(key)) {
    const room = (c: number): number => Array.from({ length: N }, (_, k) => k).filter((k) => park.kind[k] === 0 && Math.hypot(xOf(k) - xOf(c), yOf(k) - yOf(c)) < 9).length
    const all = stationSpots(park).map(({ post }) => post).filter((p) => comesHome(park, { corner: p.corner, turn: p.turn, door: p.door, flip: false })).sort((p, q) => room(q.corner) - room(p.corner)).filter((_, i) => i % 5 === 0).slice(0, 4)
    let said = ''
    for (const { corner } of all) {
      await on.bare(); await view(corner, 200); await bareAt(await spot(corner), 300)
      if (!(await takes())) return 'its tile is gone'
      await step(0.3); await over(await spot(corner)); await step(0.2); await down(); await step(0.3)
      said = await hand()
      const round = Array.from({ length: N }, (_, c) => (c * 151 + 47) % N).filter((c) => { const d = Math.hypot(xOf(c) - xOf(corner), yOf(c) - yOf(corner)); return d > 3 && d < 8 && park.kind[c] === 0 }).slice(0, 30), home = '[data-action="co-home"]', yes = '[data-action="co-yes"]'
      for (const c of round) { if (await on.boxOf(home)) break; await over(await spot(c)); await step(0.15); if (/Finished|From \$/.test(await hand())) { await down(); await step(0.3) } }
      await press(home); await step(0.6)
      said = await hand()
      if (!/cannot finish|dead end/i.test(said) && (await on.boxOf(yes))) return { p: await spot(corner), last: button(yes), says: said, wide: 300 }
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await step(0.3)
    }
    return all.length ? `its track finds no way home: ${said}` : null
  }
  return null
}
const middleOf = async (on: On, id: HeartId): Promise<readonly [number, number]> => { const a = (await on.isle()).areas.find((x) => x.id === id)!, q = a.site.squares ?? [0, 1, 2, 3, 4, 5], s = areaSpec(id); return [s.x + (q.reduce((n, k) => n + (k % 3) + 0.5, 0) / q.length) * 240, s.z + (q.reduce((n, k) => n + Math.floor(k / 3) + 0.5, 0) / q.length) * 240] }

// ---------------------------------------------------------------- all of them, and the tables
async function all(out: string): Promise<void> {
  mkdirSync(out, { recursive: true })
  if (process.env.DRIVE_NO_BUILD !== '1') await new Promise<void>((r) => spawn('pnpm', ['-s', 'exec', 'vite', 'build'], { stdio: 'ignore' }).on('exit', () => r()))
  const asks = flag('only', 'press,why,laid').split(',') as Ask[], jobs = asks.flatMap((ask) => ([['zoo', flag('zoos', '1-12')], ['isle', flag('isles', '1-12')]] as const).flatMap(([game, of]) => (of === '0' ? [] : range(of).map((seed) => [ask, game, String(seed)] as const))))
  const next = async (): Promise<void> => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await new Promise<void>((r) => {
      const p = spawn('node', ['tools/areas/promises.ts', ...job!, ...args.filter((a) => a.startsWith('--'))], { env: { ...process.env, DRIVE_NO_BUILD: '1' } }), said: Buffer[] = []
      p.stdout.on('data', (d: Buffer) => said.push(d)); p.stderr.on('data', (d: Buffer) => said.push(d))
      p.on('exit', () => { writeFileSync(join(out, `${job!.join('-')}.txt`), Buffer.concat(said)); r() })
    })
  }
  await Promise.all(Array.from({ length: Math.min(Number(flag('at', '3')), cpus().length) }, next))
  table(out)
}

function table(out: string): void {
  const files = readdirSync(out).filter((f) => /^(press|why|laid)-/.test(f)), text = files.map((f) => readFileSync(join(out, f), 'utf8')), rows = text.flatMap((t) => t.split('\n').filter((l) => l.startsWith('ROW ')).map((l) => JSON.parse(l.slice(4)) as Row)).filter((r) => !(r.ask === 'laid' && r.what.startsWith('Go to'))), broke = files.filter((_, i) => /page error|timed out|Error:/.test(text[i]!))
  const say = (...c: (string | number)[]): void => console.log(`| ${c.join(' | ')} |`), head = (...c: string[]): void => { say(...c); say(...c.map(() => '---')) }, group = <T>(of: readonly T[], by: (t: T) => string): Map<string, T[]> => { const m = new Map<string, T[]>(); for (const x of of) m.set(by(x), [...(m.get(by(x)) ?? []), x]); return m }
  console.log(`${files.length} games${broke.length ? `, of which broke: ${broke.join(', ')}` : ''}\n`)
  const press = rows.filter((r) => r.ask === 'press'), asking = press.filter((r) => r.what === 'line that asks for a thing'), arrows = press.filter((r) => r.at !== 'no arrow' && !asking.includes(r))
  console.log('## A press that changes nothing\n'); head('where', 'pressed', 'nothing changed', 'which')
  for (const [k, of] of group(arrows, (r) => (r.what.startsWith('line') ? 'a line with an arrow' : r.what))) { const bad = of.filter((r) => !r.ok); say(k, of.length, bad.length, [...new Set(bad.map((r) => (r.what.startsWith('line') ? `"${r.says}" ${r.at}` : `${r.says} \`${r.at}\``)))].slice(0, 6).join('; ')) }
  if (asking.length) { const shut = asking.filter((r) => !r.ok); console.log(`\nLines that tell him to build, buy or put something: ${asking.length} pressed, ${shut.length} with neither its tray nor its card open${shut.length ? `: ${[...new Set(shut.map((r) => `"${r.says}"`))].slice(0, 8).join('; ')}` : ''}`) }
  console.log(`\nLines with no arrow: ${new Set(press.filter((r) => r.at === 'no arrow').map((r) => r.says)).size}\n`)
  console.log('## A sign at which no reason stands\n'); head('what is less than it could be', 'sign', 'asked', 'no reason there', 'one of them')
  for (const [k, of] of [...group(rows.filter((r) => r.ask === 'why'), (r) => `${r.what} | ${r.at}`)].sort(([a], [b]) => a.localeCompare(b))) { const bad = of.filter((r) => !r.ok); say(k, of.length, bad.length, bad[0]?.says.slice(0, 80) ?? '') }
  console.log('\n## Laid, and nothing of it to be seen\n'); head('thing', 'laid', 'times nothing was there', 'pictures, the most', 'ms, the most', 'pictures till it stood, the most')
  for (const [k, of] of [...group(rows.filter((r) => r.ask === 'laid' && r.n !== undefined), (r) => r.what)].sort(([, a], [, b]) => b.filter((r) => !r.ok).length - a.filter((r) => !r.ok).length)) say(k, of.length, of.filter((r) => !r.ok).length, Math.max(...of.map((r) => r.n!)), Math.max(...of.map((r) => r.ms!)), Math.max(...of.map((r) => r.stood!)))
  const not = [...group(rows.filter((r) => r.ask === 'laid' && r.says === 'not laid'), (r) => r.what)]
  console.log(`\nFound no place for: ${not.map(([k, of]) => `${k} (${of.length})`).join(', ') || 'none'}`)
}

if (first === 'all') await all(second)
else if (first === 'table') table(second)
else await one(first as Ask, second as Game, Number(third))
