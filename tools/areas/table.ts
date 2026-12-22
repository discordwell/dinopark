// Scripted islands over seeds: what an hour of play holds, on the zoo's clock at its first speed (108 seconds a day).
//   node tools/areas/table.ts [seeds 1-10] [minutes 60] [players] [--desk=good|first-timer|idle] [--night] [--set=DEARER.areaM=20,BIG_ONE.areas=3]
//   gap: the longest time between two placements (a pen, a building, a resort, a range, a loop, an area, a tower, a mast, a lookout, a move);
//   empty: two-minute stretches with none; new: the longest time with nothing that had not happened before on this island (NEWS).
//   The lines under the table say where in the hour the empty stretches fall, and what the hour holds, ten minutes by ten.
//   --set tries other numbers of data/areas.ts without touching it. A seed is a process of its own, as many at once as there are cores.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import * as data from '../../src/core/data/areas.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import type { CommanderName } from '../../src/core/control/commanders.ts'
import type { AreaAct } from '../../src/core/areas/acts.ts'
import { playIsle, type IsleGame } from '../../src/core/areas/play.ts'
import { ISLE_PLAYERS, type IslePlayer } from '../../src/core/areas/players.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

const { AREAS, LETTERS, WISHES } = data
const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), flag = (n: string): string | undefined => process.argv.find((x) => x.startsWith(`--${n}`))
for (const one of flag('set')?.slice(6).split(',') ?? []) {
  const [path, value] = one.split('=') as [string, string], keys = path.split('.')
  let at = data as unknown as Record<string, unknown>
  for (const k of keys.slice(0, -1)) at = at[k] as Record<string, unknown>
  if (!(keys.at(-1)! in at)) throw new Error(`no ${path} in data/areas.ts`)
  at[keys.at(-1)!] = Number(value)
}
const [a, b] = (args[0] ?? '1-10').split('-').map(Number) as [number, number?]
const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), minutes = Number(args[1] ?? 60)
if (!seeds.length) throw new Error('seeds are given as 1-10')
const players = (args[2]?.split(',') ?? ISLE_PLAYERS) as readonly IslePlayer[]
const desk = (flag('desk')?.split('=')[1] ?? null) as CommanderName | null, night = flag('night') !== undefined
const MINUTE = 60 * RUN_CLOCK.ticksASecond
const places = (x: AreaAct): boolean => ['buy', 'uncrate', 'resort', 'range', 'ride', 'mast', 'lookout'].includes(x.do) || (x.do === 'site' && ['pen', 'building', 'move', 'tower'].includes(x.action.type))
const sold = AREAS.filter((s) => s.priceM !== null && s.priceM > 0)
const tens = Array.from({ length: Math.floor(minutes / 10) }, (_, i) => (i + 1) * 10)

/** What an act or an event is, when it is the first of it that is news: an area, a kind of animal, a kind of building, a letter, a wish, a plane, a kind of escape. */
const NEWS = {
  act: (x: AreaAct): string | null => (x.do === 'buy' ? `area ${x.area}` : x.do === 'lot' ? `lot ${x.kind}` : x.do === 'planes' || x.do === 'town' ? null
    : x.do === 'site' ? (x.action.type === 'pen' ? `animal ${x.action.species}` : x.action.type === 'building' ? `building ${x.action.kind}` : x.action.type === 'tower' ? 'tower' : null)
      : ['resort', 'range', 'ride', 'mast', 'lookout', 'flyer', 'young'].includes(x.do) ? x.do : null),
  event: (x: IsleGame['happened'][number]): string | null => (x.kind === 'letter' ? `letter ${x.id} ${x.how}` : x.kind === 'wish' ? `wish ${x.id}` : x.kind === 'back' ? `escape ${x.result.kind}` : ['hatched', 'grown', 'born', 'shot', 'big'].includes(x.kind) ? x.kind : null),
}

