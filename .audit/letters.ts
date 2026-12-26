// what is written to one who does everything he is asked, day by day: node .audit/letters.ts SEED [DAYS built=8] [until=32]
import { landingZoo } from '../src/core/areas/zoo.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { partyComes, partyNoon } from '../src/core/areas/partyAsks.ts'
import { standing, wroteAs } from '../src/core/areas/parties.ts'
import { PARTY_COSTS, PARTY_FROM, PARTY_SAYS, PARTY_SHORT, PARTY_THANKS } from '../src/core/view/partyWords.ts'
import type { Isle } from '../src/core/areas/state.ts'

const [seed = 3, built = 8, until = 32] = process.argv.slice(2).map(Number)
let isle: Isle = playIsle(seed, landingZoo(seed), 'sensible', built, { breeds: 'goal' }).isle
console.log('built', isle.areas.map((a) => `${a.id} ${a.site.pens.length}`).join(', '), 'parties so far', JSON.stringify(isle.parties))
isle = { ...isle, cashM: 900, letter: { ...isle.letter, open: 99 } }
for (let day = built; day < until; day++) {
  const t = Date.now()
  isle = partyComes({ ...isle, day }).isle
  const dawn = isle.party !== undefined
  if (!dawn) isle = partyNoon(isle).isle
  const p = isle.party, ms = Date.now() - t
  if (!p) { console.log(`day ${day + 1}: nobody (${ms} ms)`); continue }
  const names = p.who.map((w) => standing(isle, w)?.pen.name ?? '?')
  console.log(`day ${day + 1}, ${dawn ? 'dawn' : 'noon'} (${ms} ms) ${p.said ?? `${p.kind} ${p.how ?? ''} ${p.nth} ${p.friend ? 'friend' : ''}`} +$${p.paysM}M\n   ${PARTY_FROM(p)}: ${PARTY_SAYS(p, names)}\n   ${PARTY_COSTS(p, null)}\n   [${PARTY_SHORT(p, names, day + 1)}]\n   ${PARTY_THANKS(p, names)}`)
  const { party: _, ...rest } = isle, said = wroteAs(p)
  isle = { ...rest, parties: [...(isle.parties ?? []), { kind: p.kind, day: day + 1, how: 'met', who: p.who, ...(p.friend ? { friend: p.friend } : {}), ...(said ? { said } : {}) }] }
}
