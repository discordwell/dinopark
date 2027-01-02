/** Rule 2 of tools/areas/threeRules.ts: what a line, a tile, a window or an adviser promises is what the hand says at its place, and what comes of it. */

import { readIsle } from '../../../src/core/areas/reading.ts'
import type { Isle } from '../../../src/core/areas/state.ts'
import { areaSpec, type HeartId } from '../../../src/core/data/areas.ts'
import type { SpeciesId } from '../../../src/contract/park.ts'
import { FB_SPECIES } from '../../../src/core/data/frontBack.ts'
import { KIND, W, cellOf, sideOf, xOf, yOf } from '../../../src/core/frontback/park.ts'
import { animalName } from '../../../src/core/view/fbWords.ts'
import { richOf } from '../../../src/core/view/bestTurn.ts'
import { goodSpot } from '../../../src/core/view/goodSpot.ts'
import { drawsOf } from '../../../src/core/running/sights.ts'
import type { Asked, Hooked } from './harness.ts'
import { TIP, again, clear, isleOf, keep, parkOf, press, stateOf, sumIn, text } from './page.ts'
import { over, purse } from './prices.ts'

const M = 24
/** "+196" and "+1,204 guests" in a text; null with none. */
const guestsIn = (t: string): number | null => { const m = /(?:^|[^$\d.,])([+−-]?)([\d,]+)(?= ?guests?\b|(?![\d.,]*[MK%])(?:\s|$))/.exec(` ${t}`); return m ? Number(m[2]!.replaceAll(',', '')) * (/[−-]/.test(m[1]!) ? -1 : 1) : null }
/** The people a button says it brings, and nothing else on it that is a number. */
const bringsOf = ({ page }: Asked, sel: string): Promise<number | null> => page.evaluate((q) => { const e = [...document.querySelectorAll<HTMLElement>(q)].find((x) => x.getBoundingClientRect().width > 0), b = e?.matches('.brings') ? e : e?.querySelector('.brings'); const n = b?.textContent?.replace(/[^\d−+-]/g, '').replace('−', '-') ?? ''; return n ? Number(n) : null }, sel)
/** Half a guest is a guest more or less; of a large number a hundredth. */
const alike = (a: number, b: number): boolean => Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.01)
const wantedOn = (i: Isle): number => readIsle(i).wanted, netOn = (i: Isle): number => { const r = readIsle(i); return r.takesM - r.costsM }

/** To the best place of what is in the hand, and what stands beside the pointer there. `zoo`: which animal that is, in the zoo, where no button leads there. */
export async function atBest(asked: Asked, isle: boolean, zoo?: SpeciesId): Promise<string> {
  const { page, step } = asked
  if (isle) {
    for (let k = 0; k < 90 && !(await text(page, '.ar .just .room')); k++) await step(0.4)
    if (await press(asked, '.ar .just [data-a="showRoom"]')) await step(1.4)
    const there = await text(page, '.ar .tip')
    if (/want|\$/.test(there)) return there
  } else await step(0.5)
  if (zoo) {
    const park = await parkOf(page), spot = goodSpot(richOf(park), zoo), mid = (of: (c: number) => number): number => { const all = [...park.kind].flatMap((k, c) => (k === KIND.pen ? [of(c)] : [])); return all.reduce((n, x) => n + x, 0) / Math.max(1, all.length) }
    if (!spot) return ''
    const c = spot.corner + (sideOf(zoo) >> 1) * (W + 1)
    await page.evaluate(([x, z]) => (window as Hooked).__run!.look(x!, z!, 6), [(xOf(c) - mid(xOf)) * M, (yOf(c) - mid(yOf)) * M]); await step(1.5)
    const p = await page.evaluate((x) => (window as Hooked).__run!.screenAt(x), c)
    if (p) { await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.4) }
    return text(page, TIP)
  }
  // On the gold itself.
  const p = await page.evaluate(() => {
    const w = window as Hooked, gold = ((w.__areas ?? w.__run)!.washes() as readonly { cells?: readonly number[]; cell?: number; colour: string | number; opacity: number }[]).filter((x) => String(x.colour) === '#ffb928' && x.opacity > 0.5), cells = gold.flatMap((x) => x.cells ?? [x.cell!])
    if (!cells.length) return null
    const at = cells.map((c) => ({ x: c % 30, y: Math.floor(c / 30) })), m = { x: at.reduce((n, a) => n + a.x + 0.5, 0) / at.length, y: at.reduce((n, a) => n + a.y + 0.5, 0) / at.length }
    // Of a house of two squares by two the middle is a corner of each: on the middle of one of them the hand holds it a square off.
    if (w.__run && cells.length === 4) { const [a, b] = [w.__run.screenAt(Math.min(...cells)), w.__run.screenAt(Math.max(...cells))]; return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null }
    if (w.__run) return w.__run.screenAt(cells[Math.floor(cells.length / 2)]!)
    const hand = w.__areas!.zones().hand
    return { zone: hand, ...m }
  })
  if (p) {
    const at = 'zone' in p ? await page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [areaSpec(p.zone as HeartId).x + p.x * M, areaSpec(p.zone as HeartId).z + (p as { y: number }).y * M]) : p
    await page.mouse.move(at.x - 5, at.y - 3); await page.mouse.move(at.x, at.y); await step(0.3)
  }
  return text(page, isle ? '.ar .tip' : `${TIP}, .fb-ticket, .fb-tip`)
}
async function click({ page, step }: Asked): Promise<void> { await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.4) }
/** What is in the hand set down where it is: on the island by the sign that stands over its marked place, for the pointer lies on the button that led there. */
export async function setsDown(asked: Asked): Promise<void> { if (await press(asked, '.ar [data-a="buildHere"], .ar [data-act="buildHere"], .ar .just [data-a="buildBest"]')) await asked.step(0.4); else await click(asked) }

