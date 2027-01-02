/**
 * `so` of tools/areas/threeRules.ts (2027-01-02: four players were misled 25 times, and `helps`, `numbers` and `knownBefore` had found none of it). Two kinds of fault: a number beside a word that counts something else, and an offer that does
 * not do what its line names. `helps` and `numbers` ask that of the places they know; they had never seen a zoo with a ride in it, a closing year, a full hotel or a month with a parade, and the places below they did not ask at all.
 *   goal     the bar's number, its stripe and the Goals row against the letter, as it is and in the month of a parade that is planned for it
 *   crowd    what "N pens" are, and whether a press goes to the most crowded, the first time and after two months as well
 *   threat   the window's row, the card and the bar: the same offers, the best first, each at its price, and none that helps folded away; the fence for as long as it says
 *   wish     an animal drawn that wants the lab, or a mate: what it says against what there is, and "Pair them" and "Room for a mate" by the eggs that come of them
 *   walls    with a hedge, a wall and trees in the hand the marked squares filled: is a pair free; and of each pair that nothing frees whether its row says so
 *   field    how many hunters a herd feeds, and when one starves, by the months that follow
 *   room     what makes room for one in the hand: the guests it costs by both clicks; and whether turning it where it stands would do
 *   rooms    while rooms or seats hold everybody back: whether the house it leads to has quieter ground, and a new one is named where that helps
 *   sums     what he starts with on the island, the animals he keeps, half a price: told and given
 * How it is wrong: `other` the number is another one; `mute` what is so is said nowhere; `false` what is said is not so; `last` the best is not first; `same`, `leads` as in helps.ts.
 */
import { breedingPairsOn, canBeFree, freesAll } from './soRules.ts'
import { comingOn, laterOn } from '../../../src/core/areas/escapes.ts'
import { comingNow, laterNow } from '../../../src/core/running/escapes.ts'
import { act } from '../../../src/core/frontback/actions.ts'
import { landingOf } from '../../../src/core/frontback/move.ts'
import { stirredBy } from '../../../src/core/frontback/coasterRead.ts'
import { FB_SPECIES } from '../../../src/core/data/frontBack.ts'
import { TURNS, penById, sideOf, type FbPark } from '../../../src/core/frontback/park.ts'
import { ownDayView } from '../../../src/core/view/ownDayView.ts'
import { fitCorners, heldThere } from '../../../src/core/view/fbView.ts'
import { roomHelps } from '../../../src/core/view/roomHelps.ts'
import { walkTo } from '../../../src/core/running/sights.ts'
import { lent } from '../../../src/core/areas/site.ts'
import { readIsle } from '../../../src/core/areas/reading.ts'
import { areaAct, tryAct, type AreaAct } from '../../../src/core/areas/acts.ts'
import { guns, herds } from '../../../src/core/areas/day.ts'
import { fitCorners as fitsIn } from '../../../src/core/areas/fits.ts'
import { areaOf, type Isle } from '../../../src/core/areas/state.ts'
import { MONTH_TICKS } from '../../../src/core/running/clock.ts'
import { areaSpec, type HeartId } from '../../../src/core/data/areas.ts'
import type { Asked, Hooked } from './harness.ts'
import { groundOf } from './helps.ts'
import { watchedNow } from '../../../src/core/areas/hideFrom.ts'
import { again, clear, isleOf, keep, parkOf, press, sumIn, text } from './page.ts'
import { purse } from './prices.ts'

