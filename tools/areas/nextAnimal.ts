// Is the animal the Guests window names the best he can have? (seen-and-said, M 4: "One more gallimimus +46" beside a goal that asks for a third kind, and the stegosaurus brought 108; 2026-12-30)
//   node tools/areas/nextAnimal.ts zoos 1-24 [--list] [--buy] [--jobs=2]      every morning of the zoos of scripted builders till the last goal, and each moment a goal is met and its party would see more
//   node tools/areas/nextAnimal.ts isles 1-12 [--list] [--jobs=2]     three mornings of scripted islands
// Best: of the animals he can pay for within a month (noWords.ts soonM), with the way to it, the one that brings most by the rules' own reading on the gold the hand shows for it, all of them set down.
// --buy: the one that is named bought by a click of his own, in a copy of the zoo, and three months played on with it and without.
// "goal": a party would come to see more kinds than he has, and the window names one he has. "number": what the row says is not what the same animal brings once it is bought. "bar": the line of the bar names another.
import { spawn } from 'node:child_process'
import type { SpeciesId } from '../../src/contract/park.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import { W, openTo, sideOf, type FbPark } from '../../src/core/frontback/park.ts'
import { bestTurn } from '../../src/core/view/bestTurn.ts'
import { roomLeft } from '../../src/core/running/advice.ts'
import { MONTH_TICKS, ofMonth } from '../../src/core/running/clock.ts'
import { shows } from '../../src/core/running/further.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { dueM } from '../../src/core/running/rounds.ts'
import { drawsOf } from '../../src/core/running/sights.ts'
import { enter, tickRun } from '../../src/core/running/step.ts'
import { cashOf, type Run } from '../../src/core/running/state.ts'
import { FB_IDLE, fbFrame, heldThere } from '../../src/core/view/fbView.ts'
import { goodSpot } from '../../src/core/view/goodSpot.ts'
import { purseOf, soonM } from '../../src/core/view/noWords.ts'
import { buyNow, largest, nextAnimal, shortZoo } from '../../src/core/view/whyGuests.ts'
import { forSale } from '../../src/core/areas/bred.ts'
import { islePurse, lossesOn } from '../../src/core/areas/whyFew.ts'
import { bestOf } from '../../src/core/areas/places.ts'
import { handServed } from '../../src/core/areas/servedOn.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { LENT_M } from '../../src/core/areas/site.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

interface Can { readonly s: SpeciesId; readonly guests: number; readonly priceM: number; readonly had: boolean }
/** One morning. `all`: every kind that is for sale and has ground; `said`: the row's number; `asks`: a goal wants more kinds; `bar`: whom the line of the bar names. */
interface Morning { readonly of: string; readonly cashM: number; readonly soonM: number; readonly all: readonly Can[]; readonly named: SpeciesId | null; readonly said: number; readonly asks: boolean; readonly bar: SpeciesId | null; readonly ms: number; readonly bought?: Bought | null }
/** What came of a click of his own on it, with the money there: guests more by the rules at once, and of those who came in the third month after, held against the same zoo without it; null where somebody got out and nobody sat at the desk. */
interface Bought { readonly rules: number; readonly third: number | null }
const BUYS = process.argv.includes('--buy')
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]

