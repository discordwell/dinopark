// Usage: pnpm check:island [--seeds=20] [--need=15] [--player-seeds=1] [--shots=<dir>] [--only=hand|follower|stranger|herd|dayover|steady|players]
// 07's checks for its build order steps 7 and 8 (the island screen, locked land and open land), on the built page in a
// real browser (`?island=1&seed=N&headless=1`, the page's clock moved only by its hooks), every act a real click where
// the screen draws the thing clicked:
// 1. The follower (step 7): on each seed it lands, opens every crate where the crate line says, takes the cheapest zone
//    touching ours that the hover prices, and builds a resort when the beds-full line says one sleeps more. It passes
//    when the council is met by month 4 on --need seeds of --seeds (07: 15 of 20).
// 2. The stranger (step 8, 07 section 21): takes a zone, stocks it, sets Tours, drops raptors too soon and sets a keep.
//    At each step the selected zone's sign (its heads, red heads and "+N"), the switch's prices and pay a month, and the
//    chip read what the rules say: the same clicks made in node through core's islandClick, read from islandView.
// 3. Section 6's three herd cases (prey first with the keep set at the first red head, raptors first, prey first left
//    alone), played on grass by the screen's own clicks, the sign read off the screen each month against the rules'.
// 0. The hand (R163 (2), stranger V's two bugs): a drag across wild land moves the map and buys nothing; a double click
//    selects no words. Land is bought in two clicks throughout (R163 (1)).
// And on every screen of all of them: no word that docs/design/words.md lacks (WORDS_JUDGED and ISLAND_WORDS_JUDGED), and
// no hover edge left standing on a zone once it is taken. Each failure is one sentence a person can act on.
import { join } from 'node:path'
import type { Page } from 'playwright'
import { ISLAND_PLAYERS, ISLAND_STYLE, PLAYER_RULES } from '../src/core/data/islandPlayers.ts'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import { ISLAND_WORDS_JUDGED, WORDS_JUDGED } from '../src/core/data/words.ts'
import { islandStart } from '../src/core/island/start.ts'
import { endMonth } from '../src/core/island/month.ts'
import { planMonth } from '../src/core/island/players.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import type { Island, IslandAct } from '../src/core/island/state.ts'
import { islandGameAtTheCut } from '../src/core/testing/islands.ts'
import { islandClick, islandView, type IslandClick, type IslandView, type SignCount, type ZoneView } from '../src/core/island/view.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { landingZoo } from '../src/game/island/islandStart.ts'
import { ISLAND_LINES, islandMoney, switchPay, switchPrice } from '../src/game/island/islandWords.ts'
import { driveBuild, root } from './drive.ts'
import { ensureDir, playersOnScreen } from './island-players.ts'
import { steady } from './island-steady.ts'

const arg = (name: string, fallback: number): number => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback)
const SEEDS = arg('seeds', 20)
const NEED = arg('need', 15)
/** The council's date: met by its month-4 letter, not in the bridge (07 section 19, step 7's check). */
const BY_MONTH = 4
/** The stranger's island, and the herd cases' (island 2's landing touches grass: core's herd stage). */
const STRANGER_SEED = 6
const HERD_SEED = 2
const HERD_MONTHS = 12
/** Seeds each scripted player plays to the cut through the screen (step 10's check). */
const PLAYER_SEEDS = arg('player-seeds', 1)

declare global {
  interface Window { __island?: IslandHooks }
}

const failures: string[] = []
const fail = (s: string): void => void failures.push(s)

const tokens = (text: string): string[] =>
  text.toLowerCase().replace(/[’‘]/g, "'").replace(/'s\b/g, '').split(/[^a-z']+/).map((t) => t.replace(/^'+|'+$/g, '')).filter((t) => t.length > 0)
const judged = new Set([...WORDS_JUDGED, ...ISLAND_WORDS_JUDGED])
const unjudged = new Map<string, string>()

/** Every word on screen now: the page's text and the words art prints inside its pictures (the chip's, the keep's). */
async function readWords(page: Page, where: string, names: Set<string>): Promise<void> {
  const text = await page.evaluate(() => `${document.body.innerText}\n${[...document.querySelectorAll('.il svg text')].map((t) => t.textContent).join('\n')}`)
  for (const line of text.split('\n')) {
    if (names.has(line.trim().toLowerCase())) continue
    for (const w of tokens(line)) if (!judged.has(w) && !names.has(w) && !unjudged.has(w)) unjudged.set(w, `${where}: "${line.trim()}"`)
    // R185: nothing by day says what the game becomes.
    if (tokens(line).some((w) => w === 'night' || w === 'nights')) fail(`The island's day shows "${line.trim()}" (${where}): nothing by day may name the night (R185).`)
  }
}