const num = (t: string | undefined): number => Number((t ?? '').replace(/[,\s]/g, '').replace('−', '-'))
const book = async (asked: Asked, which: 'guests' | 'goals' | 'inbox' | 'money'): Promise<void> => { await clear(asked); await press(asked, `.b-bar [data-b="book:${which}"]:not(.on)`); await asked.step(0.5) }
const skip = (asked: Asked, ticks: number): Promise<void> => asked.page.evaluate((n) => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; for (let left = n; left > 0; left -= 60) { g.skip(Math.min(60, left)); if (w.__areas?.run().escape) w.__areas.answer() } }, ticks)
/** A zoo's escape is answered by a hand that takes its time. */
const calm = async (asked: Asked): Promise<void> => { await asked.page.evaluate(async () => { const g = (window as Hooked).__run; if (g?.run().escape) await g.answer() }); await asked.step(0.2) }
const shows = (asked: Asked, sel: string): Promise<boolean> => asked.page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].some((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden'), sel)
/** What is looked for while the page draws, for so many seconds at the most. */
async function waits(asked: Asked, sel: string, seconds = 20): Promise<boolean> { for (let t = 0; t < seconds; t += 0.4) { if (await shows(asked, sel)) return true; await asked.step(0.4) } return false }

// ---------------------------------------------------------------- the goal

async function goal(asked: Asked): Promise<void> {
  const { page, row, step } = asked
  const says = async (when: string): Promise<void> => {
    await book(asked, 'goals')
    const letter = /guests at once.*: ([\d,]+) of ([\d,]+)$/.exec((await text(page, '.b-win .b-goalrow .says')).split(' || ')[0] ?? ''), share = await page.evaluate(() => { const w = (s: string): number => parseFloat(document.querySelector<HTMLElement>(s)?.style.width ?? 'NaN'); return [w('.b-guests .run i'), w('.b-win .b-goalrow .run i')] as const })
    if (!letter) return
    const [has, ask] = [num(letter[1]), num(letter[2])], bar = await text(page, '.b-guests'), m = /^([\d,]+)\s*goal (?:([\d,]+) of )?([\d,]+)/.exec(bar.replace(/ \/ /g, ' ')), counted = m ? num(m[2] ?? m[1]) : NaN, is = Math.min(100, (has / ask) * 100)
    row('the goal', `${when}: the number`, m && num(m[3]) === ask && Math.abs(counted - has) <= 1 ? '' : 'other', `bar "${bar}", letter ${has} of ${ask}`)
    for (const [i, where] of ['bar', 'Goals'].entries()) row('the goal', `${when}: the stripe, ${where}`, Math.abs(share[i]! - is) <= 1.5 ? '' : 'other', `${share[i]}% of it filled, the letter has ${is.toFixed(0)}%`)
  }
  await says('as it is')
  // A parade, paid for as on its card, and on into its month.
  const isle = await isleOf(page), tick = await page.evaluate(() => (window as Hooked).__areas!.run().tick), v = ownDayView({ ...isle, cashM: 900 }, tick, null)
  if (!isle.letter.waits && v && !(isle.ownDays ?? []).some((d) => d.guests === null)) {
    await purse(asked, 900)
    const done = await page.evaluate((a) => (window as Hooked).__areas!.act({ do: 'ownDay', asked: a } as never), v.asked)
    if (done) { await skip(asked, Math.round((v.asked.ahead + 0.7) * MONTH_TICKS) - (tick % MONTH_TICKS)); await step(0.5) }
  }
  const on = await isleOf(page)
  if ((on.ownDays ?? []).some((d) => d.on === on.day)) await says('in the month of a parade')
}

// ---------------------------------------------------------------- who is crowded

interface Turned { readonly id: number; readonly name: string; readonly ride: boolean; readonly full: number; readonly far: number }
/** Who turned back where, this month and the last, as the page's own walkers count it. */
const turned = ({ page }: Asked): Promise<readonly Turned[]> => page.evaluate(() => {
  const w = window as Hooked, runs = w.__areas ? [...w.__areas.run().walks.values()].map((x) => x.run) : [w.__run!.run()]
  return runs.flatMap((run) => {
    const rides = new Set([...(run.park.lines ?? []), ...(run.park.coasters ?? [])].map((r) => r.id)), by = new Map<number, { full: number; far: number }>()
    for (const d of [run.past.at(-1), run.today]) for (const [id, p] of d?.pens ?? []) { const o = by.get(id) ?? { full: 0, far: 0 }; by.set(id, { full: o.full + p.gaveUp.full, far: o.far + p.gaveUp.far }) }
    return [...by].map(([id, n]) => ({ id, name: run.park.pens.find((p) => p.id === id)?.name ?? [...(run.park.lines ?? []), ...(run.park.coasters ?? [])].find((r) => r.id === id)?.name ?? '', ride: rides.has(id), ...n }))
  })
})
async function crowd(asked: Asked, isle: boolean): Promise<void> {
  const { page, row } = asked, at = '.b-win .b-short[data-b="rated:full"]'
  const opened = async (): Promise<string> => { await asked.step(0.8); return page.evaluate(() => { const c = [...document.querySelectorAll<HTMLElement>('.run-animal, .run-ride, .ar .card')].find((e) => e.getBoundingClientRect().width > 0); return c?.querySelector('input')?.value || (c?.innerText.split('\n').find((l) => l.trim().length > 2) ?? '') }) }
  const worst = async (): Promise<string | null> => { const all = await turned(asked), park = isle ? null : await parkOf(page), can = all.filter((t) => t.full > 0 && (!park || roomHelps(park, t.id) !== '')).sort((a, b) => b.full - a.full); return can.length > 1 && can[0]!.full > can[1]!.full ? can[0]!.name : null }
  for (const when of ['the first press', 'a press two months on']) {
    await book(asked, 'guests')
    const says = (await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-win .b-short')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()))).filter((t) => /^(Too crowded|Too far to walk|Closed): /.test(t) && /−/.test(t)), all = await turned(asked)
    for (const t of says) {
      const n = Number(/(\d+) pens/.exec(t)?.[1] ?? NaN), rides = Number(/(\d+) rides/.exec(t)?.[1] ?? NaN), of = all.filter((x) => (/^Too crowded/.test(t) ? x.full : /^Too far/.test(t) ? x.far : 0) > 0), pens = of.filter((x) => !x.ride).length
      if ((!Number.isNaN(n) || !Number.isNaN(rides)) && of.length) row('who is crowded', 'what they are', (Number.isNaN(n) || n === pens) && (Number.isNaN(rides) || rides === of.length - pens) ? '' : 'false', `"${t}": ${pens} pens and ${of.length - pens} rides`)
    }
    // A gondola for those who turned back: it spares them something only where somebody cannot walk to the pen's front.
    const far = all.filter((t) => t.far > 0 && !t.ride)
    if (when === 'the first press' && far.length && await shows(asked, '.b-win button.b-short[data-b="rated:far"]')) {
      const g = await groundOf(asked, isle), walk = (id: number): number => (g.isle ? Math.min(1, ...readIsle(g.isle).areas.flatMap((a) => a.pens.filter((p) => p.pen === id).map((p) => p.walk))) : walkTo(g.park(null), id))
      await press(asked, '.b-win button.b-short[data-b="rated:far"]'); await asked.step(1.2)
      const gondola = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.tile.on, .dp-tile.on')].some((e) => e.getBoundingClientRect().width > 0 && /^\s*Gondola\b/.test(e.innerText)))
      if (gondola) row('who is crowded', 'a gondola for who turned back', far.some((t) => walk(t.id) < 0.95) ? '' : 'same', `${far.map((t) => `${t.name}: ${t.far} turned back, ${Math.round(walk(t.id) * 100)}% can walk there`).join(', ')}`)
      await clear(asked); await book(asked, 'guests')
    }
    const first = await worst()
    if (first !== null && await shows(asked, at)) { await press(asked, at); const to = await opened(); row('who is crowded', when, to.includes(first) ? '' : 'leads', `the most crowded that can be helped is ${first}, it opened ${to || 'nothing'}`) }
    if (when === 'the first press') { await clear(asked); await skip(asked, 2 * MONTH_TICKS); await calm(asked) }
  }
}

// ---------------------------------------------------------------- the threat

interface Offer { readonly says: string; readonly kind: string; readonly priceM: number | null; readonly from: boolean; readonly seen: boolean }
const offersIn = ({ page }: Asked, sel: string, within: string): Promise<readonly Offer[]> => page.evaluate(([q, box]) => {
  const paper = document.querySelector<HTMLElement>(box!)?.getBoundingClientRect()
  return [...document.querySelectorAll<HTMLElement>(q!)].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && !(e as HTMLButtonElement).disabled).map((e) => {
    const says = e.innerText.replace(/\s+/g, ' ').trim(), r = e.getBoundingClientRect(), m = /\$([\d.]+)M/.exec(says)
    return { says, kind: e.dataset.action === 'fence' ? 'fence' : e.dataset.does ?? e.dataset.action ?? '', priceM: m ? Number(m[1]) : null, from: /from/.test(says), seen: !paper || r.bottom <= paper.bottom + 1 }
  })
}, [sel, within] as const)
async function threat(asked: Asked, isle: boolean): Promise<void> {
  const { page, step, row } = asked
  await purse(asked, 900); await keep(page)
  await press(asked, '.b-shield:not(.none):not(.on)'); await step(1.5)
  const rows = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-threatens .rows .who')].filter((e) => e.querySelector('.when')).flatMap((e) => { const n = e.querySelectorAll<HTMLElement>('.name[data-key]'); return n.length === 1 ? [{ key: n[0]!.dataset.key!, name: n[0]!.innerText.trim(), why: e.querySelector<HTMLElement>('.eater,.because')?.innerText ?? '' }] : [] }))
  for (const r of rows.slice(0, 5)) {
    await clear(asked); await again(page); await press(asked, '.b-shield:not(.none):not(.on)'); await step(1.5)
    const storm = await page.evaluate(() => document.querySelector('.run-threatens .storm [data-action="closes"]') !== null)
    const row_ = `.run-threatens .who:has(.name[data-key="${r.key}"]) button.pay`, win = await offersIn(asked, row_, '.run-threatens .rows'), what = `${r.why || 'its fence'}`
    const g = await groundOf(asked, isle), [area, pen] = r.key.includes(':') ? r.key.split(':') as [HeartId, string] : [null, r.key], id = Number(pen), park: FbPark = area ? lent(areaOf(g.isle!, area)!) : g.park(null)
    // What would end it, asked of every place there is.
    // Not of one that a storm lets out: it goes from the calmest ground as well.
    const inStorm = (isle ? comingOn(g.isle!, g.tick).find((x) => x.area === area && x.pen === id) : comingNow(g.run!).find((x) => x.pen === id))?.storm === true, stirred = !inStorm && stirredBy(park, id) >= 0.4, rich = { ...park, cashM: 1e4 }, wire = penById(park, id)?.fence === 'wire'
    if (stirred) {
      const ends = TURNS.flatMap((turn) => fitCorners(rich, { kind: 'moving', id, hand: true }, turn).flatMap((corner) => { const o = heldThere(rich, { kind: 'moving', id, hand: true }, corner, turn).preview, p = o.ok && stirredBy(o.after, id) < 0.4 ? o.reading.pens.find((x) => x.pen.id === id) : undefined; return o.ok && p?.kept ? [{ priceM: o.priceM, after: o.after }] : [] })), least = Math.min(...ends.map((e) => e.priceM)), move = win.find((o) => o.kind === 'move'), fence = win.find((o) => o.kind === 'fence')
      row('threat, what is offered', 'a place that ends it', ends.length ? (move ? '' : 'mute') : move ? 'false' : '', `${r.name}: ${ends.length} places end it, from $${least.toFixed(1)}M; offered ${win.map((o) => o.says).join(' | ') || 'nothing'}`)
      if (move) row('threat, what is offered', 'its price', move.priceM !== null && (move.priceM >= least - 0.051 || !ends.length) ? '' : 'other', `${r.name}: "${move.says}", and no place that ends it is under $${least.toFixed(1)}M`)
      if (wire) row('threat, what is offered', 'the fence that puts it off', fence ? '' : 'mute', `${r.name}: ${win.map((o) => o.says).join(' | ') || 'nothing'}`)
      if (move && fence) {
        // Whatever holds him longer comes first, and what does not for good says for how long: by the rules, with each of them done.
        const goes = (to: FbPark): number => { const on = area ? { ...g.isle!, areas: g.isle!.areas.map((a) => (a.id === area ? { ...a, site: { ...a.site, ...to } } : a)) } : null, all = on ? [...comingOn(on, g.tick), ...laterOn(on, g.tick)].filter((x) => x.area === area) : ((run) => [...comingNow(run), ...laterNow(run)])({ ...g.run!, park: to }); return all.find((x) => x.pen === id)?.months ?? Infinity }
        const spot = ends.sort((a, b) => a.priceM - b.priceM)[0], wired = act(rich, { type: 'fence', id, fence: 'electric' }), [moved, held] = [spot ? goes(spot.after) : 0, wired.ok ? goes(wired.park) : 0], says = /still/.test(move.says) ? 0 : Number(/holds (\d+) months?/.exec(move.says)?.[1] ?? Infinity)
        row('threat, what is offered', 'the best first', win.indexOf(move) < win.indexOf(fence) === moved >= held ? '' : 'last', `${r.name}: ${win.map((o) => o.says).join(' | ')}; moved he goes in ${moved.toFixed(1)} months, fenced in ${held.toFixed(1)}`)
        row('threat, what is offered', 'for how long he is held by the move', says === moved || Math.abs(says - Math.max(1, Math.round(moved))) <= 1 ? '' : 'mute', `${r.name}: "${move.says}", and then he goes in ${moved.toFixed(1)} months`)
      }
      if (move) {
        // Pressed, its place is to be seen, and there nothing stirs it.
        await press(asked, `${row_.replace('button.pay', '')} button.pay[data-does="move"]`); await step(1.5)
        const gold = await page.evaluate(() => { const w = window as Hooked; return ((w.__areas ?? w.__run)!.washes() as readonly { colour: string | number; opacity: number }[]).filter((x) => String(x.colour) === '#ffb928' && x.opacity > 0.5).length })
        row('threat, what is offered', 'where to, in the hand', gold || (isle && await waits(asked, '.ar .just [data-a="showRoom"]', 36)) ? '' : 'mute', `${r.name}: ${gold} gold squares`)
      }
    }
    // A fence that holds for so long, by the rules with it round him.
    const holds = /holds (\d+) months?/.exec(win.find((o) => o.kind === 'fence')?.says ?? '')
    if (holds) {
      await clear(asked); await again(page)
      const fenced = await page.evaluate(([a, p]) => { const w = window as Hooked; return w.__areas ? w.__areas.act({ do: 'site', area: a as HeartId, action: { type: 'fence', id: p as number, fence: 'electric' } }) : w.__run!.act({ type: 'fence', id: p as number, fence: 'electric' }) }, [area ?? '', id] as const), then = await groundOf(asked, isle), g_ = isle ? [...comingOn(then.isle!, then.tick), ...laterOn(then.isle!, then.tick)].find((x) => x.area === area && x.pen === id) : [...comingNow(then.run!), ...laterNow(then.run!)].find((x) => x.pen === id)
      if (fenced) row('threat, what is offered', 'for how long', g_ && Math.abs(Math.max(1, Math.round(g_.months)) - Number(holds[1])) <= 1 ? '' : 'false', `${r.name}: "${holds[0]}", and with it he goes in ${g_ ? g_.months.toFixed(1) : 'no'} months`)
    }
    // The same on his card, and nothing of it under the fold.
    await clear(asked); await again(page); await book(asked, 'guests'); await press(asked, `.b-win .b-pen[data-b="to:${area ? `pen|${pen}|${area}` : pen}"]`); await step(1.5)
    // That one is not fed has the first line of every card, wherever food stands among what holds it.
    // A fence that is all there is to do stands at the foot of his card as on every other's.
    const over = await offersIn(asked, '.run-animal .run-fed .no[data-action], .run-animal .run-out.mayGo button', '.run-animal .paper'), lines = over.length ? over : (await offersIn(asked, '.run-animal .do [data-action="fence"]', '.run-animal .paper')).map((o) => ({ ...o, seen: true })), card = lines.map((o) => ({ ...o, kind: o.kind === 'helps' ? 'fence' : o.kind })), kinds = (all: readonly Offer[]): string => all.filter((o) => !(storm && o.kind === 'closes')).map((o) => (['digs', 'feeds', 'yard', 'tunnel'].includes(o.kind) ? 'feed' : o.kind)).join(' > ')
    if (await shows(asked, '.run-animal')) {
      row('threat, the card', 'offers the same', (/hungry/i.test(what) ? kinds(win).split(' > ').sort().join() === kinds(card).split(' > ').sort().join() : kinds(win) === kinds(card)) ? '' : 'other', `${r.name}, ${what}: window ${kinds(win) || 'nothing'} (${win.map((o) => o.says).join(' | ')}), card ${kinds(card) || 'nothing'} (${card.map((o) => o.says).join(' | ')})`)
      for (const o of card) { const w = win.find((x) => x.kind === o.kind); if (w && w.priceM !== null && o.priceM !== null) row('threat, the card', 'at the same price', Math.abs(w.priceM - o.priceM) < 0.06 && w.from === o.from ? '' : 'other', `${r.name}: "${w.says}", "${o.says}"`) }
      const fold = card.filter((o) => !o.seen)
      if (card.length) row('threat, the card', 'nothing that helps is folded away', fold.length ? 'mute' : '', `${r.name}: ${fold.map((o) => o.says).join(' | ')}`)
    }
  }
  await clear(asked); await again(page)
}

// ---------------------------------------------------------------- an animal he draws

async function wish(asked: Asked): Promise<void> {
  const { page, step, row } = asked, before = await isleOf(page)
  if (!before.areas.some((a) => a.brood)) return
  await purse(asked, 900); await keep(page)
  // A white one of a kind that he has, and of one that he has not: what only the laboratory gives.
  const has = (species: string): number => before.areas.reduce((n, a) => n + a.site.pens.filter((p) => p.species === species).length, 0) + before.crates.filter((c) => c.species === species).length, kinds = (['triceratops', 'stegosaurus', 'gallimimus'] as const).filter((_, i) => asked.every || (i + asked.seed) % 3 < 2)
  for (const species of kinds) {
    await clear(asked); await again(page)
    const ok = await page.evaluate((s) => (window as Hooked).__areas!.act({ do: 'want', want: { species: s, name: 'Ghost', genes: { coat: ['ash', 'ash'] } } } as never), species)
    if (!ok) continue
    await step(0.5)
    const isle = await isleOf(page), eggs = isle.areas.some((a) => a.brood?.clutches.some((c) => c.species === species)), n = has(species)
    // Whether there is ground for the two is looked for while the page draws.
    for (let k = 0; k < 60; k++) await step(0.1)
    const says = await page.evaluate(() => document.querySelector<HTMLElement>('.wantstrip .say')?.textContent?.replace(/\s+/g, ' ').trim() ?? '')
    if (!says) continue
    const white = isle.areas.some((a) => a.site.pens.some((p) => p.species === species && p.genes?.coat?.includes('ash')))
    if (!eggs && !white && n < 2) row('a wish', 'what has to be first', /lab can make one|lab can add/.test(says) && !/mate|pair/i.test(says.slice(0, 60)) ? 'false' : '', `${n} ${species}, no egg: "${says}"`)
    // How much land, before he pays for the first step: where no zone he has could hold two that breed.
    const holds = breedingPairsOn(isle, species)
    if (n < 2) row('a wish', 'where none can hold a pair', holds || /zone of \d+ plots|No room for a mate|First build a nursery/.test(says) ? '' : 'mute', `${species}, ${n} of them: "${says}"`)
    // Its button, where it has one: the two lay then, or will once they are there.
    if (await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.wantstrip [data-b="pairTwo"], .wantstrip [data-b="putTogether"]')].some((e) => e.style.visibility !== 'hidden'))) {
      const lays = (i: Isle): number => readIsle(i).areas.reduce((m, a) => m + (a.brood?.pairs.filter((p) => p.species === species && (p.lays || ['lamps', 'nests', 'saved', 'rests'].includes(p.why ?? ''))).length ?? 0), 0), was = lays(isle)
      await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.wantstrip [data-b="pairTwo"], .wantstrip [data-b="putTogether"]')].find((e) => e.style.visibility !== 'hidden')!.click()); await step(1)
      // With one in the hand: to the place that is marked for it.
      if (await waits(asked, '.ar .just .room', 48)) { if (await press(asked, '.ar .just [data-a="showRoom"]')) await step(1.4); await press(asked, '.ar [data-a="buildHere"], .ar [data-a="makeRoom"]'); await step(1); await press(asked, '.ar [data-a="showRoom"]'); await step(1); await press(asked, '.ar [data-a="buildHere"]'); await step(1) }
      const now = await isleOf(page)
      row('a wish', '"Pair them"', lays(now) > was || readIsle(now).areas.some((a) => a.brood?.pairs.some((p) => p.species === species && p.lays)) ? '' : 'same', `${species}: "${says.slice(0, 90)}", pairs that lay ${was} → ${lays(now)}; ${(await text(page, '.ar .just, .b-news')).slice(0, 120)}`)
    }
    // And one more of them over each zone with a nursery.
    for (const a of isle.areas.filter((x) => x.brood)) {
      await clear(asked); await page.evaluate((id) => (window as Hooked).__areas!.enter(id as HeartId), a.id); await step(1)
      await press(asked, '.b-sign[data-sign="animals"]:not(.on)'); await step(0.3)
      if (!(await page.evaluate((s) => { const b = [...document.querySelectorAll<HTMLElement>('.ar .tools .tile[data-a="hold"]')].find((x) => x.dataset.v?.includes(`"species":"${s}"`) && x.dataset.v.includes('"kind":"pen"')); b?.click(); return b !== undefined }, species))) continue
      if (!(await waits(asked, '.ar .just .room', 48))) continue
      const room = await text(page, '.ar .just'), said = /Room for a mate/.test(room), none = /No room for a mate/.test(room)
      // That there is none is said of the gold place, and another may have it: asked of that one.
      const gold = none ? await page.evaluate(() => (window as Hooked).__areas!.washes().filter((x) => x.colour === '#ffb928' && x.opacity > 0.8 && x.cells.length > 3).flatMap((x) => [...x.cells])) : [], corner = gold.length ? Math.min(...gold) : undefined
      if (said || none || /zone of \d+ plots/.test(room)) row('a wish', '"Room for a mate"', said === breedingPairsOn(isle, species, a.id, corner) ? '' : 'false', `${species} over ${a.id}, ${a.squares?.length ?? 6} plots: "${room.slice(0, 90)}"`)
    }
  }
  await clear(asked); await again(page)
}

// ---------------------------------------------------------------- what hides a pair

async function walls(asked: Asked): Promise<void> {
  const { page, step, row } = asked, isle = await isleOf(page)
  await purse(asked, 900); await keep(page)
  for (const a of readIsle(isle).areas) {
    /** Pairs that one which hunts looks on at, and the young in the yard as one more. */
    const hid = (i: Isle): number => ((x) => (x.brood?.pairs.filter((p) => p.why === 'hunter').length ?? 0) + Number(watchedNow(x).some((w) => w.of === null)))(readIsle(i).areas.find((x) => x.area.id === a.area.id)!), watched = a.brood?.pairs.filter((p) => p.why === 'hunter') ?? []
    if (!watched.length) continue
    const names = (ids: readonly number[]): string => ids.map((id) => a.area.site.pens.find((p) => p.id === id)?.name).join(', ')
    /** Pairs that the marks of one kind did free. */
    const free = new Set<string>()
    for (const kind of ['hedge', 'wall', 'trees'] as const) {
      await clear(asked); await again(page); await page.evaluate((id) => (window as Hooked).__areas!.enter(id as HeartId), a.area.id); await step(1.2)
      await press(asked, '.b-sign[data-sign="garden"]:not(.on)'); await step(0.4)
      await page.evaluate((k) => document.querySelector<HTMLElement>(`.ar .tools [data-action="shelf"][data-id="${k}"]`)?.click(), kind); await step(0.6)
      const marks = (): Promise<number> => page.evaluate(() => (window as Hooked).__areas!.washes().filter((w) => String(w.colour) === '#8f63d9' && w.opacity > 0.6).reduce((n, w) => n + w.cells.length, 0))
      await page.mouse.move(600, 320); await page.mouse.move(620, 340); await step(0.6)
      const n = await marks()
      if (!n) { row('what hides a pair', 'nothing is marked', '', `${kind} in ${a.area.id}`); continue }
      const was = await isleOf(page), fills = await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLElement>('.ar .tools button, .ar .just button')].find((e) => /Fill all marked/.test(e.innerText) && e.getBoundingClientRect().width > 0); b?.click(); return b?.innerText.replace(/\s+/g, ' ') ?? '' }); await step(0.8)
      if (!fills) { row('what hides a pair', `all marked squares filled, ${kind}`, 'mute', `${n} marked in ${a.area.id}, and nothing fills them`); continue }
      // Their button may want a second press, for what is much.
      await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools button, .ar .just button')].find((e) => /Fill all marked|Sure|Build for/.test(e.innerText) && e.classList.contains('on'))?.click()); await step(0.8)
      const now = await isleOf(page), paid = was.cashM - now.cashM, left = await marks()
      for (const p of watched) if (!readIsle(now).areas.find((x) => x.area.id === a.area.id)!.brood?.pairs.some((q) => q.why === 'hunter' && q.pens.join() === p.pens.join())) free.add(p.pens.join())
      // All of what was marked did something: a pair is free for it, and no more was marked than that took.
      row('what hides a pair', 'all marked squares filled', hid(now) < hid(was) ? '' : 'same', `${kind} in ${a.area.id}: ${n} squares, $${paid.toFixed(1)}M, pairs a hunter sees ${hid(was)} → ${hid(now)}`)
      if (hid(was) - hid(now) < watched.length && hid(now) < hid(was)) row('what hides a pair', 'squares for a pair that they do not free', left === 0 && hid(now) > 0 && n > 0 && freesAll(was, now, a.area.id, kind) ? 'same' : '', `${kind} in ${a.area.id}: ${n} squares and $${paid.toFixed(1)}M for ${hid(was) - hid(now)} of ${hid(was)} pairs, ${left} marked after it`)
    }
    // The row of a pair that nothing of the three frees.
    await clear(asked); await again(page); await page.evaluate((id) => (window as Hooked).__areas!.enter(id as HeartId), a.area.id); await step(1)
    await press(asked, '.b-sign[data-sign="animals"]:not(.on)'); await step(0.2); await press(asked, '.b-pages [data-b="page:young"]:not(.on)'); await step(0.8)
    const list = (await text(page, '.ar .tools .brood')).split(' || ')
    for (const p of watched) { const row_ = list.find((t) => t.includes(names(p.pens))), never = !free.has(p.pens.join()) && !canBeFree(isle, a.area.id, p.pens); row('what hides a pair', never ? 'one that nothing frees is named' : 'its row', row_ === undefined ? 'mute' : never && !/always sees/.test(row_) ? 'mute' : !never && /always sees/.test(row_) ? 'false' : '', `${names(p.pens)}: "${row_ ?? 'no row'}"`) }
  }
  await clear(asked); await again(page)
}