interface Row {
  readonly n: number; readonly gap: number; readonly where: readonly number[]; readonly quiet: number; readonly news: readonly number[]
  readonly bought: readonly number[]; readonly guests: readonly number[]; readonly cash: readonly number[]; readonly net: readonly number[]
  readonly letters: number; readonly wishes: number; readonly outs: number; readonly big: number; readonly raised: number; readonly placed: readonly number[]
}
function rowOf(seed: number, player: IslePlayer): Row {
  const g = playIsle(seed, landingZoo(seed), player, (minutes * MINUTE) / DAY_TICKS, { desk, night })
  const at = g.acts.filter((x) => places(x.act)).map((x) => x.tick / MINUTE)
  const longest = (t: readonly number[]): number => Math.max(...[...t, minutes].map((x, i) => x - (i ? t[i - 1]! : 0)))
  const seen = new Set<string>()
  const news = [...g.acts.map((x) => ({ t: x.tick, what: NEWS.act(x.act) })), ...g.happened.map((x) => ({ t: x.tick, what: NEWS.event(x) })), ...g.acts.filter((x) => x.act.do === 'planes').map((x, i) => ({ t: x.tick, what: `planes ${i}` }))]
    .sort((p, q) => p.t - q.t).flatMap(({ t, what }) => { if (!what || seen.has(what)) return []; seen.add(what); return [t / MINUTE] })
  const day = (m: number) => g.rows[Math.max(0, Math.min(Math.floor((m * MINUTE) / DAY_TICKS), g.rows.length) - 1)]!
  const per = (t: readonly number[]): number[] => tens.map((m) => t.filter((x) => x >= m - 10 && x < m).length)
  return {
    n: at.length, gap: longest(at), where: Array.from({ length: Math.floor(minutes / 2) }, (_, i) => at.filter((t) => t >= i * 2 && t < i * 2 + 2).length), quiet: longest(news), news: per(news),
    bought: sold.map((s) => { const x = g.acts.find((q) => q.act.do === 'buy' && q.act.area === s.id); return x ? x.tick / MINUTE : -1 }),
    guests: tens.map((m) => day(m).guests), cash: tens.map((m) => day(m).cashM), net: tens.map((m) => day(m).inM - day(m).outM), placed: per(at),
    letters: g.isle.letter.decided.filter((d) => d.how !== 'missed').length, wishes: Object.values(g.isle.wishes).reduce((n, w) => n + (w ?? 0), 0), outs: g.isle.outs,
    big: g.cutAt === null ? -1 : g.cutAt / MINUTE, raised: g.happened.filter((x) => x.kind === 'grown').length,
  }
}

if (flag('one')) {
  // A child: one seed, one player, its row on stdout.
  console.log(JSON.stringify(rowOf(seeds[0]!, players[0]!)))
} else {
  const child = (seed: number, player: IslePlayer): Promise<Row> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [process.argv[1]!, String(seed), String(minutes), player, '--one', ...process.argv.slice(2).filter((x) => x.startsWith('--'))], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    p.stdout.on('data', (d) => { out += d })
    p.on('close', (code) => (code === 0 ? done(JSON.parse(out) as Row) : fail(new Error(`seed ${seed}, ${player}: exit ${code}`))))
  })
  const jobs = players.flatMap((player) => seeds.map((seed) => ({ seed, player })))
  const rows = new Map<string, Row>()
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) rows.set(`${j.player}:${j.seed}`, await child(j.seed, j.player)) }))

  const median = (v: readonly number[]): number => { const s = [...v].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? NaN }
  const cells = (row: readonly string[]): string => `| ${row.join(' | ')} |`
  const head = ['Player', 'Seeds', 'Placements', 'Longest gap, min', `Empty 2-min stretches of ${Math.floor(minutes / 2)}`, 'Longest with nothing new, min', `${sold.map((s) => s.name).join(', ')} bought, min`, 'Letters met', 'Wishes done', 'Young raised', 'Escapes', 'The big one, min']
  console.log(cells(head))
  console.log(cells(head.map(() => '---')))
  for (const player of players) {
    const all = seeds.map((s) => rows.get(`${player}:${s}`)!)
    // A time of -1 is never.
    const m = (f: (r: Row) => number): string => {
      const v = all.map(f).filter((n) => n >= 0), never = all.length - v.length
      return v.length ? `${median(v).toFixed(0)} (${Math.min(...v).toFixed(0)} to ${Math.max(...v).toFixed(0)}${never ? `, never on ${never}` : ''})` : 'never'
    }
    const by = (f: (r: Row) => readonly number[]): string => tens.map((_, i) => median(all.map((r) => f(r)[i]!)).toFixed(0)).join(', ')
    console.log(cells([player, String(seeds.length), m((r) => r.n), m((r) => r.gap), m((r) => r.where.filter((w) => w === 0).length), m((r) => r.quiet), sold.map((_, i) => m((r) => r.bought[i]!)).join('; '), `${m((r) => r.letters)} of ${LETTERS.length}`, `${m((r) => r.wishes)} of ${Object.values(WISHES).reduce((n, w) => n + w.length, 0)}`, m((r) => r.raised), m((r) => r.outs), m((r) => r.big)]))
    console.log(`\n${player}, seeds with nothing placed, by stretch: ${all[0]!.where.map((_, i) => all.filter((r) => r.where[i] === 0).length).join(' ')}: ${all.reduce((n, r) => n + r.where.filter((w) => w === 0).length, 0)} of ${all.length * all[0]!.where.length}`)
    console.log(`in each ten minutes, medians: placed ${by((r) => r.placed)}; new things ${by((r) => r.news)}`)
    console.log(`at each ten minutes, medians: guests ${by((r) => r.guests)}; money $M ${by((r) => r.cash)}; that day's money $M ${by((r) => r.net)}\n`)
  }
}