/** Each reason in the Guests window that puts a thing into his hand: its number, the hand's at its best place, and how many more want to come once it stands there. */
async function reasons(asked: Asked, isle: boolean): Promise<void> {
  const { page, step, row } = asked, draws = async (): Promise<number> => (isle ? wantedOn(await isleOf(page)) : drawsOf(await parkOf(page)))
  await keep(page)
  const book = async (): Promise<void> => { await clear(asked); await press(asked, '.b-bar [data-b="book:guests"]:not(.on)'); await step(0.6) }
  await book()
  const rows = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-win .b-short[data-b]')].map((e) => ({ key: e.dataset.b!, says: e.innerText.replace(/\s+/g, ' ').trim() })))
  for (const r of rows) {
    await book()
    // Of rooms and seats it is who finds one that counts, and that may be more than were sent away: a house brings some of its own.
    const finds = isle && /rooms|seats/.test(r.says), atLeast = finds || /^Too far/.test(r.says), count = async (): Promise<number> => (finds ? readIsle(await isleOf(page)).guests : draws())
    const said = await bringsOf(asked, `.b-win [data-b="${r.key}"]`), was = await count()
    if (!(await press(asked, `.b-win [data-b="${r.key}"]`))) continue
    await step(1.4)
    // A line of a gondola is drawn from there, which helps.ts does and asks what came.
    if (/^Too far/.test(r.says) && await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.tile.on, .dp-tile.on')].some((e) => e.getBoundingClientRect().width > 0 && /^\s*Gondola\b/.test(e.innerText)))) continue
    const is = (n: number): boolean => said !== null && (alike(said, n) || (atLeast && n > said))
    // A tile that is bought where it lies, at a second press: larger planes. Nothing is in the hand then.
    const asks = '.ar .tools [data-asks].on'
    if (isle && said !== null && (await text(page, asks))) {
      await purse(asked, 900); await step(0.3); await press(asked, asks); await step(0.6)
      const came = Math.round((await count()) - was)
      row('guests window, what came', r.says, is(came) ? '' : 'other', `says ${said}, came ${came}`)
      await clear(asked); await again(page); await step(0.2)
      continue
    }
    const held = (await stateOf(page)).held
    if (!held || said === null) { await again(page); continue }
    const zoo = isle ? undefined : (Object.keys(FB_SPECIES) as SpeciesId[]).find((s) => r.says.toLowerCase().includes(animalName(s).toLowerCase())), tip = await atBest(asked, isle, zoo), there = guestsIn(isle ? tip.split(' / ').find((l) => (finds ? /^\+\d+ guests?$/ : /want/).test(l)) ?? '' : tip)
    if (/you have/i.test(tip)) { await purse(asked, 900); await step(0.3) }
    await setsDown(asked)
    const came = Math.round((await count()) - was)
    // In the zoo it is written on the ground and is no text of the page: there what came answers.
    if (isle) row('guests window, in the hand', r.says, there === null ? 'unsaid' : is(there) ? '' : 'other', `says ${said}, the hand ${there} ("${tip.slice(0, 90)}")`)
    if ((await stateOf(page)).ground) row('guests window, what came', r.says, is(came) ? '' : 'other', `says ${said}, came ${came}`)
    await clear(asked); await again(page); await step(0.2)
  }
  // The pens: as many on the row as on the card it opens.
  await book()
  const pens = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-win .b-pen')].slice(0, 8).map((e) => ({ key: e.dataset.b!, name: e.querySelector('span')?.textContent ?? '', n: Number((e.querySelector('b')?.textContent ?? '').replace(/\D/g, '')) })))
  for (const p of pens) { await book(); await press(asked, `.b-win .b-pen[data-b="${p.key}"]`); await step(1); const n = Number((await text(page, '.run-animal .run-fed .brings')).replace(/\D/g, '')); row('guests window, a pen and its card', p.name, alike(p.n, n) ? '' : 'other', `${p.n} in the window, ${n} on the card`) }
}

/** Every button of a card that says how many it brings, pressed; and what puts hedges between, whose number is counted. */
async function cards(asked: Asked, isle: boolean): Promise<void> {
  const { page, step, row, seed } = asked
  await purse(asked, 900); await step(0.2); await keep(page)
  const pens = isle ? (await isleOf(page)).areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id as HeartId | null, p }))) : (await parkOf(page)).pens.map((p) => ({ area: null as HeartId | null, p }))
  for (const { area, p } of pens.filter((_, i) => (i + seed) % Math.max(1, Math.ceil(pens.length / 5)) === 0)) {
    const mid = cellOf(xOf(p.corner) + (sideOf(p) >> 1), yOf(p.corner) + (sideOf(p) >> 1))
    const reopen = async (): Promise<boolean> => {
      await clear(asked)
      let at: { x: number; y: number } | null
      if (area) { await over(asked, area, mid, 130); at = await page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [areaSpec(area).x + (xOf(mid) + 0.5) * M, areaSpec(area).z + (yOf(mid) + 0.5) * M]) } else at = await page.evaluate((c) => (window as Hooked).__run!.screenAt(c), mid)
      if (!at) return false
      await page.mouse.move(at.x - 5, at.y - 3); await page.mouse.move(at.x, at.y); await step(0.2); await click(asked); await step(0.6)
      return (await text(page, '.run-animal .paper')) !== ''
    }
    if (!(await reopen())) continue
    for (const what of ['round', 'tower', 'furnish'] as const) {
      const sel = `.run-animal [data-action="${what}"]:not([data-needs]):not([disabled])`, said = await bringsOf(asked, sel)
      if (said === null) continue
      const was = isle ? wantedOn(await isleOf(page)) : drawsOf(await parkOf(page))
      await press(asked, sel); await step(0.4)
      const came = Math.round((isle ? wantedOn(await isleOf(page)) : drawsOf(await parkOf(page))) - was)
      row(`card, ${what}`, p.name, alike(said, came) ? '' : 'other', `says ${said}, came ${came}`)
      await again(page); await step(0.2)
      if (!(await reopen())) break
    }
    // "Put a hedge between": how many it takes is said there, and as many do it.
    const line = await text(page, '.run-animal .run-fed [data-action="hides"], .run-animal .run-fed [data-action="lays"]')
    if (/between/.test(line)) {
      const said = Number(/put (?:between )?(\d+)/.exec(line)?.[1] ?? (/put a /.test(line) ? 1 : NaN)), before = await stateOf(page)
      await press(asked, '.run-animal .run-fed [data-action="hides"], .run-animal .run-fed [data-action="lays"]'); await step(1.2)
      const now = await stateOf(page)
      if (now.held) {
        const gold = await page.evaluate(() => { const w = window as Hooked; return ((w.__areas ?? w.__run)!.washes() as readonly { cells?: readonly number[]; spot?: number; metres?: number; colour: string | number; opacity: number }[]).filter((x) => String(x.colour) === '#ffb928' && x.opacity > 0.85 && (x.metres !== undefined || x.spot !== undefined)).flatMap((x) => x.cells ?? [x.spot!]).length })
        row('card, hedges between', p.name, said === gold ? '' : 'other', `"${line}", and ${gold} gold squares`)
        row('card, hedges between, the price', p.name, sumIn(line) === null ? 'unsaid' : '', `"${line}"`)
      } else {
        const paid = before.cashM - now.cashM
        const said = /, free\b/.test(line) ? 0 : sumIn(line)
        row('card, hedges between, the price', p.name, said !== null && Math.abs(said - paid) < 0.006 ? '' : 'other', `"${line}", paid $${paid.toFixed(2)}M`)
        const still = await reopen() && /between/.test(await text(page, '.run-animal .run-fed'))
        row('card, hedges between', p.name, still ? 'other' : '', still ? 'and staff areas are in view still' : `"${line}"`)
      }
      await clear(asked); await again(page); await step(0.2)
    }
  }
}

