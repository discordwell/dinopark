// What of a night's journey is met on more than one leg, and rare on each: node .audit/j/twice.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
let seen = false
const by = new Map<string, Map<string, number>>()
let j = cutJourney(isle)!.act.journey!
for (;;) {
  const act = layLeg(isle, j), leg = j.leg.kind === 'road' ? `road${j.seen.length}` : j.seen.at(-1)!
  const all = [...breachScenery(act.level, act.park, act.risk).entities, ...breachView({ ...act, breach: { ...act.breach, opening: null } }, []).entities]
  for (const e of all) { const k = `${e.asset}${e.variant !== undefined && /house|room|built|keeper/.test(e.asset) ? '' : ''}`; const m = by.get(k) ?? new Map(); m.set(leg, (m.get(leg) ?? 0) + 1); by.set(k, m) }
  const pieces = (act.level as any).houses ?? (act.level as any).built
  for (const p of (pieces?.pieces ?? pieces?.things ?? []) as any[]) { const k = `house:${p.kind ?? p.what ?? p.asset}`; const m = by.get(k) ?? new Map(); m.set(leg, (m.get(leg) ?? 0) + 1); by.set(k, m) }
  if (seen === false) { console.log(Object.keys((act.level as any).houses ?? {})); seen = true }
  if (j.leg.kind === 'road') { const to = goalsOf(j)[0]!; if (to === 'town') break; j = legAfter(isle, j, to) } else j = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] } as never, 'road')
}
for (const [k, m] of [...by].sort((a, b) => a[0].localeCompare(b[0]))) if (m.size > 1 && Math.max(...m.values()) <= 6) console.log(k.padEnd(30), [...m].map(([l, n]) => `${l} ${n}`).join(', '))
