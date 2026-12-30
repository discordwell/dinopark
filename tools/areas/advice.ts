// How often is the place the game itself marks as the best one of which its own hint says something in red, that another place would spare him? (jobs-3, H 1, 2026-12-29)
//   node tools/areas/advice.ts isles 1-40 [--list] [--tunnels]     every kind of building and animal in every zone of scripted islands, and a yard for each that is hungry; --tunnels: of players who dig
//                                                      them, each thing set down as the hand does it then: all round, or at the back
//   node tools/areas/advice.ts zoos 1-24 [--list]      every animal for sale in the zoos of scripted builders, on some morning of theirs
// "red": the hint names a fault there (core/areas/faults.ts); "spared": some other place in the zone does as much and has none; "worse": some other place has fewer.
// "unfed": a yard for a hungry one that does not feed it, where another place would. A row of sums at the end, as JSON.
import type { SpeciesId } from '../../src/contract/park.ts'
import { FB_SPECIES, TUNNELS } from '../../src/core/data/frontBack.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { TURNS, cellOf, sideOf, type Turn } from '../../src/core/frontback/park.ts'
import { preview } from '../../src/core/frontback/hand.ts'
import { tryAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { ownedOf } from '../../src/core/areas/bred.ts'
import { findOffer, newResort } from '../../src/core/areas/hostOffer.ts'
import { takenUp } from '../../src/core/areas/newPairs.ts'
import { handServed, servedOn } from '../../src/core/areas/servedOn.ts'
import { takersOf } from '../../src/core/areas/takers.ts'
import { viewHelps } from '../../src/core/areas/viewHelps.ts'
import { faultsOf, type Fault } from '../../src/core/areas/faults.ts'
import { fitCorners, type Part } from '../../src/core/areas/fits.ts'
import { findPlace, type Found, type InHand } from '../../src/core/areas/places.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { goodSpot } from '../../src/core/view/goodSpot.ts'
import { handSays } from '../../src/core/view/runView.ts'
import { richOf } from '../../src/core/view/bestTurn.ts'

const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), list = process.argv.includes('--list'), tunnels = process.argv.includes('--tunnels')
TUNNELS.offered = tunnels
/** As it goes down from the hand. */
const as = (isle: Isle, a: AreaAct): AreaAct => (tunnels ? servedOn(isle, a) : a)
const [what = 'isles', seeds = '1-2'] = args, [a, b] = seeds.split('-').map(Number) as [number, number?]
interface Sum { asked: number; marked: number; red: number; spared: number; worse: number; unfed: number; costs: number; faults: Record<string, number>; ms: number[] }
const sums = new Map<string, Sum>()
const sumOf = (kind: string): Sum => { let s = sums.get(kind); if (!s) sums.set(kind, (s = { asked: 0, marked: 0, red: 0, spared: 0, worse: 0, unfed: 0, costs: 0, faults: {}, ms: [] })); return s }

