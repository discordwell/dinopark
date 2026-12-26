/**
 * What the letters ask, set beside what he has as each is opened: how far off the ask is that morning, the day it is met, how long before its
 * date, and how many are never met. For the island's letters and for the zoo's.
 *
 *   node tools/play/wise/asks.ts isle <ways of isle.ts> [seeds=24] [first=201] [days=20]
 *   node tools/play/wise/asks.ts zoo <ways of zoo.ts> [seeds=24] [first=201]
 *   node tools/play/wise/asks.ts table FILE...      the table of either's lines
 */
import { readFileSync } from 'node:fs'
import { LETTERS } from '../../../src/core/data/areas.ts'
import { ROUNDS } from '../../../src/core/data/frontBack.ts'
import { readIsle } from '../../../src/core/areas/reading.ts'
import { comingTo } from '../../../src/core/areas/run.ts'
import { letterNow } from '../../../src/core/areas/state.ts'
import { askOf } from '../../../src/core/running/rounds.ts'
import { drawsOf } from '../../../src/core/running/sights.ts'
import { ISLE_WAYS, playWise } from './isle.ts'
import { WAYS, playWay } from './zoo.ts'

/** One ask: what was here and what would be by itself as it was opened; `day` 0: never met. */
interface Asked { readonly id: string; readonly ask: number; readonly paysM: number; readonly opened: number; readonly due: number; readonly had: number; readonly comes: number; day: number; how: string }

/** One who wants something else than guests: what it pays, what it costs, and how it ended. */
interface PartyRow { readonly kind: string; readonly way?: string; readonly on: number; readonly by: number; readonly paysM: number; readonly costM: number; readonly fewer: number; how: string }

function isleAsks(seed: number, way: string, days: number): { readonly rows: readonly Asked[]; readonly big: number; readonly taken: number; readonly guests: readonly number[]; readonly parties: readonly PartyRow[] } {
  const rows: Asked[] = [], parties: PartyRow[] = []
  let open = -1, decided = 0, over = 0
  const g = playWise(seed, way, ISLE_WAYS[way]!, days, (r) => {
    const { isle } = r, l = letterNow(isle)
    if (l && isle.letter.open !== open) {
      open = isle.letter.open
      rows.push({ id: l.id, ask: l.ask, paysM: l.paysM, opened: isle.day + 1, due: isle.letter.by, had: Math.round(isle.guests), comes: Math.round(Math.min(comingTo(r), readIsle(isle).guests)), day: 0, how: 'open' })
    }
    if (isle.party && isle.party.on !== parties.at(-1)?.on) { const p = isle.party; parties.push({ kind: p.kind, ...(p.how ? { way: p.how } : {}), on: p.on, by: p.by, paysM: p.paysM, costM: p.costM, fewer: p.fewer ?? 0, how: 'open' }) }
    if ((isle.parties?.length ?? 0) > over) { const row = parties[over++]; if (row) row.how = isle.parties!.at(-1)!.how }
    for (; decided < isle.letter.decided.length; decided++) {
      const d = isle.letter.decided[decided]!, row = rows.find((x) => x.id === d.id)
      if (row) { row.how = d.how; row.day = d.how === 'missed' ? 0 : isle.day + 1 }
    }
  })
  return { rows, big: g.ripe, taken: g.taken, guests: g.rows.map((x) => x.guests), parties }
}

function zooAsks(seed: number, way: string): readonly Asked[] {
  const rows: Asked[] = []
  let round = -1
  const { run } = playWay(seed, way, WAYS[way]!, (r) => {
    const ask = askOf(r)
    if (ask === null || r.park.round === round) return
    round = r.park.round
    rows.push({ id: ROUNDS[round]!.partyId, ask, paysM: 0, opened: r.park.day + 1, due: r.park.deadline, had: r.past.at(-1)?.guests ?? 0, comes: Math.round(drawsOf(r.park)), day: 0, how: 'open' })
  })
  for (const d of run.park.record) { const row = rows[d.round]; if (row) { row.how = d.met ? (d.bridged ? 'bridged' : d.late ? 'late' : 'met') : 'missed'; row.day = d.met ? d.day : 0 } }
  return rows
}

