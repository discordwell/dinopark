/**
 * Every press by day that the rules can refuse, and what the player is told: each act the cards, the shelf and the letters can send,
 * tried at several hours of scripted zoos and islands without doing it.
 *
 *   node tools/play/refused.ts zoo <ways of wise/zoo.ts> [seeds=4] [first=201]
 *   node tools/play/refused.ts isle <ways of wise/isle.ts> [seeds=4] [first=201] [days=14]
 *
 * On an island it also counts the presses that give much away (gives.ts), and those of them that ask nothing first: of the buttons before 2026-12-26 with OLD=1.
 *
 * A row for each button and each reason: how often it was refused of how often it was tried, and one of the sentences. A button with no
 * sentence is a "no" without a reason (day-4, D111: "a refusing noise, no word why").
 */
import type { SpeciesId } from '../../src/contract/park.ts'
import { loanMostM, tryAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { emptyPens } from '../../src/core/areas/empty.ts'
import { lent } from '../../src/core/areas/site.ts'
import type { IsleRun } from '../../src/core/areas/run.ts'
import { nextLand } from '../../src/core/areas/landPlayers.ts'
import { LOTS } from '../../src/core/data/areas.ts'
import { CABIN_KINDS, CABIN_ROUND, LINE_DRAW } from '../../src/core/data/gondola.ts'
import { FB_PLAYERS } from '../../src/core/data/frontBack.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { atItsRail } from '../../src/core/frontback/furnish.ts'
import { lineCells } from '../../src/core/frontback/lineAct.ts'
import { lookOfPen } from '../../src/core/frontback/corners.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { DAY_TICKS, ofDay } from '../../src/core/running/clock.ts'
import { eveningRefused } from '../../src/core/running/evening.ts'
import { lastDayRefused, type LastDayAsked } from '../../src/core/running/lastDay.ts'
import { lastDayPicks, lastDayView } from '../../src/core/view/lastDayView.ts'
import { MOVE_CLOCK } from '../../src/core/data/theMove.ts'
import { cashOf, type Run } from '../../src/core/running/state.ts'
import { saleSign, towerCard } from '../../src/core/view/fbView.ts'
import { towerTurned, withoutPost } from '../../src/core/view/lineView.ts'
import { liftedTo } from '../../src/core/view/coasterView.ts'
import { LAST_DAY_NO, noSays, purseOf } from '../../src/core/view/noWords.ts'
import { islePurse } from '../../src/core/areas/whyFew.ts'
import { isleNo } from '../../src/game/areas/isleNo.ts'
import { givesAway, isMuchGiven } from '../../src/game/areas/gives.ts'
import { ISLE_WAYS, playWise } from './wise/isle.ts'
import { WAYS, playWay } from './wise/zoo.ts'

/** One press: the card it is on, the button, and the act it sends. */
interface Press<A> { readonly on: string; readonly label: string; readonly act: A }

/** What the cards of a park's own things send, in the zoo and in an area alike. */
export function pressesOf(park: FbPark, isle: boolean): Press<Action>[] {
  const out: Press<Action>[] = [], add = (on: string, label: string, a: Action | null): void => { if (a) out.push({ on, label, act: a }) }
  for (const p of park.pens) {
    add('animal', 'its name, left empty', { type: 'rename', id: p.id, name: '' })
    add('animal', 'a colour', { type: 'paint', id: p.id, coat: FB_PLAYERS.coats.find((c) => c !== p.coat)! })
    add('animal', 'Sell', { type: 'sell', id: p.id, back: true })
    if (park.broken.includes(p.id)) add('animal', 'Mend it now', { type: 'mend', id: p.id })
    if (p.fence === 'wire') add('animal', 'Electric fence', { type: 'fence', id: p.id, fence: 'electric' })
    else if (isle) add('animal', 'Take the fence down', { type: 'fence', id: p.id, fence: 'wire' })
    if (towerCard(park, p.id).offer) add('animal', 'Viewing tower', { type: 'tower', id: p.id })
    add('animal', 'What it wants, at its rail', atItsRail(park, p.id))
    const look = lookOfPen(p)
    add('its pen', 'The walk too', { type: 'dress', id: p.id, look: { ...look, walk: { day: 0 } } })
    add('its pen', 'a colour', { type: 'dress', id: p.id, look: { ...look, fence: (look.fence + 1) % 3 } })
  }
  for (const l of park.lines ?? []) {
    const set = (label: string, s: Extract<Action, { type: 'line'; do: 'set' }>['set']): void => add('gondola', label, { type: 'line', do: 'set', id: l.id, set: s })
    set('its name, left empty', { name: '' })
    set('fare +', { fareM: (l.fareM ?? 0) + LINE_DRAW.fareStepM })
    set('cabins −', { cabins: l.cabins - 1 })
    set('cabins +', { cabins: l.cabins + 1 })
    for (const k of CABIN_KINDS) if (k !== l.cabin && park.round >= CABIN_ROUND[k]) set(`cabins of another kind`, { cabin: k })
    l.posts.forEach((q, i) => {
      if (q.what === 'mast') add('gondola', q.high ? 'a tower: Low' : 'a tower: High', towerTurned(l, i, !q.high))
      if (q.what !== 'station') add('gondola', q.what === 'mouth' ? 'Remove the tunnel' : 'Take the tower out', { type: 'line', do: 'lay', id: l.id, ring: l.ring, posts: withoutPost(park, l, i) })
    })
    add('gondola', 'Sell', { type: 'sell', id: l.id, back: true })
    if (!lineCells(l).length) throw new Error('a line on no ground')
  }
  for (const c of park.coasters ?? []) {
    const set = (label: string, s: Extract<Action, { type: 'coaster'; do: 'set' }>['set']): void => add('coaster', label, { type: 'coaster', do: 'set', id: c.id, set: s })
    set('its name, left empty', { name: '' })
    set('trains −', { trains: c.trains - 1 })
    set('trains +', { trains: c.trains + 1 })
    c.track.forEach((_, i) => { for (const by of [1, -1]) if (i < c.track.length - 1) add('coaster', by > 0 ? 'a piece: Higher' : 'a piece: Lower', liftedTo(c, i, by)) })
    add('coaster', 'Draw it on paper', { type: 'coaster', do: 'draw', id: c.id })
    add('coaster', 'Sell', { type: 'sell', id: c.id, back: true })
  }
  return out
}

interface Row { n: number; of: number; says: string; readonly all: Set<string> }
const rows = new Map<string, Row>(), tries = new Map<string, number>(), given = new Map<string, { n: number; asks: number; most: number }>()
const tried = (on: string, label: string, no: { readonly code: string; readonly says: string } | null): void => {
  const button = `${on}: ${label}`
  tries.set(button, (tries.get(button) ?? 0) + 1)
  if (!no) return
  const key = `${button} | ${no.code}`, r = rows.get(key) ?? { n: 0, of: 0, says: no.says, all: new Set<string>() }
  r.n++
  r.all.add(no.says)
  rows.set(key, r)
}

function zooHour(run: Run): void {
  const park: FbPark = { ...run.park, cashM: cashOf(run) }, purse = purseOf(run)
  const one = (p: Press<Action>): void => { const out = act(park, p.act); tried(p.on, p.label, out.ok ? null : { code: out.refusal.code, says: noSays(park, p.act, out.refusal, purse) }) }
  for (const p of pressesOf(park, false)) one(p)
  if (saleSign(park)) one({ on: 'sale sign', label: 'Buy the land', act: { type: 'land' } })
  if (run.stage !== 'closing') return
  if (park.sale) one({ on: 'packing list', label: 'Pack in a crate', act: { type: 'ahead' } })
  for (const c of park.coasters ?? []) one({ on: 'packing list', label: 'It goes along', act: { type: 'coaster', do: 'ship', id: c.id } })
  if (run.move && run.move.paid === null) tried('letter', 'Pay the lobbyists', cashOf(run) < MOVE_CLOCK.lobbyM ? { code: 'cash', says: noSays(park, null, { code: 'cash', priceM: MOVE_CLOCK.lobbyM, cashM: cashOf(run) }, purse) } : null)
  for (const p of park.pens) { const no = eveningRefused(run, { pen: p.id, ride: null, ahead: 1 }); tried('posters', 'Hang them', no && { code: no, says: '(on the button itself)' }) }
  // The town's last day: each click of its card, as it would be asked for then.
  const v = lastDayView(run, {})
  if (!v) return
  const day = (label: string, a: LastDayAsked): void => { const no = lastDayRefused(run, a); tried('last day', label, no && { code: no, says: no === 'cash' ? '(on the button itself)' : LAST_DAY_NO[no] }) }
  for (const w of v.who) for (const act of ['who', ...(w.at ? ['how'] : []), ...(w.at && w.at > 1 ? ['up'] : [])]) day(act, lastDayPicks(v, act, String(w.pen)))
  for (const s of v.sky) day('sky', lastDayPicks(v, 'sky', String(s.id)))
  for (const r of v.rides) day('ride', lastDayPicks(v, 'ride', String(r.id)))
  for (const m of v.months) day('month', lastDayPicks(v, 'month', String(m.ahead)))
  day('nothing on it', lastDayPicks(v, 'none', ''))
}

function isleHour(r: IsleRun): void {
  const { isle } = r, purse = islePurse(isle)
  const one = (on: string, label: string, a: AreaAct): void => { const out = tryAct(isle, a); tried(on, label, out.ok ? null : { code: out.refusal.code, says: isleNo(isle, a, out.refusal, purse) })
    // The page asks of every one of them (areasGame.ts doAct); before, only the cards of an animal and of a ride asked, and only of a sale.
    const g = out.ok ? givesAway(isle, a) : null
    if (isMuchGiven(g, isle.cashM)) { const key = `${on}: ${label}`, now = given.get(key) ?? { n: 0, asks: 0, most: 0 }; now.n++; if (!process.env.OLD || (label === 'Sell' && ['animal', 'gondola', 'coaster'].includes(on))) now.asks++; now.most = Math.max(now.most, g.animals); given.set(key, now) } }
  const land = nextLand(isle, 'squares')
  if (land !== null) one('island', 'Buy land', land.act)
  one('island', 'Larger planes', { do: 'planes' })
  one('island', 'Buy the town', { do: 'town' })
  if (isle.loanM < loanMostM(isle)) one('money', 'Borrow', { do: 'loan', take: true })
  if (isle.loanM > 0) one('money', 'Pay back', { do: 'loan', take: false })
  if (isle.party) one('letter', 'Yes', { do: 'party', yes: true })
  for (const l of isle.lost ?? []) if (l.seen) one('letter', 'Send men for it', { do: 'fetch', lost: l.key })
  for (const area of isle.areas) {
    const a = area.id
    for (const p of pressesOf(lent(area, isle.day), true)) one(p.on, p.label, { do: 'site', area: a, action: p.act })
    for (const p of area.site.pens) { one('animal', 'Pack in a crate', { do: 'crate', area: a, pen: p.id }); one('animal', 'A twin of it', { do: 'twin', area: a, pen: p.id }) }
    for (const s of area.resorts) one('resort', 'Sell', { do: 'pullDown', area: a, resort: s.id })
    if (area.nursery) one('nursery', 'Sell', { do: 'pullDown', area: a, resort: area.nursery.id })
    for (const b of area.site.buildings) if (b.kind === 'station') one('guard station', 'Sell', { do: 'site', area: a, action: { type: 'sell', id: b.id, back: true } })
    for (const g of area.ranges) {
      for (const l of LOTS) one('range', `Let ${l.kind} loose`, { do: 'lot', area: a, range: g.id, kind: l.kind })
      one('range', 'Open it up', { do: 'openUp', area: a, range: g.id })
      one('range', g.hunted ? 'Stop the hunting' : 'Let guests hunt', { do: 'hunt', area: a, range: g.id, on: !g.hunted })
      if (g.prey) one('range', 'Sell the herd', { do: 'clear', area: a, range: g.id, what: 'prey' })
      if (g.pack) one('range', 'Sell the pack', { do: 'clear', area: a, range: g.id, what: 'pack' })
    }
    if (area.sky) {
      one('net', 'A pteranodon', { do: 'flyer', area: a })
      for (const f of area.sky.flyers) one('net', 'Sell it', { do: 'sellFlyer', area: a, flyer: f.id })
      for (const m of area.sky.masts) one('net', 'Take the mast down', { do: 'mast', area: a, cell: m, down: true })
    }
    for (const y of area.brood?.young ?? []) { one('young one', 'Sell', { do: 'young', area: a, key: y.key, to: 'sell' }); one('young one', 'In a new pen', { do: 'young', area: a, key: y.key, to: 'crate' }) }
    for (const c of area.brood?.clutches ?? []) { one('eggs', 'Keep', { do: 'egg', area: a, clutch: c.key, egg: 0 }); one('eggs', 'Let it hatch', { do: 'hatch', area: a, clutch: c.key }) }
    for (const p of area.site.pens) for (const q of area.site.pens) if (p.id < q.id && p.species === q.species) one('match', 'Pair them', { do: 'pair', area: a, a: p.id, b: q.id })
    for (const e of emptyPens(area.site)) for (const s of new Set<SpeciesId>(LOTS.map((l) => l.kind as SpeciesId))) one('empty pen', 'New animals', { do: 'refill', area: a, pen: e.id, species: s })
  }
  for (const c of isle.crates) one('crate', 'Sell', { do: 'sellCrate', crate: c.key })
}

const [, , where = 'zoo', ways = where === 'zoo' ? 'wise' : 'sensible', seeds = '4', first = '201', days = '14'] = process.argv
let hours = 0
for (const way of ways.split(',')) for (let s = Number(first); s < Number(first) + Number(seeds); s++) {
  const at = (tick: number): boolean => ofDay(tick) % Math.floor(DAY_TICKS / 6) === 40
  if (where === 'zoo') playWay(s, way, WAYS[way]!, (run) => { if (at(run.tick) && !run.escape) { hours++; zooHour(run) } })
  else playWise(s, way, ISLE_WAYS[way]!, Number(days), (r) => { if (at(r.tick) && !r.escape && !r.cut) { hours++; isleHour(r) } })
}
const all = [...rows].map(([key, r]) => ({ key, ...r, of: tries.get(key.split(' | ')[0]!)! })).sort((a, b) => a.key.localeCompare(b.key))
console.log(`${where}, ${ways}, ${seeds} seeds from ${first}: ${hours} hours, ${[...tries.values()].reduce((a, b) => a + b, 0)} presses of ${tries.size} buttons; ${all.reduce((n, r) => n + r.n, 0)} refused, ${all.length} buttons and reasons, ${all.filter((r) => !r.says).length} of them without a word`)
for (const r of all) console.log(`${r.key.padEnd(58)} ${String(r.n).padStart(6)} of ${String(r.of).padEnd(7)} ${r.says || '(nothing)'}${r.all.size > 1 ? `   [${r.all.size} ways]` : ''}`)
if (given.size) { const sum = (k: 'n' | 'asks'): number => [...given.values()].reduce((n, g) => n + g[k], 0); console.log(`\ngive much away: ${sum('n')} presses of ${given.size} buttons, ${sum('n') - sum('asks')} of them ask nothing first`); for (const [k, g] of [...given].sort((a, b) => b[1].n - a[1].n)) console.log(`${k.padEnd(40)} ${String(g.n).padStart(5)}, ${g.n - g.asks} ask nothing, ${g.most} animals at most`) }