const ready = (page: Page) => page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
const zoneAt = (page: Page, zone: number) => page.evaluate((z) => window.__island!.zoneAt(z), zone)
const lineNow = (page: Page) => page.evaluate(() => window.__island!.line())
const letterNow = (page: Page) => page.evaluate(() => document.querySelector('.il .letter')?.textContent ?? '')
const clockOn = (page: Page, seconds: number) => page.evaluate((s) => window.__island!.seconds(s), seconds)
const tipNow = (page: Page) => page.evaluate(() => {
  const t = document.querySelector<HTMLElement>('.il .tip')
  return t && !t.hidden ? t.textContent ?? '' : ''
})
/** Clicks a zone where a person would: its ground clear of any other zone's sign or pin, else anything of its own. */
const clickZone = async (page: Page, zone: number): Promise<void> => {
  const p = await page.evaluate((z) => {
    const poly = document.querySelector<SVGPolygonElement>(`.il svg.zones polygon[data-zone="${z}"]`)!
    const b = poly.getBoundingClientRect()
    const c = window.__island!.zoneAt(z)
    const spots = [[0, 0], [0, 0.22], [0, -0.22], [0.2, 0], [-0.2, 0], [0.12, 0.18], [-0.12, 0.18], [0.12, -0.18], [-0.12, -0.18]].map(([fx, fy]) => ({ x: c.x + fx! * b.width, y: c.y + fy! * b.height }))
    const at = (q: { x: number; y: number }) => document.elementFromPoint(q.x, q.y)
    return spots.find((q) => at(q) === poly) ?? spots.find((q) => at(q)?.closest(`.zg[data-zone="${z}"]`)) ?? c
  }, zone)
  await page.mouse.move(p.x, p.y)
  await page.mouse.click(p.x, p.y)
}
/** A zone taken by a click: the screen must have it selected after (its switch open), or the check says so and stops that part. */
async function take(page: Page, m: Mirror, zone: number, where: string): Promise<boolean> {
  const under = await page.evaluate((z) => {
    const c = window.__island!.zoneAt(z)
    const e = document.elementFromPoint(c.x, c.y)
    return `${e?.tagName.toLowerCase()}.${e?.getAttribute('class') ?? ''} at ${c.x.toFixed(0)},${c.y.toFixed(0)}`
  }, zone)
  // R163 (1): the first click holds the land and shows its price where it was; only the second buys.
  await clickZone(page, zone)
  const held = await page.evaluate((z) => ({ land: window.__island!.view().zones[z]!.land, tip: document.querySelector<HTMLElement>('.il .tip.pinned')?.innerText ?? '' }), zone)
  if (held.land !== 'wild' || !/\$\d/.test(held.tip)) fail(`${where}: one click on wild zone ${zone} left it ${held.land} with "${held.tip}" held; R163 (1) wants the first click to hold its price where the pointer is and only the second to buy.`)
  await clickZone(page, zone)
  const selected = await page.evaluate(() => window.__island!.selected())
  if (selected !== zone) {
    fail(`${where}: a click on wild zone ${zone} left zone ${selected} selected, not the zone taken (under its middle: ${under}; islandScreen.ts onZone: a take selects its zone and opens its switch).`)
    return false
  }
  m.click({ do: 'take', zone })
  await glided(page)
  return true
}
const crateNames = async (page: Page) => new Set(await page.$$eval('.il .crates button:not(.gone)', (bs) => bs.map((b) => (b.textContent ?? '').trim().toLowerCase())))

/** The screen's island and the rules' copy of it, moved by the same clicks: what the screen shows is read against the copy. */
class Mirror {
  island: Island
  constructor(seed: number) {
    this.island = islandStart(seed, landingZoo(seed))
  }
  click(c: IslandClick): void {
    const r = islandClick(this.island, c)
    if (!r.ok) throw new Error(`the rules refused ${JSON.stringify(c)} (${r.refusal.code}) where the screen took it`)
    this.island = r.island
  }
  view(): IslandView {
    return islandView(this.island)
  }
}

/** The month runs to its end on the page and in the mirror. */
async function monthEnd(page: Page, m: Mirror): Promise<void> {
  const inMonth = await page.evaluate(() => window.__island!.inMonth())
  await clockOn(page, ISLAND_LOOK.monthSeconds - inMonth)
  m.click({ do: 'endMonth' })
}

let crateMoved = false
/** Every crate into the landing by the crate buttons, and the view back out (Escape). */
async function cratesIn(page: Page, m: Mirror): Promise<void> {
  const landing = m.view().landing.zone
  // Round three, step 1 (h) (stranger V): after each crate the next one stands where the last was, under the pointer.
  let was: number | null = null
  for (;;) {
    const b = await page.$('.il .crates button:not(.gone)')
    if (!b) break
    const crate = Number(await b.getAttribute('data-crate'))
    const box = (await b.boundingBox())!
    const x = box.x + box.width / 2
    if (was !== null && Math.abs(x - was) > 4 && !crateMoved) {
      crateMoved = true
      fail(`After a crate was opened the next crate stood ${Math.round(x - was)} px from where the last one was pressed: the crate bar should bring the next crate under the pointer (islandScreen.ts drawCrates).`)
    }
    was = x
    await b.click()
    await clickZone(page, landing)
    m.click({ do: 'pen', zone: landing, crate })
  }
  await page.keyboard.press('Escape')
  await glided(page)
}
/** Headless, a glide moves only with the hooks' clock: run it out. */
const glided = (page: Page) => clockOn(page, ISLAND_LOOK.glideSeconds + 0.05)

