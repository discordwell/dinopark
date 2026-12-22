// Measures the control screen's escapes (`?desk=2`, src/core/control) with scripted commanders: nobody at the desk, a
// first-timer, one who has understood it, and each of them giving one order otherwise. No browser and no picture: it says
// whether orders matter, never whether the screen reads (tools/proof/hand.ts is for that).
//
//   node tools/play/control.ts [--seeds=6] [--kinds=first,hunter,...] [--parks=young,late] [--bents] [--best]
//
// --best adds what the best hand could have done: at each of eight moments every order worth giving is tried to the end and the
// cheapest kept. It sees what will come, so it is a ceiling and not a player: how far it lies below the others says how much there
// is to be good at. Slow (seconds a play).
//
// young: ten zoos of a scripted follower, their first keepers just come and a round on; late: the three test parks.
import { REFERENCE_PARK_NAMES, referencePark } from '../../src/core/testing/referenceParks.ts'
import { ORDER, caseOf } from '../../src/core/control/cases.ts'
import { commander, type Bent, type CommanderName } from '../../src/core/control/commanders.ts'
import { giveOrder, playEscape, startEscape, stepEscape } from '../../src/core/control/escape.ts'
import { along, far, lengthOf, wayTo, type Spot } from '../../src/core/control/ground.ts'
import { resultOf, type EscapeResult } from '../../src/core/control/result.ts'
import { about, type Case, type CaseKind, type Order, type TimedOrder } from '../../src/core/control/state.ts'
import { ticks } from '../../src/core/data/control.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { parkAtRound } from '../../src/core/frontback/play.ts'

const flag = (name: string): string | undefined => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const seeds = Number(flag('seeds') ?? 6)
const kinds = (flag('kinds')?.split(',') ?? ORDER) as readonly CaseKind[]
const groups = (flag('parks') ?? 'young,late').split(',')
const PARKS: Readonly<Record<string, readonly FbPark[]>> = {
  young: groups.includes('young') ? [3, 7, 11, 16, 22].flatMap((s) => [2, 3].map((r) => parkAtRound(s, 'follower', r))) : [],
  late: REFERENCE_PARK_NAMES.map((n) => referencePark(n).park),
}
const PLAYERS: readonly (readonly [string, CommanderName, Bent])[] = process.argv.includes('--bents')
  ? [
      ['nobody', 'idle', {}],
      ['first-timer', 'first-timer', {}],
      ['  with rounds', 'first-timer', { arms: 'lethal' }],
      ['good', 'good', {}],
      ['  with rounds', 'good', { arms: 'lethal' }],
      ['  never evacuates', 'good', { evacuate: 'never' }],
      ['  evacuates at once', 'good', { evacuate: 'now' }],
      ['  no helicopter', 'good', { without: 'helicopter' }],
      ['  no keepers', 'good', { without: 'keepers' }],
    ]
  : [['nobody', 'idle', {}], ['first-timer', 'first-timer', {}], ['good', 'good', {}], ...(process.argv.includes('--best') ? [['the best hand', 'good', {}] as const] : [])]

/** The orders kept by trying each at its moment and playing on to the end without another. */
function bestHand(park: FbPark, c: Case): EscapeResult {
  let kept: TimedOrder[] = []
  const cost = (orders: readonly TimedOrder[]): number => { const r = resultOf(playEscape(park, c, orders)); return r.billM + r.hurt * 0.4 + r.menHurt * 0.2 }
  let least = cost(kept)
  for (const seconds of [2.5, 7, 12, 18, 25, 33, 43, 56]) for (let more = 0; more < 2; more++) {
    const tick = ticks(seconds)
    const e = startEscape(park, c)
    let next = 0
    while (!e.over && e.tick < tick) { while (next < kept.length && kept[next]!.tick <= e.tick) giveOrder(e, kept[next++]!.order); stepEscape(e) }
    if (e.over) break
    const out = e.guests.filter(about), b = e.beasts.filter((x) => x.fate === null)
    const spots: Spot[] = []
    for (const x of b) {
      const people = out.length ? out.reduce((n, g) => (far(g.at, x.shown) < far(n.at, x.shown) ? g : n)).at : e.doors[0]!
      const way = wayTo(e.ground, 'small', x.shown, people), long = lengthOf(x.shown, way)
      for (const share of [0.25, 0.55, 0.85]) spots.push(along(x.shown, [...way], long * share))
      spots.push(x.out)
    }
    spots.push(e.crowd, e.doors[0]!)
    const tries: Order[] = e.evacuated ? [] : [{ kind: 'evacuate' }]
    if (e.arms === 'stun' && tick > 0) tries.push({ kind: 'arms', arms: 'lethal' })
    for (const u of e.units) {
      if (u.grounded) continue
      for (const x of b) tries.push({ kind: 'send', unit: u.id, aim: { beast: x.id } })
      if (u.kind === 'team') for (const s of spots) tries.push({ kind: 'send', unit: u.id, aim: { spot: s } })
    }
    let best: TimedOrder | null = null
    for (const order of tries) { const n = cost([...kept, { tick, order }]); if (n < least - 0.02) { least = n; best = { tick, order } } }
    if (!best) break
    kept = [...kept, best]
  }
  return resultOf(playEscape(park, c, kept))
}

console.log('escape  park   commander            plays  guests hurt  men hurt  bill $M   seconds 10/50/90%   animals')
for (const kind of kinds) for (const group of groups) for (const [label, who, bent] of PLAYERS) {
  const parks = PARKS[group] ?? []
  const rs: EscapeResult[] = parks.flatMap((park) => Array.from({ length: group === 'late' ? seeds * 2 : seeds }, (_, s) => caseOf(park, kind, (s + 1) * 7919)).flatMap((c) => (c ? [label === 'the best hand' ? bestHand(park, c) : resultOf(playEscape(park, c, commander(who, bent)))] : [])))
  if (!rs.length) continue
  const mean = (f: (r: EscapeResult) => number): number => rs.reduce((n, r) => n + f(r), 0) / rs.length
  const secs = rs.map((r) => r.seconds).sort((a, b) => a - b)
  const at = (p: number): number => secs[Math.floor(p * (secs.length - 1))]!
  const fates = new Map<string, number>()
  for (const r of rs) for (const a of r.animals) fates.set(a.fate, (fates.get(a.fate) ?? 0) + 1)
  console.log(`${kind.padEnd(7)} ${group.padEnd(6)} ${label.padEnd(20)} ${String(rs.length).padStart(5)}  ${mean((r) => r.hurt).toFixed(1).padStart(11)}  ${mean((r) => r.menHurt).toFixed(1).padStart(8)}  ${mean((r) => r.billM).toFixed(2).padStart(7)}   ${`${at(0.1)}/${at(0.5)}/${at(0.9)}`.padStart(16)}   ${[...fates].map(([f, n]) => `${f} ${n}`).join(', ')}`)
}