/** What the table of money and a hotel's card say a move brings, $M a month. */
async function money(asked: Asked): Promise<void> {
  const { page, step, row } = asked
  await purse(asked, 900); await step(0.2); await keep(page)
  const table = async (): Promise<void> => { await clear(asked); await press(asked, '.b-bar [data-b="book:money"]:not(.on)'); await step(0.3); for (let k = 0; k < 6 && !(await text(page, '.ar .acct')); k++) { await press(asked, '.b-win [data-do="acct"]'); await step(1) } }
  await table()
  // Why each loses money is worked out a few milliseconds a picture: till nothing more has come to the list for three seconds. On a machine with much to do it had been asked while it was empty.
  const drawn = (): Promise<void> => page.evaluate(() => { const g = (window as Hooked).__areas!; for (let i = 0; i < 60; i++) g.step(0.017) })
  const known = (): Promise<string> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .acct .thing.loses')].map((e) => e.dataset.tip ?? '').join('|'))
  for (let k = 0, still = 0, had = await known(); k < 40 && still < 6; k++) { await drawn(); const now = await known(); still = now === had ? still + 1 : 0; had = now }
  const lose = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .acct .thing.loses[data-tip]')].slice(0, 5).map((e) => ({ id: `[data-area="${e.dataset.area}"][data-kind="${e.dataset.kind}"][data-id="${e.dataset.id}"]`, says: e.dataset.tip! })))
  for (const l of lose) {
    const said = /\+\$([\d.]+)M a month/.exec(l.says)
    if (!said) continue
    await table(); await press(asked, `.ar .acct .thing${l.id}`); await step(1.4)
    // What helps it is worked out while the page draws.
    for (let k = 0; k < 12 && !(await text(page, '.run-animal, .ar .card')).includes(said[0]); k++) await drawn()
    const isle = await isleOf(page), was = netOn(isle)
    // The one with that very sum, if there is one: a card may have a better view for sale above what it says of its loss.
    const line = await page.evaluate((sum) => { const all = [...document.querySelectorAll<HTMLElement>('.run-animal [data-action="crate"],.run-animal [data-action="move"],.run-animal .run-hides[data-action],.ar .card [data-a="viewHelp"],.ar .card [data-a].helps')].filter((e) => /a month/.test(e.innerText) && e.getBoundingClientRect().width > 0), b = all.find((e) => e.innerText.includes(sum)) ?? all[0]; b?.setAttribute('data-asked', '1'); return b?.innerText ?? '' }, said[0])
    if (!line) { row('money table, on its card', l.says, 'unsaid', 'no button on the card says as much'); await again(page); continue }
    const onCard = /\+\$([\d.]+)M a month/.exec(line)
    row('money table, on its card', l.says, onCard && Math.abs(Number(onCard[1]) - Number(said[1])) < 0.06 ? '' : 'other', `the card: "${line.replace(/\s+/g, ' ')}"`)
    await press(asked, '[data-asked]'); await step(1.4)
    const done = async (): Promise<boolean> => Math.abs(netOn(await isleOf(page)) - was) >= 0.005
    // What goes for good asks first whether he is sure, and a tile that is bought where it lies has its price pressed.
    if (!(await done()) && /Sell|Remove|planes/.test(l.says)) { await press(asked, '.ar .tools [data-asks].on, [data-asked], .run-animal [data-action="sell"], .ar .card [data-a="pullDown"]'); await step(1) }
    // Sold, or taken down, at that press: nothing is in the hand.
    if (!(await done())) {
      const tip = await atBest(asked, true), there = /([+−-])\$([\d.]+)M a month/.exec(tip)
      row('money table, in the hand', l.says, there && Math.abs(Number(there[2]) - Number(said[1])) < 0.11 ? '' : there ? 'other' : 'unsaid', `the hand: "${tip.slice(0, 110)}"`)
      // To another zone the map glides a while before the sign that sets it down stands there.
      for (let k = 0; k < 6 && !(await text(page, '.ar [data-a="buildHere"], .ar .just [data-a="buildBest"]')); k++) await step(0.6)
      await setsDown(asked)
    }
    const came = netOn(await isleOf(page)) - was
    row('money table, what came', l.says, Math.abs(came - Number(said[1])) < 0.11 ? '' : 'other', `came $${came.toFixed(2)}M a month`)
    await clear(asked); await again(page); await step(0.2)
  }
}

export async function isleNumbers(asked: Asked): Promise<void> {
  const wants = (k: string): boolean => !asked.only || k === asked.only
  if (wants('guests')) await reasons(asked, true)
  if (wants('card')) await cards(asked, true)
  if (wants('money')) await money(asked)
}
export async function zooNumbers(asked: Asked): Promise<void> {
  const wants = (k: string): boolean => !asked.only || k === asked.only
  if (wants('guests')) await reasons(asked, false)
  if (wants('card')) await cards(asked, false)
}