/** What the selected zone shows: the sign's heads by kind, its red heads and "+N", the chip, and each setting's price and pay. */
interface Shown { prey: number; pack: number; red: number; more: number; chip: number | null; keep: string | null; sw: Record<string, { price: string; pay: string; lit: boolean }> }
const shownOn = (page: Page): Promise<Shown | null> => page.evaluate(() => {
  const g = document.querySelector('.il .zg.sel')
  if (!g) return null
  let prey = 0
  let pack = 0
  let red = 0
  let chip: number | null = null
  for (const p of g.querySelectorAll(':scope > .parts > .part')) {
    const html = p.innerHTML
    const heads = (html.match(/scale\(\.84\)/g) ?? []).length
    if (/>Security</.test(html)) chip = Number([...p.querySelectorAll('text')][1]?.textContent ?? NaN)
    else if (/fill="#eafaff"/.test(html)) pack += heads
    else prey += heads
    red += (html.match(/#ac1420/g) ?? []).length
  }
  // One "+N" a kind, each after its kind's head (round four).
  const more = [...g.querySelectorAll('.more span')].reduce((a, s) => a + Number(s.textContent?.replace('+', '') ?? 0), 0)
  const keepSvg = g.querySelector('.keep svg')
  const keep = keepSvg ? [...keepSvg.querySelectorAll('text')][1]?.textContent ?? null : null
  const sw: Record<string, { price: string; pay: string; lit: boolean }> = {}
  for (const b of g.querySelectorAll<HTMLElement>('[data-set]')) sw[b.dataset.set!] = { price: b.querySelector('.pr')?.textContent ?? '', pay: b.querySelector('.pay')?.textContent ?? '', lit: b.classList.contains('lit') }
  return { prey, pack, red, more, chip, keep, sw }
})

/** What the rules say the selected zone shows: the heads in each kind's rows (the rules' own, SIGN.perRow a row), then "+N", the kinds' `more`. */
function ruled(v: IslandView, zone: number): Shown {
  const o = v.zones[zone]!.open!
  const s = o.sign
  const inRows = (c: SignCount | null | undefined): number => (c ? c.rows.reduce((a, r) => a + r.heads, 0) : 0)
  const shown = { prey: inRows(s?.prey), pack: inRows(s?.pack), more: (s?.prey?.more ?? 0) + (s?.pack?.more ?? 0) }
  const sw: Shown['sw'] = {}
  for (const x of o.switch) {
    sw[x.setting] = {
      price: x.lit ? '' : switchPrice(x.offer.ok ? x.offer.priceM : x.offer.refusal.code === 'cash' ? x.offer.refusal.priceM : 0),
      pay: switchPay(x.payM),
      lit: x.lit,
    }
  }
  return {
    prey: shown.prey,
    pack: shown.pack,
    red: Math.min(s?.pack?.red ?? 0, shown.pack),
    more: shown.more,
    chip: o.chip?.rating ?? null,
    keep: s?.keep ? (s.keep.n === null ? 'off' : String(s.keep.n)) : null,
    sw,
  }
}

/** The selected zone read off the screen against the rules; a difference is a failure naming the step. */
async function agree(page: Page, m: Mirror, zone: number, step: string): Promise<Shown | null> {
  // The hand rests off the switch, so no setting's preview (its dashed chip) stands in for the zone's own reading.
  await page.mouse.move(4, 400)
  const shown = await shownOn(page)
  const want = ruled(m.view(), zone)
  if (!shown) {
    fail(`At "${step}" the stranger's zone ${zone} was not selected on the screen, so its sign and switch could not be read: a click on a zone of ours should select it (islandScreen.ts onZone).`)
    return null
  }
  const a = JSON.stringify(shown)
  const b = JSON.stringify(want)
  if (a !== b) fail(`At "${step}" the screen showed ${a} for zone ${zone} where the rules say ${b}: the sign, chip or switch is drawn from something other than core's islandView (islandSigns.ts).`)
  return shown
}

/** Taking a zone must leave no hover edge standing on it (a round-two bug: the far view's edge stayed after the zoom). */
async function noStaleEdge(page: Page, step: string): Promise<void> {
  const stale = await page.evaluate(() => {
    const f = document.querySelector<HTMLElement>('.il .focus')
    return !!f && !f.hidden && window.__island!.selected() !== null && f.innerHTML.length > 0 && document.querySelectorAll('.il .focus > div').length > 0 &&
      (() => { const d = document.querySelector<HTMLElement>('.il .focus > div')!; const z = window.__island!.zoneAt(window.__island!.selected()!); const x = parseFloat(d.style.left) + parseFloat(d.style.width) / 2; const y = parseFloat(d.style.top) + parseFloat(d.style.height) / 2; return Math.hypot(x - z.x, y - z.y) < 2 })()
  })
  if (stale) fail(`At "${step}" a hover edge was left standing on the zone just taken (islandScreen.ts drawFocus): it should go when the zone is selected.`)
}

// ------------------------------------------------------------------------------------------------- 0. the hand (R163 (2))

/** A drag across wild land moves the map and buys nothing; a double click selects no words (two bugs stranger V met). */
async function hand(page: Page, url: (file: string) => string): Promise<void> {
  await page.goto(url(`?island=1&seed=${STRANGER_SEED}&headless=1`))
  await ready(page)
  const m = new Mirror(STRANGER_SEED)
  await cratesIn(page, m)
  const v = m.view()
  const L = v.zones[v.landing.zone]!
  const wild = v.zones.find((z) => z.land === 'wild' && z.take.ok && Math.abs(z.x - L.x) + Math.abs(z.y - L.y) === 1)!
  const p = await zoneAt(page, wild.zone)
  const before = await zoneAt(page, L.zone)
  await page.mouse.move(p.x, p.y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(p.x + i * 12, p.y + i * 4)
  await page.mouse.up()
  await page.mouse.click(p.x + 96, p.y + 32)
  await glided(page)
  const after = await page.evaluate((z) => ({ land: window.__island!.view().zones[z]!.land, cash: window.__island!.view().cashM }), wild.zone)
  const moved = await zoneAt(page, L.zone)
  if (after.land !== 'wild' || after.cash !== v.cashM) fail(`A drag across wild zone ${wild.zone} and a click where it ended bought it (${after.land}, ${islandMoney(after.cash)}): R163 (2) wants a drag to move the map and never buy, and the click after it to hold, not buy.`)
  if (Math.hypot(moved.x - before.x, moved.y - before.y) < 40) fail(`A drag of 96 px moved the map ${Math.hypot(moved.x - before.x, moved.y - before.y).toFixed(0)} px: R163 (2) wants a drag to move the map.`)
  const letter = (await page.$('.il .letter'))!
  await letter.dblclick()
  const picked = await page.evaluate(() => window.getSelection()?.toString() ?? '')
  if (picked.trim() !== '') fail(`A double click on the top bar selected "${picked.trim()}": R163 (2) wants no words selected by a double click.`)
  console.log(`  a drag moved the map ${Math.hypot(moved.x - before.x, moved.y - before.y).toFixed(0)} px and bought nothing; a double click selected "${picked.trim()}"`)
  // The map moving under a pointer that stays: the tip names what is under it now (round two's frame 08 said "Ours" over
  // grass after the view zoomed out).
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await glided(page)
  await clickZone(page, L.zone)
  await glided(page)
  const home = await zoneAt(page, L.zone)
  // Inside the zone the view is in, no "Ours" stands over a pen's board (builder's hand play: it sat on Moss's board).
  const board = await page.evaluate(() => {
    const r = document.querySelector('.il .tag')?.getBoundingClientRect()
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
  })
  if (board) {
    await page.mouse.move(board.x, board.y)
    const onBoard = await tipNow(page)
    if (onBoard !== '') fail(`Close in on the landing, the pointer on a pen's board showed the tip "${onBoard}" over it: inside the zone the view is in, nothing should stand over its boards.`)
    console.log(`  the pointer on a pen's board close in: tip "${onBoard}"`)
  } else fail('Close in on the landing, no pen showed its board.')
  await page.mouse.move(home.x, home.y)
  await page.keyboard.press('Escape')
  await glided(page)
  const stayed = await tipNow(page)
  await page.mouse.move(home.x + 1, home.y)
  const nudged = await tipNow(page)
  if (stayed !== nudged) fail(`After the view zoomed out under a pointer that stayed, the tip said "${stayed}" and a 1 px move made it "${nudged}": the tip should name what is under the pointer once the map moves.`)
  console.log(`  the tip after the map moved under the pointer: "${stayed}"`)
  await stillOverTours(page, m)
  await noFallThrough(page, m)
  await escapeLetsGo(page, m)
}

/**
 * The stranger at the move (075): a first click held wild land's price, Escape took the view out, and "Forest $4M / Click
 * again to buy" stood on over the sea. Escape lets held land go: no tip pinned, and a click elsewhere buys nothing.
 */
async function escapeLetsGo(page: Page, m: Mirror): Promise<void> {
  const v = m.view()
  const wild = v.zones.find((z) => z.land === 'wild' && z.take.ok)
  if (!wild) return console.log('  Escape with land held: no wild land to hold; not checked')
  await clickZone(page, wild.zone)
  const held = await page.evaluate(() => document.querySelector<HTMLElement>('.il .tip.pinned:not([hidden])')?.innerText ?? '')
  if (!/again/i.test(held)) return fail(`A first click on wild zone ${wild.zone} held no price ("${held}"): R163 (1).`)
  await page.keyboard.press('Escape')
  await glided(page)
  const after = await page.evaluate(() => document.querySelector<HTMLElement>('.il .tip.pinned:not([hidden])')?.innerText ?? '')
  if (after !== '') fail(`After Escape the held land's tip "${after}" stood on (islandScreen.ts onKey: Escape lets held land go).`)
  console.log(`  Escape with "${held.replace(/\s+/g, ' ')}" held: ${after === '' ? 'let go' : `"${after}" stood on`}`)
}

/**
 * Round four (stranger X, and the stranger who started at the move: "Never let a vanishing or moving button pass the
 * click to the map"; a runway click at the month's turn became a forest click, a station click bought the forest behind).
 * The landing is selected and the pointer rests on the build bar's last button; a fence is built (through the screen's own
 * click path), so the fence's button goes and the bar moves under the still pointer; a press there must do nothing: no
 * piece built, no land held, the zone still selected.
 */
async function noFallThrough(page: Page, m: Mirror): Promise<void> {
  const v = m.view()
  const zone = v.landing.zone
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await glided(page)
  await clickZone(page, zone)
  await glided(page)
  const buttons = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.il .build button[data-piece]')].map((e) => {
    const r = e.getBoundingClientRect()
    return { what: e.dataset.piece!, x: r.left + r.width * 0.8, y: r.top + r.height / 2 }
  }))
  const fence = buttons.findIndex((b) => b.what === 'fence')
  // The pointer rests on the fence's right part: when the fence's button goes, its right-hand neighbour slides under it
  // (the bar left-aligned or centred alike), a button that acts.
  const rest = buttons[fence]
  if (fence < 0 || !rest || buttons.length - 1 === fence || !m.view().zones[zone]!.open!.build.find((p) => p.what === 'fence')?.offer.ok) {
    return console.log(`  the bar moved under a still pointer: no fence to build on the landing (${buttons.map((b) => b.what).join(', ')}); not checked`)
  }
  await page.mouse.move(rest.x, rest.y)
  const took = await page.evaluate((z) => window.__island!.act({ do: 'build', zone: z, what: 'fence' }), zone)
  if (!took) return fail('The screen refused a fence on the landing that the rules offered (islandScreen.ts act).')
  m.click({ do: 'build', zone, what: 'fence' })
  await glided(page)
  const under = await page.evaluate((q) => {
    const t = document.elementFromPoint(q.x, q.y)
    return t?.closest<HTMLElement>('button')?.dataset.piece ?? t?.closest('[data-zone]')?.getAttribute('data-zone') ?? 'sea'
  }, rest)
  // Round five: the bar holds while the pointer is over it, so the fence's place stays (its button, or empty if it went).
  if (under === rest.what) {
    console.log(`  the fence built under a still pointer: "${rest.what}" still under it, nothing moved`)
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await glided(page)
    return
  }
  if (under !== 'sea' && !buttons.some((b) => b.what === under)) {
    return fail(`The fence was built under a still pointer and "${under}" came under it where "${rest.what}" was, neither a build button nor its empty place (island-screen-check.ts noFallThrough).`)
  }
  const before = await page.evaluate(() => JSON.stringify(window.__island!.view()))
  const cash = await page.evaluate(() => window.__island!.view().cashM)
  await page.mouse.down()
  await page.mouse.up()
  await glided(page)
  const after = await page.evaluate(() => ({ sel: window.__island!.selected(), cash: window.__island!.view().cashM, view: JSON.stringify(window.__island!.view()) }))
  const tip = await tipNow(page)
  if (after.sel !== zone || after.cash !== cash || after.view !== before || /again/i.test(tip)) {
    return fail(`The build bar moved under a still pointer (the fence built; ${under === rest.what ? 'the same piece' : `"${under}"`} now where "${rest.what}" was) and a press there acted: selected ${after.sel}, tip "${tip}", cash ${islandMoney(cash)} to ${islandMoney(after.cash)}. A press counts only on what lay under the pointer when it last moved (islandScreen.ts onDown).`)
  }
  console.log(`  the bar moved under a still pointer ("${under}" where "${rest.what}" was): a press did nothing`)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await glided(page)
}