/** The animal the bar's line names, as runGame.ts comes to it. */
function barOf(run: Run): SpeciesId | null {
  const park: FbPark = { ...run.park, cashM: cashOf(run) }, { need } = fbFrame(park, { ...FB_IDLE, next: () => nextAnimal(run)?.species })
  return need.kind === 'animal' ? (need.scene ? null : need.species) : need.kind === 'open' || (need.kind === 'land' && roomLeft(park)) ? buyNow(run)?.species ?? null : null
}
function zooMorning(run: Run, of: string): Morning {
  const { park } = run, from = performance.now(), row = shortZoo(run).find((x) => x.species), ms = performance.now() - from, rich: FbPark = { ...park, cashM: 1e6 }
  const all = KINDS.filter((s) => FB_SPECIES[s].round <= openTo(park)).flatMap((s): Can[] => {
    // As it goes down out of the hand, with the ways that are laid for it.
    const at = goodSpot(park, s), held = { kind: 'part', part: { type: 'pen', species: s, fence: 'wire' }, prefers: 'plain' } as const, turn = at && bestTurn(park, held, at.corner + (sideOf(s) >> 1) * (W + 1), at.turn, (was, is) => drawsOf(is) - drawsOf(was)), now = at && heldThere(park, held, at.corner, turn!).preview, out = at && (now!.ok ? now! : heldThere(rich, held, at.corner, turn!).preview)
    return out?.ok ? [{ s, guests: drawsOf(out.after) - drawsOf(park), priceM: out.priceM, had: park.pens.some((p) => p.species === s) }] : []
  })
  const want = run.further?.shown === undefined ? run.further?.want : undefined, kinds = want?.kind === 'kinds' ? shows(run, want) : null
  return { of, cashM: cashOf(run), soonM: soonM(purseOf(run), dueM(run)), all, named: row?.species ?? null, said: row?.guests ?? 0, asks: kinds !== null && kinds.has < kinds.of, bar: barOf(run), ms, ...(BUYS && row ? { bought: bought(run, row.species!) } : {}) }
}
function bought(run: Run, species: SpeciesId): Bought | null {
  const at = goodSpot(run.park, species)!, it = structuredClone(run) as Run, without = structuredClone(run) as Run, months = run.past.length + 3
  for (const r of [it, without]) r.flowM += 60
  if (!enter(it, { tick: it.tick, kind: 'act', action: { type: 'pen', species, corner: at.corner, turn: at.turn, fence: 'wire' } })) return null
  const rules = drawsOf(it.park) - drawsOf(run.park)
  for (const r of [it, without]) for (let i = 0; i < 3 * MONTH_TICKS; i++) tickRun(r)
  const a = it.past[months - 1], b = without.past[months - 1]
  return { rules, third: a && b ? a.guests - b.guests : null }
}
function isleMorning(isle: Isle, of: string): Morning {
  const from = performance.now(), row = largest(lossesOn(isle), new Proxy({}, { get: () => () => '' }) as never).find((x) => x.species), ms = performance.now() - from
  const all = KINDS.flatMap((s): Can[] => {
    const had = isle.areas.some((a) => a.site.pens.some((p) => p.species === s))
    const there = isle.areas.flatMap((a): Can[] => {
      const steps = bestOf({ ...isle, cashM: LENT_M }, a.id, handServed(isle, { part: { pen: s, genes: forSale(isle, s) }, ignore: -1, act: (at, corner, turn) => ({ do: 'site', area: at, action: { type: 'pen', species: s, corner, turn, fence: 'wire' } }) }, 'plain'), 60, null, true)
      for (;;) { const x = steps.next(); if (x.done) return x.value ? [{ s, guests: x.value.way.tried.wanted, priceM: x.value.way.tried.priceM, had }] : [] }
    })
    return there.sort((a, b) => b.guests - a.guests).slice(0, 1)
  })
  return { of, cashM: isle.cashM, soonM: soonM(islePurse(isle)), all, named: row?.species ?? null, said: row?.guests ?? 0, asks: false, bar: null, ms }
}
function mornings(what: string, seed: number): readonly Morning[] {
  const out: Morning[] = []
  if (what === 'zoos') {
    const builder = (['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[])[seed % 4]!
    let met = -1
    playRunning(seed, builder, { days: 24, onTick: (run) => {
      const asks = run.further !== undefined && run.further.round > met
      if (asks) met = run.further!.round
      if ((asks || ofMonth(run.tick) === 0) && run.stage === 'rounds' && !run.escape && !run.cut) out.push(zooMorning(run, `${seed} ${builder} month ${run.park.day + 1}${asks ? ', a goal met' : ''}`))
    } })
  } else {
    const at = new Map<number, Isle>(), squares = seed % 2 === 1
    playIsle(seed, landingZoo(seed), squares ? 'squares' : 'sensible', 20, { breeds: squares ? 'none' : 'goal', keepers: 'tunnel', onTick: ({ isle }) => { if ([5, 11, 19].includes(isle.day) && !at.has(isle.day)) at.set(isle.day, isle) } })
    for (const [day, isle] of at) out.push(isleMorning(isle, `${seed} ${squares ? 'squares' : 'sensible'} month ${day + 1}`))
  }
  return out
}

const args = process.argv.slice(2), [what = 'zoos', seeds = '1-2'] = args.filter((x) => !x.startsWith('--')), jobs = Number(args.find((x) => x.startsWith('--jobs='))?.slice(7) ?? 2)
if (args.includes('--one')) for (const m of mornings(what, Number(seeds))) console.log(JSON.stringify(m))
else {
  const [a, b] = seeds.split('-').map(Number) as [number, number?], todo = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), told: Morning[][] = []
  const child = (n: number): Promise<Morning[]> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [process.argv[1]!, what, String(n), '--one', ...(BUYS ? ['--buy'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => { text += d })
    p.on('close', (code) => (code === 0 ? done(text.split('\n').filter(Boolean).map((l) => JSON.parse(l) as Morning)) : fail(new Error(`${what} ${n}: exit ${code}`))))
  })
  let next = 0
  await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, async () => { for (let i = next++; i < todo.length; i = next++) told[i] = await child(todo[i]!) }))
  const all = told.flat(), n0 = Math.round
  const of = (m: Morning, s: SpeciesId | null): Can | undefined => m.all.find((c) => c.s === s)
  const bestOf_ = (m: Morning, c: (x: Can) => boolean = () => true): Can | undefined => m.all.filter((x) => c(x) && x.priceM <= m.soonM && x.guests >= 3).sort((p, q) => q.guests - p.guests)[0]
  const say = (c: Can | undefined): string => (c ? `${c.s} +${n0(c.guests)} for ${c.priceM.toFixed(1)}${c.had ? ' (has one)' : ''}` : 'none')
  const some = all.filter((m) => m.named && bestOf_(m))
  const kinds: readonly (readonly [string, (m: Morning) => boolean])[] = [
    ['another of those he can soon have brings more', (m) => n0(bestOf_(m)!.guests) > n0(of(m, m.named)?.guests ?? 0)],
    ['  by a tenth or more', (m) => bestOf_(m)!.guests * 0.9 > (of(m, m.named)?.guests ?? 0)],
    ['named one he can not have within the month, and he could have another', (m) => (of(m, m.named)?.priceM ?? 0) > m.soonM],
    ['the row’s number is not what it brings once it is bought', (m) => Math.abs(m.said - (of(m, m.named)?.guests ?? 0)) > 1],
    ['the goal asks for more kinds', (m) => m.asks],
    ['  and it names one he has', (m) => m.asks && of(m, m.named)?.had === true],
    ['  and a new kind is to be had soon', (m) => m.asks && of(m, m.named)?.had === true && bestOf_(m, (c) => !c.had) !== undefined],
    ['the bar names an animal', (m) => m.bar !== null],
    ['  and it is another', (m) => m.bar !== null && m.bar !== m.named],
  ]
  if (args.includes('--list')) for (const m of some) if (kinds.some(([k, is], i) => ![4, 7].includes(i) && is(m) && k)) console.log(`  ${m.of}: has ${m.cashM.toFixed(1)}, soon ${m.soonM.toFixed(1)}; named ${say(of(m, m.named))} (says ${m.said}); best ${say(bestOf_(m))}${m.asks ? `; the goal wants kinds, new ${say(bestOf_(m, (c) => !c.had))}` : ''}${m.bar ? `; bar ${m.bar}` : ''}`)
  const ms = all.map((m) => m.ms).sort((p, q) => p - q), lost = some.reduce((n, m) => n + Math.max(0, bestOf_(m)!.guests - (of(m, m.named)?.guests ?? 0)), 0)
  console.log(`\n${what} ${seeds}: ${all.length} moments; the window names an animal on ${all.filter((m) => m.named).length}, there is one to be had on ${all.filter((m) => bestOf_(m)).length}, both on ${some.length}`)
  for (const [k, is] of kinds) console.log(`${String(some.filter(is).length).padStart(5)}  ${k}`)
  console.log(`guests the best would have brought over the one named: ${n0(lost)}, ${(lost / Math.max(1, some.length)).toFixed(1)} a time\nthe reading: ${n0(ms[ms.length >> 1] ?? 0)} ms in the middle, ${n0(ms[Math.floor(ms.length * 0.9)] ?? 0)} ms at nine of ten, ${n0(ms.at(-1) ?? 0)} ms at the most`)
  if (BUYS) {
    const got = all.flatMap((m) => (m.bought ? [{ said: m.said, ...m.bought }] : [])), share = got.flatMap((g) => (g.said >= 20 && g.third !== null ? [g.third / g.said] : [])).sort((p, q) => p - q)
    console.log(`bought: ${got.length}, refused ${all.filter((m) => m.bought === null).length}; the rules say another number on ${got.filter((g) => Math.abs(g.rules - g.said) > 1).length}; in the third month came ${n0(share[share.length >> 1]! * 100)}% of the number in the middle, ${n0(share[share.length >> 2]! * 100)}% to ${n0(share[(share.length * 3) >> 2]! * 100)}% in the middle half`)
  }
}