// ---------------------------------------------------------------- a field

async function field(asked: Asked): Promise<void> {
  const { page, step, row } = asked, isle = await isleOf(page)
  await keep(page)
  for (const a of isle.areas) for (const r of a.ranges) {
    if (!r.pack) continue
    await clear(asked); await again(page)
    const cells = a.site.grounds.find((g) => g.id === r.id)!.cells
    for (const cell of [cells[cells.length >> 1]!, cells[cells.length >> 2]!, cells[(cells.length * 3) >> 2]!]) { await onCell(asked, a.id, cell); if (/Keep at most/.test(await text(page, '.ar .card'))) break }
    const card = await text(page, '.ar .card')
    if (!/Keep at most/.test(card)) continue
    /** The month in which the first starves, by the island's own months; null within a year. */
    const starves = (from: Isle): number | null => { let i = from; for (let m = 0; m < 12; m++) { const night = herds(i); if (night.happened.some((h) => h.kind === 'starved' && h.range === r.id)) return m; i = { ...guns(night.isle).isle, day: i.day + 1 } } return null }
    const when = starves(isle), says = /Some starve (this month|next month|in (\d+) months)/.exec(card), said = says ? (says[2] ? Number(says[2]) : says[1] === 'next month' ? 1 : 0) : null
    row('a field', 'when one starves', said === when ? '' : 'other', `the card: ${says?.[0] ?? 'nobody'}; by the months: ${when === null ? 'nobody in a year' : `in ${when}`}`)
    const feeds = Number(/can feed (\d+)/.exec(card)?.[1] ?? NaN)
    if (!Number.isNaN(feeds) && feeds > 0) {
      // As many as that from now on, whoever there is.
      const with_ = (n: number): Isle => ({ ...isle, areas: isle.areas.map((x) => (x.id !== a.id ? x : { ...x, ranges: x.ranges.map((q) => (q.id !== r.id ? q : { ...q, hunted: false, keep: n, pack: { ...q.pack!, n } })) })) })
      row('a field', 'how many it feeds', starves(with_(feeds)) === null ? '' : 'false', `"can feed ${feeds}" with ${r.prey?.n ?? 0} ${r.prey?.kind ?? ''} there: one starves in ${starves(with_(feeds)) ?? 'no'} months`)
      if (r.keep !== feeds) row('a field', 'a limit beside the number', await shows(asked, `.ar .card [data-a="keep"][data-v="${feeds}"]`) && new RegExp(`Keep at most ${feeds}`).test(card) ? '' : 'mute', `${card.slice(0, 200)}`)
    }
  }
  await clear(asked); await again(page); await step(0.1)
}
async function onCell({ page, step }: Asked, area: HeartId, cell: number): Promise<void> {
  const p = await page.evaluate(([id, x, z]) => { const g = (window as Hooked).__areas!; g.enter(id as HeartId); g.look({ x: x as number, z: z as number, half: 140 }); g.step(0.5); return g.pageOf(x as number, z as number) }, [area, areaSpec(area).x + ((cell % 30) + 0.5) * 24, areaSpec(area).z + (Math.floor(cell / 30) + 0.5) * 24] as const)
  await page.mouse.move(p.x - 4, p.y - 2); await page.mouse.move(p.x, p.y); await step(0.3)
  await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.8)
}