/**
 * The coordinator's 16:23Z: after the second click bought a zone and the view came in, the tip "1 wanted, 40 beds" stood
 * over the Tours button's own pay line, the pointer not having moved onto Tours. Made to happen every time: a zone is
 * taken to learn where the selected frame puts Tours; the map is dragged so the next wild zone stands under that place;
 * it is bought there in two clicks with the pointer still; then no tip may stand over a price.
 */
async function stillOverTours(page: Page, m: Mirror): Promise<void> {
  const v = m.view()
  const ours = new Set(v.zones.filter((z) => z.land === 'ours').map((z) => z.zone))
  const next = (): ZoneView | undefined => m.view().zones.find((z) => z.land === 'wild' && z.take.ok && m.view().zones.some((o) => ours.has(o.zone) && Math.abs(o.x - z.x) + Math.abs(o.y - z.y) === 1))
  const a = next()
  if (!a || !(await take(page, m, a.zone, 'the still pointer'))) return
  ours.add(a.zone)
  const tours = await page.evaluate(() => {
    const b = document.querySelector('.il .zg.sel [data-set="tours"]')?.getBoundingClientRect()
    return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null
  })
  if (!tours) return fail(`Zone ${a.zone} was taken and selected but showed no Tours button (islandSigns.ts switchHtml).`)
  await page.keyboard.press('Escape')
  await glided(page)
  const b = next()
  if (!b) return
  const from = await zoneAt(page, b.zone)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(from.x + ((tours.x - from.x) * i) / 10, from.y + ((tours.y - from.y) * i) / 10)
  await page.mouse.up()
  await glided(page)
  const under = await page.evaluate((t) => document.elementFromPoint(t.x, t.y)?.closest('[data-zone]')?.getAttribute('data-zone') ?? null, tours)
  if (under !== String(b.zone)) {
    console.log(`  the still pointer: zone ${b.zone} could not be brought under Tours's place (zone ${under} there); not checked`)
    return
  }
  await page.mouse.click(tours.x, tours.y)
  await page.mouse.click(tours.x, tours.y)
  if (m.view().zones[b.zone]!.land === 'wild') m.click({ do: 'take', zone: b.zone })
  await glided(page)
  await clockOn(page, 0.1)
  const seen = await page.evaluate((t) => {
    const tip = document.querySelector<HTMLElement>('.il .tip')
    const shown = tip && !tip.hidden ? tip.getBoundingClientRect() : null
    const over = shown ? [...document.querySelectorAll<HTMLElement>('.il .pr, .il .pay')].filter((e) => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && r.left < shown.right && r.right > shown.left && r.top < shown.bottom && r.bottom > shown.top
    }).map((e) => e.textContent ?? '') : []
    return { text: shown ? tip!.textContent ?? '' : '', over, at: document.elementFromPoint(t.x, t.y)?.closest('[data-set]')?.getAttribute('data-set') ?? null, sel: window.__island!.selected() }
  }, tours)
  if (seen.sel !== b.zone) return fail(`Two clicks on zone ${b.zone} with the pointer still left zone ${seen.sel} selected: R163 (1) wants the second click to buy and select it.`)
  if (seen.over.length > 0 || /wanted/.test(seen.text)) fail(`After zone ${b.zone} was bought and the view came in under a pointer that stayed (now over ${seen.at ?? 'no setting'}), the tip "${seen.text}" stood over ${seen.over.join(', ') || 'a setting'}: a tip belongs to what the pointer moved onto, never over a price (the coordinator, 16:23Z).`)
  console.log(`  the still pointer: zone ${b.zone} bought under Tours's place (now over ${seen.at ?? 'nothing'}), tip "${seen.text}"`)
}