const mid = (xs: readonly number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[s.length >> 1]! : NaN }
const of = (xs: readonly number[]): string => { const s = [...xs].sort((a, b) => a - b); return s.length ? `${mid(s)} (${s[Math.floor(s.length * 0.1)]}..${s[Math.min(s.length - 1, Math.floor(s.length * 0.9))]})` : '-' }
function table(files: readonly string[]): void {
  const games = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as { where: string; way: string; seed: number; rows: Asked[]; big?: number; taken?: number; guests?: number[]; parties?: PartyRow[] }))
  for (const key of [...new Set(games.map((g) => `${g.where} ${g.way}`))]) {
    const own = games.filter((g) => `${g.where} ${g.way}` === key), all = own.flatMap((g) => g.rows), over = all.filter((r) => r.how !== 'open')
    const share = (n: number, m: number): string => `${n} of ${m}${m ? ` (${Math.round((100 * n) / m)}%)` : ''}`
    console.log(`\n${key}: ${own.length} games. Met by the first date ${share(over.filter((r) => r.how === 'met').length, over.length)}, later ${over.filter((r) => r.how === 'late' || r.how === 'bridged').length}, never ${share(over.filter((r) => r.how === 'missed').length, over.length)}; met on the day it was opened ${share(over.filter((r) => r.day === r.opened).length, over.length)}${own[0]!.big !== undefined ? `; the big one on day ${of(own.flatMap((g) => (g.big ? [g.big] : [])))}, none yet in ${own.filter((g) => !g.big).length}; taken ${of(own.map((g) => Math.round(g.taken ?? 0)))}; guests by dawn 4, 7, 11, 16: ${[3, 6, 10, 15].map((d) => mid(own.map((g) => g.guests?.[d - 1] ?? NaN))).join(' ')}` : ''}`)
    console.log('letter | n | ask | here as it opens | would come by themselves | opened on day | met on day | days from opening to date | met so many days before it | met that day | late | never | pays')
    for (const id of [...LETTERS.map((l) => l.id as string), ...ROUNDS.map((r) => r.partyId as string)].filter((x, i, a) => a.indexOf(x) === i)) {
      const r = all.filter((x) => x.id === id), met = r.filter((x) => x.day > 0)
      if (r.length) console.log([id, r.length, of(r.map((x) => x.ask)), of(r.map((x) => x.had)), of(r.map((x) => x.comes)), of(r.map((x) => x.opened)), of(met.map((x) => x.day)), of(r.map((x) => x.due - x.opened)), of(met.map((x) => x.due - x.day)), met.filter((x) => x.day === x.opened).length, r.filter((x) => x.how === 'late' || x.how === 'bridged').length, r.filter((x) => x.how === 'missed').length, of(r.map((x) => x.paysM))].join(' | '))
    }
    const wrote = own.flatMap((g) => g.parties ?? [])
    for (const kind of [...new Set(wrote.map((p) => p.kind))]) { const p = wrote.filter((x) => x.kind === kind), n = (how: string): number => p.filter((x) => x.how === how).length; console.log(`  wants ${kind}: ${(p.length / own.length).toFixed(1)} a game, first on day ${of(p.map((x) => x.on))}; pays ${of(p.map((x) => x.paysM))}, costs ${of(p.map((x) => x.costM))}, guests fewer ${of(p.map((x) => x.fewer))}; met ${n('met')}, missed ${n('missed')}, no ${n('no')}`) }
  }
}

const [, , where = 'isle', who = '', seeds = '24', first = '201', days = '20'] = process.argv
if (where === 'table') table(process.argv.slice(3))
else for (const way of who.split(',')) for (let s = Number(first); s < Number(first) + Number(seeds); s++) console.log(JSON.stringify(where === 'zoo' ? { where, way, seed: s, rows: zooAsks(s, way) } : { where, way, seed: s, ...isleAsks(s, way, Number(days)) }))