interface Asked { readonly kind: string; readonly hand: InHand & { readonly whom?: number } }
const site = (action: (corner: number, turn: Turn) => object): InHand['act'] => (area, corner, turn) => ({ do: 'site', area, action: action(corner, turn) as never })
function asks(isle: Isle, id: HeartId): Asked[] {
  const area = areaOf(isle, id)!, kept = readIsle(isle).areas.find((x) => x.area.id === id)!.site.pens
  const pen = (s: SpeciesId): Asked => ({ kind: 'animal', hand: { part: { pen: s }, ignore: -1, act: site((corner, turn) => ({ type: 'pen', species: s, corner, turn, fence: 'wire' })) } })
  const house = (kind: 'yard' | 'station', whom?: number): Asked => ({ kind: whom === undefined ? kind : 'yard for one', hand: { part: { building: true }, ignore: -1, kind, ...(whom === undefined ? {} : { whom }), act: site((corner, turn) => ({ type: 'building', kind, corner, turn })) } })
  return [
    ...(Object.keys(FB_SPECIES) as SpeciesId[]).map(pen), house('yard'), house('station'), ...kept.filter((p) => !p.kept).map((p) => house('yard', p.pen.id)),
    { kind: 'hotel', hand: { part: { resort: true }, ignore: -1, act: (at, corner, turn) => ({ do: 'resort', area: at, corner, turn }) } },
    ...area.resorts.filter((r) => !r.given).map((r): Asked => ({ kind: 'hotel moved', hand: { part: { resort: true }, ignore: r.id, act: (at, corner, turn) => ({ do: 'resort', area: at, corner, turn, moving: r.id }) } })),
    ...(area.brood ? [] : [{ kind: 'nursery', hand: { part: { nursery: true } as Part, ignore: -1, act: (at: HeartId, corner: number, turn: Turn) => ({ do: 'nursery' as const, area: at, corner, turn }) } }]),
  ]
}
/** The fewest faults anywhere in the zone but where it stands now, looked for till a place has none; Infinity where it stands nowhere. */
function least(rich: Isle, id: HeartId, { hand }: Asked, own: number, does: (f: readonly Fault[]) => boolean): number {
  let few = Infinity
  const now = areaOf(rich, id)!.resorts.find((r) => r.id === hand.ignore)?.corner
  for (const turn of TURNS) for (const corner of fitCorners(areaOf(rich, id)!, hand.part, turn, hand.ignore)) {
    if (corner === now) continue
    const t = tryAct(rich, as(rich, hand.act(id, corner, turn)))
    if (!t.ok) continue
    const f = faultsOf(t, id, own, hand.whom)
    if (does(f)) few = Math.min(few, f.length)
    if (few === 0) return 0
  }
  return few
}
function isle(seed: number): void {
  const days = [6, 11, 16, 22][seed % 4]!, squares = seed % 2 === 1
  const now = playIsle(seed, landingZoo(seed), squares ? 'squares' : 'sensible', days, { breeds: squares ? 'none' : 'goal', keepers: tunnels ? 'tunnel' : 'back' }).isle, rich: Isle = { ...now, cashM: 1e6 }
  for (const area of now.areas) for (const plain of asks(now, area.id)) {
    const q: Asked = { ...plain, hand: { ...plain.hand, ...handServed(now, plain.hand) } }
    const s = sumOf(q.kind), from = performance.now(), steps = findPlace(now, area.id, q.hand)
    let found: Found
    for (;;) { const step = steps.next(); if (step.done) { found = step.value; break } }
    s.ms.push(performance.now() - from)
    s.asked++
    const { best } = found, own = q.hand.ignore >= 0 ? q.hand.ignore : area.site.nextId, pen = 'pen' in q.hand.part
    if (!best || (pen && best.way.fed === 0)) continue
    s.marked++
    const t = tryAct(rich, as(rich, q.hand.act(area.id, best.corner, best.turn)))
    if (!t.ok) { console.log(`  ${seed} ${area.id} ${q.kind}: the best place is refused: ${t.refusal.code}`); continue }
    const faults = faultsOf(t, area.id, own, q.hand.whom)
    for (const f of faults) s.faults[f] = (s.faults[f] ?? 0) + 1
    if (!faults.length) continue
    s.red++
    if (faults.includes('costs')) s.costs++
    const few = least(rich, area.id, q, own, (f) => !f.includes('hungry')), fed = faults.includes('hungry') && Number.isFinite(few)
    if (few === 0) s.spared++
    else if (few < faults.length) s.worse++
    if (fed) s.unfed++
    if (list) console.log(`  ${seed} ${area.id} ${q.kind}${'pen' in q.hand.part ? ` ${q.hand.part.pen}` : ''}: ${faults.join(', ')}; elsewhere ${few}`)
  }
  // One of his on its way to another zone, whichever that is; the hotel the manager speaks of; and what a hotel's card offers for a better view.
  const told = (kind: string, id: HeartId, act: AreaAct, own: number, few: () => number, ms: number): void => {
    const s = sumOf(kind), t = tryAct(rich, as(rich, act))
    s.asked++
    s.marked++
    s.ms.push(ms)
    const faults = t.ok ? faultsOf(t, id, own) : []
    if (!t.ok) { console.log(`  ${seed} ${id} ${kind}: refused: ${t.refusal.code}`); return }
    for (const f of faults) s.faults[f] = (s.faults[f] ?? 0) + 1
    if (!faults.length) return
    s.red++
    if (faults.includes('costs')) s.costs++
    const n = few()
    if (n === 0) s.spared++
    else if (n < faults.length) s.worse++
    if (list) console.log(`  ${seed} ${id} ${kind}: ${faults.join(', ')}; elsewhere ${n}`)
  }
  const all = <T>(steps: Generator<unknown, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value } }
  for (const who of ownedOf(now, 1).filter((o) => o.at.kind === 'pen').filter((_, i) => i % 4 === 0)) {
    const at = who.at as { readonly area: HeartId; readonly pen: number }, from = performance.now()
    const over = (id: HeartId): InHand => handServed(now, { ...takenUp(now, who, id)!.hand }), { best } = all(takersOf(now, at.area, { over, field: () => null, empty: () => null }))
    if (best) told('to another zone', best.area, over(best.area).act(best.area, best.place.corner, best.place.turn), areaOf(now, best.area)!.site.nextId, () => Math.min(...now.areas.filter((a) => a.id !== at.area).map((a) => least(rich, a.id, { kind: '', hand: over(a.id) }, a.site.nextId, (f) => !f.includes('hungry')))), performance.now() - from)
  }
  const from = performance.now(), offer = all(findOffer(now))
  if (offer) told('hotel offered', offer.area, newResort().act(offer.area, offer.place.corner, offer.place.turn), areaOf(now, offer.area)!.site.nextId, () => Math.min(...now.areas.map((a) => least(rich, a.id, { kind: '', hand: newResort() }, a.site.nextId, () => true))), performance.now() - from)
  for (const a of now.areas) for (const h of a.resorts) for (const v of viewHelps(rich, a.id, h.id)) told('better view', a.id, v.species ? { do: 'site', area: a.id, action: { type: 'pen', species: v.species, corner: v.place.corner, turn: v.place.turn, fence: 'wire' } } : { do: 'resort', area: a.id, corner: v.place.corner, turn: v.place.turn, moving: h.id }, v.species ? a.site.nextId : h.id, () => NaN, 0)
}
function zoo(seed: number): void {
  const builder = (['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[])[seed % 4]!, { run } = playRunning(seed, builder, { days: [2, 4, 7, 10, 14, 18][seed % 6]!, leaves: true }), rich = richOf(run.park)
  for (const species of Object.keys(FB_SPECIES) as SpeciesId[]) {
    if (FB_SPECIES[species].round > run.park.round) continue
    const s = sumOf('animal in the zoo'), from = performance.now(), gold = goodSpot(run.park, species)
    s.ms.push(performance.now() - from)
    s.asked++
    if (!gold?.fed) continue
    s.marked++
    const redAt = (corner: number, turn: Turn): string[] | null => {
      const held = { kind: 'part', part: { type: 'pen', species, fence: 'wire' } } as const, pr = preview(rich, { type: 'pen', species, corner, turn, fence: 'wire' })
      // That another of its kind brings fewer is so wherever it stands.
      return pr.ok ? handSays(run, rich, { corner, side: sideOf(species), turn, held, preview: pr }, true, true).filter((l) => l.bad && l.icon !== 'same').map((l) => l.icon ?? l.text) : null
    }
    const faults = redAt(gold.corner, gold.turn) ?? ['refused']
    for (const f of faults) s.faults[f] = (s.faults[f] ?? 0) + 1
    if (!faults.length) continue
    s.red++
    let few = Infinity
    for (let y = 0; y < 20 && few > 0; y++) for (let x = 0; x < 30 && few > 0; x++) for (const turn of TURNS) { const f = redAt(cellOf(x, y), turn); if (f && !f.includes('bowl')) few = Math.min(few, f.length) }
    if (few === 0) s.spared++
    else if (few < faults.length) s.worse++
    if (list) console.log(`  ${seed} ${builder} day ${run.park.day} ${species}: ${faults.join(', ')}; elsewhere ${few}`)
  }
}
for (let seed = a; seed <= (b ?? a); seed++) (what === 'zoos' ? zoo : isle)(seed)
for (const [kind, s] of sums) { const ms = [...s.ms].sort((p, q) => p - q); console.log(JSON.stringify({ kind, ...s, ms: { middle: Math.round(ms[ms.length >> 1]!), most: Math.round(ms.at(-1)!) } })) }