// ------------------------------------------------------------------------------------------------- 1. the follower

async function follow(page: Page, url: (file: string) => string, seed: number): Promise<{ met: number | null; did: string[] }> {
  const did: string[] = []
  await page.goto(url(`?island=1&seed=${seed}&headless=1`))
  await ready(page)
  const m = new Mirror(seed)
  const names = await crateNames(page)
  const v0 = m.view()
  const landing = v0.zones[v0.landing.zone]!
  const cash = await page.evaluate(() => window.__island!.view().cashM)
  if (cash !== v0.cashM) fail(`Seed ${seed}: the screen lands with ${islandMoney(cash)} and the rules' copy with ${islandMoney(v0.cashM)}: the check's island is not the test door's (islandStart.ts landingZoo).`)
  // "This one's ours. Drop the crates here." (the hand's first act, 07 section 2, minute 0.3).
  await cratesIn(page, m)
  did.push('crates')
  await readWords(page, `seed ${seed}, the crates in`, names)
  // The hover's price on the land touching ours: the cheapest taken (07 section 2, minute 5.3: "Grass $4M").
  const near = v0.zones.filter((z) => z.land === 'wild' && Math.abs(z.x - landing.x) + Math.abs(z.y - landing.y) === 1)
  let best: { zone: number; price: number } | null = null
  for (const z of near) {
    const p = await zoneAt(page, z.zone)
    await page.mouse.move(p.x, p.y)
    const price = Number((await tipNow(page)).match(/\$(\d+(?:\.\d)?)M$/)?.[1] ?? NaN)
    if (Number.isFinite(price) && (best === null || price < best.price)) best = { zone: z.zone, price }
  }
  if (best && (await take(page, m, best.zone, `Seed ${seed}`))) {
    did.push(`take ${best.zone}`)
    await noStaleEdge(page, `seed ${seed}, a zone taken`)
    await page.keyboard.press('Escape')
  }
  let builtResort = false
  const heard = new Set<string>()
  for (let step = 0; step <= BY_MONTH; step++) {
    const line = await lineNow(page)
    if (line) heard.add(line)
    await readWords(page, `seed ${seed}, month ${step}`, names)
    // "Beds are full! A resort sleeps 40 more.": the resort on the bar, taken in hand to our first zone.
    if (!builtResort && heard.has(ISLAND_LINES.bedsFull)) {
      const b = await page.$('.il .build button[data-piece="resort"]')
      if (b) {
        await b.click()
        await clickZone(page, v0.landing.zone)
        m.click({ do: 'build', zone: v0.landing.zone, what: 'resort' })
        did.push('resort')
        builtResort = true
      }
    }
    await monthEnd(page, m)
    const council = m.island.letters.decided.find((d) => d.id === 'council')
    const onScreen = await page.evaluate(() => window.__island!.state().letters.decided.find((d) => d.id === 'council'))
    if (JSON.stringify(council) !== JSON.stringify(onScreen)) fail(`Seed ${seed}: the screen's council outcome ${JSON.stringify(onScreen)} is not the rules' ${JSON.stringify(council)} for the same clicks.`)
    if (council) return { met: council.how === 'first' ? council.month : null, did }
  }
  return { met: null, did }
}

// ------------------------------------------------------------------------------------------------- 2. the stranger