// ---------------------------------------------------------------- what makes room

async function room(asked: Asked): Promise<void> {
  const { page, step, row } = asked
  await purse(asked, 900); await keep(page)
  const isle = await isleOf(page), tiles = async (): Promise<readonly string[]> => { await clear(asked); await press(asked, '.b-sign[data-sign="animals"]:not(.on)'); await step(0.3); return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools .tile[data-a="hold"]')].map((b) => b.dataset.v!)) }
  let met = 0
  for (const a of isle.areas) {
    await page.evaluate((id) => (window as Hooked).__areas!.enter(id as HeartId), a.id); await step(0.8)
    for (const v of (await tiles()).filter((_, i) => asked.every || (i + asked.seed) % 2 === 0)) {
      if (met > 5) break
      await again(page); await purse(asked, 900); await page.evaluate((id) => (window as Hooked).__areas!.enter(id as HeartId), a.id); await step(0.4); await tiles()
      await page.evaluate((k) => [...document.querySelectorAll<HTMLElement>('.ar .tools .tile[data-a="hold"]')].find((b) => b.dataset.v === k)?.click(), v)
      if (!(await waits(asked, '.ar .just .room', 48))) continue
      const says = await text(page, '.ar .just [data-a="makeRoom"]')
      if (!/\$/.test(says)) continue
      met++
      const was = readIsle(await isleOf(page)), said = /no extra guests/.test(says) ? 0 : /[−-](\d+) guests?/.test(says) ? -Number(/[−-](\d+) guests?/.exec(says)![1]) : null
      await press(asked, '.ar .just [data-a="makeRoom"]'); await step(1.2)
      // The place is there then, for what is in the hand.
      if (await waits(asked, '.ar .just [data-a="showRoom"]', 48)) { await press(asked, '.ar .just [data-a="showRoom"]'); await step(1.4) }
      await press(asked, '.ar [data-a="buildHere"]'); await step(1)
      const is = readIsle(await isleOf(page)), came = Math.round(is.guests - was.guests), want = Math.round(is.wanted - was.wanted), lost = Math.min(came, want)
      row('what makes room', 'the guests it costs', lost < 0 ? (said !== null && Math.abs(said - lost) <= 1 ? '' : said === null ? 'mute' : 'other') : said !== null && said < 0 ? 'other' : '', `"${says}" over ${a.id}: who would come ${want}, who stays ${came}`)
    }
  }
  await clear(asked); await again(page)
}

// ---------------------------------------------------------------- while rooms hold them back

async function rooms(asked: Asked): Promise<void> {
  const { page, row } = asked, isle = await isleOf(page), r = readIsle(isle)
  if (r.heldBy === 'wanted') return
  await book(asked, 'guests')
  const says = (await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-win .b-short')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()))).filter((t) => !/−/.test(t)), rich: Isle = { ...isle, cashM: 1e4 }
  /** Guests more by a house where it does best: every place asked. */
  const best = (moving: { readonly area: HeartId; readonly id: number } | null): number => Math.max(0, ...isle.areas.filter((a) => !moving || a.id === moving.area).flatMap((a) => TURNS.flatMap((turn) => fitsIn(a, { resort: true }, turn, moving?.id ?? -1).filter((_, i) => i % 3 === 0).map((corner) => { const t = tryAct(rich, { do: 'resort', area: a.id, corner, turn, ...(moving ? { moving: moving.id } : {}) } as AreaAct); return t.ok ? t.guests : 0 }))))
  const empty = says.find((t) => /noisy hotels/.test(t)), houses = r.areas.flatMap((a) => a.resorts.flatMap((h) => (h.resort.given || h.beds <= h.rooms ? [] : [{ area: a.area.id, id: h.resort.id }])))
  if (empty) { const most = Math.max(0, ...houses.map(best)); row('while rooms hold them', 'empty rooms in noisy hotels', most >= 0.5 ? '' : 'same', `"${empty}": the best place for any of them brings ${most.toFixed(1)}`) }
  // Few who find no room are no row of the window, though a new house by a far zone would bring some of its own.
  if (r.heldBy === 'beds' && Math.min(r.wanted, r.seats) - r.rooms >= 3) { const more = best(null); if (more >= 3) row('while rooms hold them', 'a new hotel is named', says.some((t) => /hotel/i.test(t) && (!/noisy/.test(t) || Math.max(0, ...houses.map(best)) >= 3)) ? '' : 'mute', `a new hotel would bring ${more.toFixed(1)}; named: ${says.join(' | ') || 'nothing'}`) }
}

// ---------------------------------------------------------------- sums told, and given

async function sums(asked: Asked): Promise<void> {
  const { page, step, row } = asked
  await press(asked, '.b-sign[data-sign="animals"]:not(.on)'); await step(4)
  const sale = await page.evaluate(() => { const s = document.querySelector<HTMLElement>('.fb-pal .pr.half'); return s ? [s.querySelector('s')?.textContent ?? '', s.innerText.replace(/\s+/g, ' ')] : null })
  // Its least price is worked out while the tray stands open.
  if (sale && sumIn(sale[1]!.replace(sale[0]!, '')) !== null) { const old = sumIn(sale[0]!) ?? NaN, now = sumIn(sale[1]!.replace(sale[0]!, '')) ?? NaN; const of = (await parkOf(page)).sale?.species, half = of ? FB_SPECIES[of].priceM / 2 : NaN; row('sums', 'half a price', Math.abs(old - now - half) < 0.11 ? '' : 'false', `"${sale[1]!}", and half of the animal is $${half}M`) }
  const park = await parkOf(page), says = /You keep your (\d+) animals?/.exec((await (async () => { await book(asked, 'inbox'); return text(page, '.b-win .b-letter') })()))
  if (says) { const all = park.pens.length + (park.ahead?.length ?? 0); row('sums', 'the animals he keeps', Number(says[1]) === all ? '' : 'other', `"${says[0]}", and ${all} go along`) }
  // What he is told he starts with, and what he has on the card once he has gone.
  await clear(asked); await press(asked, '.b-bar [data-b="book:inbox"]:not(.on)'); await step(0.3)
  await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-win .b-letter > button')].find((b) => /Ministry/.test(b.innerText) && /You keep/.test(b.innerText))?.click()); await step(0.5)
  if (!(await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLElement>('.b-win .b-letter.open .acts button')].find((x) => /Close the zoo|Move to the island/.test(x.innerText)); b?.click(); return b !== undefined }))) return
  await step(0.8)
  const told = /start with \$([\d.,]+)M/.exec(await text(page, '.run-leave'))
  if (!told) return
  const had = num(told[1])
  await step(1); await press(asked, '.run-leave .go'); await step(0.5)
  // What went along with him, as the card after it adds it up.
  const went = await page.evaluate(() => { const m = (window as Hooked).__run?.run().move?.moved; return m ? [m.cashM, m.councilM] as const : null })
  if (went) { const given = landingOf(went[0], went[1]).startM; row('sums', 'what he starts with', Math.abs(given - had) < 0.06 ? '' : 'other', `told $${had}M, given $${given.toFixed(1)}M`) }
}
const PARTS = { isles: { goal, crowd: (a: Asked) => crowd(a, true), threat: (a: Asked) => threat(a, true), wish, walls, field, room, rooms }, zoos: { crowd: (a: Asked) => crowd(a, false), threat: (a: Asked) => threat(a, false), sums } } as const
/** The goal goes last: it takes the island into another month, and so do the crowds. */
const ORDER = ['threat', 'rooms', 'field', 'walls', 'room', 'wish', 'crowd', 'goal', 'sums']
async function all(asked: Asked, of: Readonly<Record<string, (a: Asked) => Promise<void>>>): Promise<void> {
  await asked.page.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important;scroll-behavior:auto!important}' })
  for (const k of ORDER) { if (!of[k] || (asked.only && !asked.only.split('+').includes(k))) continue; const t = performance.now(); try { await of[k]!(asked) } catch (e) { asked.row('the tool', k, 'broke', String(e).slice(0, 200)) } if (process.env.PROF) console.error(`PROF ${k} ${Math.round(performance.now() - t)} ms`) }
}
export const isleSo = (asked: Asked): Promise<void> => all(asked, PARTS.isles)
export const zooSo = (asked: Asked): Promise<void> => all(asked, PARTS.zoos)