async function stranger(page: Page, url: (file: string) => string): Promise<void> {
  const seed = STRANGER_SEED
  await page.goto(url(`?island=1&seed=${seed}&headless=1`))
  await ready(page)
  const m = new Mirror(seed)
  const names = await crateNames(page)
  await cratesIn(page, m)
  const v0 = m.view()
  const L = v0.zones[v0.landing.zone]!
  const pick = v0.zones.filter((z) => z.land === 'wild' && Math.abs(z.x - L.x) + Math.abs(z.y - L.y) === 1).sort((a, b) => a.priceM - b.priceM)[0]!
  const say = (s: string) => console.log(`  stranger, ${s}`)
  const step = async (name: string): Promise<void> => {
    await readWords(page, `the stranger, ${name}`, names)
    const s = await agree(page, m, pick.zone, name)
    if (s) say(`${name}: sign ${s.prey}+${s.pack} heads (${s.red} red, +${s.more}), chip ${s.chip ?? 'none'}, keep ${s.keep ?? 'none'}, Tours ${s.sw.tours?.price} ${s.sw.tours?.pay}`)
  }
  if (!(await take(page, m, pick.zone, 'The stranger'))) return
  await noStaleEdge(page, 'the stranger takes a zone')
  await step(`takes zone ${pick.zone} (${islandMoney(pick.priceM)})`)
  const drop = async (kind: 'gallimimus' | 'velociraptor', heads: number) => {
    await page.click(`.il .lots [data-lot="${kind}"]`)
    await clickZone(page, pick.zone)
    m.click(kind === 'velociraptor' ? { do: 'pack', zone: pick.zone, kind, n: heads } : { do: 'herd', zone: pick.zone, kind, n: heads })
  }
  await drop('gallimimus', 12)
  await step('stocks a dozen gallimimus')
  await page.click('.il .zg.sel [data-set="tours"]')
  m.click({ do: 'set', zone: pick.zone, to: 'tours' })
  await step('sets Tours')
  await monthEnd(page, m)
  await step("the month's end")
  await drop('velociraptor', 6)
  await step('drops six raptors too soon')
  let kept = false
  for (let month = 0; month < 6 && !kept; month++) {
    await monthEnd(page, m)
    await step(`a month on (${m.view().month})`)
    if (await page.$('.il .zg.sel [data-keep="suggest"]')) {
      const suggest = m.view().zones[pick.zone]!.open!.sign!.keep!.suggest.click
      await page.click('.il .zg.sel [data-keep="suggest"]')
      m.click(suggest)
      await step('sets the keep at the suggestion')
      kept = true
    }
  }
  if (!kept) fail(`The stranger dropped raptors too soon on zone ${pick.zone} and in six months the screen never offered the keep: 07 section 21 frame 5 has "Keep off − +" with the first red head.`)
  for (let month = 0; month < 2; month++) {
    await monthEnd(page, m)
    await step(`with the keep, a month on (${m.view().month})`)
  }
}

// ------------------------------------------------------------------------------------------------- 3. the herd cases

/** The island the third cold player cut twice by the Ice Age's part N and took for a freeze (docs/play/island-aa). */
const DAY_OVER_SEED = 6

/** The click that cuts the day on DAY_OVER_SEED, found by the rules' scripted players: the island before it, and it. */
function cuttingClick(): { before: Island; act: IslandAct; who: string } | null {
  for (const player of ISLAND_PLAYERS) {
    let isl = islandGameAtTheCut(DAY_OVER_SEED, player).landed
    while (!isl.cut && isl.month < PLAYER_RULES.monthsMost) {
      for (const a of planMonth(player, isl)) {
        const r = islandClick(isl, a)
        if (!r.ok) {
          if (ISLAND_STYLE[player].waits && r.refusal.code === 'cash') break
          continue
        }
        if (r.island.cut) return { before: isl, act: a, who: `${player} at month ${isl.month + 1}, ${a.do}` }
        isl = r.island
      }
      if (isl.cut) break
      isl = endMonth(isl).island
    }
  }
  return null
}

/**
 * The day's end, both ways a screen meets it (R185 and the coordinator's 23:03Z):
 * - with `onCut` (`?island=1` as the test page opens it, and the island day): the screen passes to the night with no
 *   card and no line, as the zoo's breach does; the night's first frame comes.
 * - with none (`&nonight=1`, a check's screen): the coordinator's 20:18Z, after the cut by the Ice Age's part N showed
 *   nothing and left the day looking frozen. The screen says the day is over in one short line that stays and names
 *   no night, its month bar standing full, and opens nothing a click no longer works on.
 * Each plays a scripted player on the cold player's seed to the act that cuts, that act made through the screen.
 */
async function dayOver(page: Page, url: (file: string) => string): Promise<void> {
  const found = cuttingClick()
  if (!found) return fail(`No scripted player on island ${DAY_OVER_SEED} reaches a click that cuts the day (core's players.ts): the day's end is not checked.`)
  await handedOver(page, url, found)
  await handedOverStandIn(page, url, found)
  await stopsAlone(page, url, found)
}

async function handedOver(page: Page, url: (file: string) => string, found: { before: Island; act: IslandAct; who: string }): Promise<void> {
  await page.goto(url(`?island=1&seed=${DAY_OVER_SEED}&headless=1`))
  await ready(page)
  await page.evaluate((t) => window.__island!.load(t), encodeIsland(found.before, 0))
  await glided(page)
  // Everything the page shows from the cut to the night's first frame: any card laid over it, and every line said.
  await page.evaluate(() => {
    const seen = { cards: [] as string[], said: [] as string[] }
    ;(window as unknown as { __cutSeen: typeof seen }).__cutSeen = seen
    const watch = new MutationObserver(() => {
      if (window.__dino) return watch.disconnect()
      for (const c of document.querySelectorAll<HTMLElement>('.overlay .card, .night-card')) if (!seen.cards.includes(c.innerText)) seen.cards.push(c.innerText)
      const said = window.__island?.line()
      if (said && !seen.said.includes(said)) seen.said.push(said)
    })
    watch.observe(document.body, { subtree: true, childList: true, characterData: true })
  })
  const at = await page.evaluate((c) => ({ took: window.__island!.act(c as never), said: window.__island?.line() ?? null }), found.act)
  if (!at.took) return fail(`The screen refused the act that cuts the day (${found.who}).`)
  if (at.said !== null) fail(`At the cut (${found.who}), on a screen the night takes, the assistant says "${at.said}": R185 sets no line where the night follows, so nothing by day names it.`)
  const night = await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 300_000, polling: 200 }).then(() => true, () => false)
  if (!night) return fail(`After ${found.who} on ?island=1 the night never came (window.__dino not ready in 300 s): the cut must hand the screen to the night (islandDay.ts islandAloneAtItsCut).`)
  const after = await page.evaluate(() => ({ act: window.__dino!.state().game.act, island: window.__island !== undefined, seen: (window as unknown as { __cutSeen: { cards: string[]; said: string[] } }).__cutSeen }))
  if (after.act !== 'breach' || after.island) fail(`After the cut the page shows ${after.act}${after.island ? ' with the island still open' : ''}: the night's first frame comes at once.`)
  if (after.seen.cards.length) fail(`Between the cut and the night a card stood: ${JSON.stringify(after.seen.cards)} (R185: no card, as the zoo's breach; ISLAND_CUT.card in moveWords.ts).`)
  if (after.seen.said.length) fail(`Between the cut and the night the assistant said ${JSON.stringify(after.seen.said)} (R185: no line where the night follows).`)
  console.log(`  with onCut: ${found.who}, no card, no line, the night's first frame (${after.act})`)
}

async function stopsAlone(page: Page, url: (file: string) => string, found: { before: Island; act: IslandAct; who: string }): Promise<void> {
  await page.goto(url(`?island=1&seed=${DAY_OVER_SEED}&headless=1&nonight=1`))
  await ready(page)
  await page.evaluate((t) => window.__island!.load(t), encodeIsland(found.before, 0))
  await glided(page)
  const took = await page.evaluate((c) => window.__island!.act(c as never), found.act)
  if (!took) return fail(`The screen refused the act that cuts the day (${found.who}).`)
  await clockOn(page, ISLAND_LOOK.monthSeconds * 1.5)
  const v = await page.evaluate(() => window.__island!.view())
  if (!v.cut) return fail(`After ${found.who} the rules' view shows no cut: the check's island is not the one that cuts.`)
  const said = await lineNow(page)
  if (said !== ISLAND_LINES.dayOver) fail(`At the cut (${found.who}) on a screen with no onCut the assistant says "${said ?? 'nothing'}": the screen must say the day is over (ISLAND_LINES.dayOver), or a player takes the stop for a freeze.`)
  if (/night/i.test(ISLAND_LINES.dayOver)) fail(`The day-over line "${ISLAND_LINES.dayOver}" names the night: nothing by day says what follows (R185).`)
  const bar = await page.evaluate(() => window.__island!.inMonth())
  if (bar !== ISLAND_LOOK.monthSeconds) fail(`A month and a half after the cut the month bar stands at ${bar.toFixed(1)} of ${ISLAND_LOOK.monthSeconds} s: it must stand full, not loop (islandClock.ts runClock).`)
  const buttons = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.il .bar-bottom button')].filter((b) => b.getClientRects().length > 0 && !b.closest('[hidden]')).map((b) => b.textContent?.trim() ?? ''))
  if (buttons.length) fail(`At the cut the bottom bar still shows buttons that do nothing (${buttons.join(', ')}).`)
  if (await page.evaluate(() => window.__dino !== undefined)) fail('A screen opened with &nonight=1 (no onCut) opened the night at its cut.')
  const ours = v.zones.find((z) => z.land === 'ours')!
  const wild = v.zones.find((z) => z.land === 'wild')
  for (const z of [ours, wild]) {
    if (!z) continue
    await clickZone(page, z.zone)
    await glided(page)
    const after = await page.evaluate(() => ({ sel: window.__island!.selected(), open: document.querySelector('.il .zg.sel') !== null }))
    const tip = await tipNow(page)
    if (after.sel !== null || after.open || tip !== '') fail(`At the cut a click on ${z.land} zone ${z.zone} opened ${after.sel ?? 'nothing'}${after.open ? ' (its switch)' : ''} with the tip "${tip}": nothing a click no longer works on opens once the day is over.`)
  }
  await page.click('.il .dp-advisor .say').catch(() => undefined)
  const still = await lineNow(page)
  if (still !== ISLAND_LINES.dayOver) fail(`A click on the day-over line put it away ("${still ?? 'nothing'}"): it stays, the day stopped for good.`)
  console.log(`  with no onCut: cut by ${v.cut.by}; the line "${said}", the month bar at ${bar} of ${ISLAND_LOOK.monthSeconds} s, ${buttons.length} buttons on the bottom bar, a click on ours and wild land opened nothing`)
}

/**
 * R185: where the night takes the screen at the cut (IslandStart.onCut: `?day=island`, and the plain address after the
 * flip), the day sets no line and none flashes for a frame: nothing by day says a night follows. The same act as the
 * test page's, with the check standing in for the shell's onCut; every text the assistant's bubble takes from the act on
 * is kept by an observer, so a line set and taken off within one frame is caught too.
 */
async function handedOverStandIn(page: Page, url: (file: string) => string, found: { before: Island; act: IslandAct; who: string }): Promise<void> {
  await page.goto(url(`?island=1&nonight=1&seed=${DAY_OVER_SEED}&headless=1`))
  await ready(page)
  await page.evaluate((t) => window.__island!.load(t, false, true), encodeIsland(found.before, 0))
  await glided(page)
  const before = await lineNow(page)
  await page.evaluate(() => {
    const said: string[] = []
    ;(window as unknown as { __said: string[] }).__said = said
    const say = document.querySelector<HTMLElement>('.il .dp-advisor .say')!
    new MutationObserver(() => void said.push(say.hidden ? '' : (say.textContent ?? ''))).observe(say, { childList: true, characterData: true, subtree: true, attributes: true })
  })
  const took = await page.evaluate((c) => {
    const ok = window.__island!.act(c as never)
    return { ok, line: window.__island!.line() }
  }, found.act)
  if (!took.ok) return fail(`With a hand-over the screen refused the act that cuts the day (${found.who}).`)
  await clockOn(page, 5)
  const handed = await page.evaluate(() => window.__island!.handedOver())
  const said = await page.evaluate(() => (window as unknown as { __said: string[] }).__said.filter((t) => t !== ''))
  const after = await lineNow(page)
  if (handed !== 1) fail(`At the cut (${found.who}) the screen handed the island over ${handed} times: once, to the night.`)
  const set = [took.line, after, ...said].filter((t): t is string => t !== null && t !== before)
  if (set.length) fail(`Where the night takes the screen the cut set the line "${set[0]}" (${found.who}): at the cut no line is set, nothing by day says what follows (R185).`)
  console.log(`  with the night to follow (${found.who}): handed over ${handed} time(s), the line before "${before ?? 'none'}" and after "${after ?? 'none'}", ${said.length} text(s) through the bubble`)
}

type Case = { readonly name: string; readonly at: (month: number) => readonly ('gallimimus' | 'velociraptor')[]; readonly keepAtRed: boolean }
const CASES: readonly Case[] = [
  { name: 'prey first, keep at first red', at: (mo) => (mo === 0 ? ['gallimimus'] : mo === 4 ? ['velociraptor'] : []), keepAtRed: true },
  { name: 'raptors first (prey at month 2)', at: (mo) => (mo === 0 ? ['velociraptor'] : mo === 2 ? ['gallimimus'] : []), keepAtRed: false },
  { name: 'prey first, pack left alone', at: (mo) => (mo === 0 ? ['gallimimus'] : mo === 4 ? ['velociraptor'] : []), keepAtRed: false },
]

async function herdCase(page: Page, url: (file: string) => string, c: Case): Promise<string> {
  await page.goto(url(`?island=1&seed=${HERD_SEED}&headless=1`))
  await ready(page)
  const m = new Mirror(HERD_SEED)
  await cratesIn(page, m)
  const grass = m.view().zones.find((z) => z.terrain === 'grass' && z.take.ok)
  if (!grass) {
    fail(`Island ${HERD_SEED} has no grass to take next to its landing: the herd cases need core's herd stage (src/core/testing/islandHerdScreen.ts).`)
    return ''
  }
  const zone = grass.zone
  if (!(await take(page, m, zone, c.name))) return ''
  await page.click('.il .zg.sel [data-set="tours"]')
  m.click({ do: 'set', zone, to: 'tours' })
  const row: string[] = []
  let crashed = false
  for (let mo = 0; mo <= HERD_MONTHS; mo++) {
    for (const kind of c.at(mo)) {
      const lot = m.view().animals.find((a) => a.kind === kind)!
      await page.click(`.il .lots [data-lot="${kind}"]`)
      await clickZone(page, zone)
      m.click(kind === 'velociraptor' ? { do: 'pack', zone, kind, n: lot.heads } : { do: 'herd', zone, kind, n: lot.heads })
    }
    const keep = m.view().zones[zone]!.open!.sign?.keep
    if (c.keepAtRed && keep && keep.n === null && (m.view().zones[zone]!.open!.sign?.pack?.red ?? 0) > 0) {
      await page.click('.il .zg.sel [data-keep="suggest"]')
      m.click(keep.suggest.click)
    }
    await agree(page, m, zone, `${c.name}, month ${mo}`)
    const sign = m.view().zones[zone]!.open!.sign
    row.push(`${sign?.prey?.n ?? 0}/${sign?.pack?.n ?? 0}${sign?.pack?.red ? `(${sign.pack.red} red)` : ''}`)
    crashed ||= !!m.view().zones[zone]!.open!.lastMonth?.crashed
    await monthEnd(page, m)
  }
  await readWords(page, c.name, await crateNames(page))
  return `${c.name.padEnd(34)} ${row.join(' ')}${crashed ? ' (crashed)' : ''}`
}

// An hour: round five added the steady part and the night's first frame after the cut (the builder's), and at a worker's
// load of 33 to 36 the whole check ran past forty minutes in the players' part, every part before it passing (gate 4).
await driveBuild(60 * 60, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const only = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1]
  if (!only || only === 'hand') {
    console.log('0. the hand (R163 (2))')
    await hand(page, url)
  }
  if (!only || only === 'follower') {
  console.log('1. the follower (07 step 7)')
  const met: number[] = []
  const missed: number[] = []
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = await follow(page, url, seed)
    ;(r.met === null ? missed : met).push(seed)
    console.log(`  seed ${seed}: council ${r.met === null ? 'not met' : `met at month ${r.met}`} (${r.did.join(', ')})`)
  }
  console.log(`  the follower met the council by month ${BY_MONTH} on ${met.length} of ${SEEDS} seeds (07 wants ${NEED})`)
  if (met.length < NEED) fail(`The follower met the island council by month ${BY_MONTH} on ${met.length} of ${SEEDS} seeds, short of ${NEED} (missed on seeds ${missed.join(', ')}): look at what the crates draw from the first zone and at what the screen's lines ask the player to do.`)

  }
  if (!only || only === 'stranger') {
    console.log(`2. the stranger (07 section 21), island ${STRANGER_SEED}`)
    await stranger(page, url)
  }
  if (!only || only === 'herd') {
    console.log(`3. section 6's herd cases through the screen, island ${HERD_SEED}'s grass on Tours (the sign each month: prey/raptors)`)
    for (const c of CASES) console.log(`  ${await herdCase(page, url, c)}`)
  }

  if (!only || only === 'steady') {
    console.log('6. nothing moves under a resting pointer (round five, step 2)')
    await steady(page, url, fail)
  }
  if (!only || only === 'dayover') {
    console.log(`5. the day's end on island ${DAY_OVER_SEED} (the cold player's seed): the click that cuts, and the screen after it`)
    await dayOver(page, url)
  }
  if (!only || only === 'players') {
    console.log(`4. step 10: the rules' six scripted players to the cut through the screen (${PLAYER_SEEDS} seed(s) each)`)
    const shots = process.argv.find((a) => a.startsWith('--shots='))?.split('=')[1]
    const dir = shots ? join(root, shots) : null
    await ensureDir(dir)
    await playersOnScreen(page, url, PLAYER_SEEDS, fail, dir)
    await readWords(page, 'the last player at the cut', new Set())
  }

  for (const [w, where] of unjudged) fail(`The word "${w}" is on the island's screen (${where}) and in no judged list: add it to ISLAND_WORDS_JUDGED in src/core/data/words.ts with its line in docs/design/words.md, or take it off the screen.`)
  for (const f of failures) console.error(`FAILED: ${f}`)
  if (failures.length) process.exitCode = 1
  else console.log('island screen check passed')
})
