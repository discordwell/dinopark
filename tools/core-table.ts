// Usage: node tools/core-table.ts [--seeds 1-200] [--goals 1.0] [--slips 0|people|<share>] [--night all|none|level] [--jobs 3] [--json out.json]
// Plays the builder's new core (src/core/frontback) with the three scripted players of
// docs/design/04-builder-core.md section 9 on each seed and prints section 9's targets as a table.
// --goals scales every round's demand (the engineer's cliff: run 0.9 and 1.1). --jobs splits the
// seeds over that many processes (at most 4 on the shared machines). FB_ROUNDS and FB_BRIDGE (JSON) patch
// the round table and the bridge for a sweep; the table's own numbers live in src/core/data/frontBack.ts.
// --slips makes the players err as people do: that share of placing clicks turned or one cell off
// ('people' is FB_PLAYERS.peopleSlipShare). FB_NEAR_MISS (JSON) patches the near-miss rule (NEAR_MISS);
// FB_PATCH (JSON, table name to fields) patches any other table. --night says what the night did at the
// Ice Age's cut (04 8) so the game goes on to the bell: 'all' every pen broken (today's night opens
// nearly every pen), 'none' nothing broken, 'level' the pens nightOf's level has out (slow: ~2.5 s a night).
import { fork } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as TABLES from '../src/core/data/frontBack.ts'
import { BRIDGE, FB_PLAYERS, NEAR_MISS, ROUNDS, type FbRound } from '../src/core/data/frontBack.ts'
import { playGame } from '../src/core/frontback/play.ts'
import { PLAYERS, advice, type PlayerName } from '../src/core/frontback/players.ts'
import { STAR_ROUND } from '../src/core/frontback/rules.ts'
const SCENE_ROUND = STAR_ROUND.scenes
import { reading } from '../src/core/frontback/hand.ts'
import type { NightReport } from '../src/core/frontback/morning.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { SCENE_SPECIES, STARS, TAGS, type Tag } from '../src/core/data/frontBack.ts'
import { cheb, penEnds } from '../src/core/frontback/park.ts'
import { sceneCount } from '../src/core/frontback/rules.ts'
import type { Seed } from '../src/contract/ids.ts'

interface Summary {
  seed: number
  player: PlayerName
  firstDeadline: boolean[]
  met: boolean[]
  missed: number
  /** Rounds met a day late for the near-miss fee, and rounds that went to the bridge. */
  late: number
  bridged: number
  phases: number
  stuck: number
  /** Phases and stuck phases from the cut's day on (the morning after and the days to the bell). */
  phasesAfter: number
  stuckAfter: number
  idle: number
  noFit: number
  poor: number
  /** Per round: guests counted at the end of its first day, and the best day before its deadline. */
  firstDay: number[]
  /** Per round: build phases, and of them stuck. */
  roundPhases: number[]
  roundStuck: number[]
  pens: number
  threeStar: number
  guests: number
  clicks: number
  moves: number
  sells: number
  breakouts: number
  billM: number
  lethal: number
  refused: number
  days: number
  stations: number
  armouries: number
  /** The Ice Age's cut (04 8): how it came, its day in the round (1 is the round's first), the part, N, the pens standing; null: no cut. */
  cutBy: 'part' | 'pickUp' | 'bell' | null
  cutDay: number
  cutParts: number
  wait: number
  cutPens: number
  /** Pens the night broke, and of them still broken at the bell. */
  broken: number
  brokenAtEnd: number
  /** How the IPO ended: met by its bell, met a day late, met after the bridge, or missed. */
  ipoEnd: 'bell' | 'late' | 'bridged' | 'missed' | 'none'
  /** Pens and three-star pens at the cut, before the night. */
  cutThree: number
  cutPensRead: number
  /** The park after the headline's last click stands a scene. */
  headlineScene: boolean
  /** The advisor named a scene in the headline round (the follower). */
  sceneNamed: boolean
  /** The marks of the scenes standing after the headline's last click, and its pens and three-star pens then. */
  headlineTags: Tag[]
  headlinePens: number
  headlineThree: number
  /** R144: towers after the headline and at the end; each tower's themes at the end (none: a poor view). */
  towersHeadline: number
  towers: number
  towerThemes: Tag[][]
  /** R144: viewing spots after the headline whose sights another spot sees all of (a repeat). */
  repeats: number
  /** R144: the round of the day the moment for the advisor's line came (park.nearSpot), or -1. */
  nearRound: number
  /** Cash once each round's last day has run. */
  cashEnd: number[]
}

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
const [lo, hi] = arg('seeds', '1-200').split('-').map(Number) as [number, number]
const goals = Number(arg('goals', '1'))
const slipArg = arg('slips', '0')
const slipShare = slipArg === 'people' ? FB_PLAYERS.peopleSlipShare : Number(slipArg)
const jobs = Math.max(1, Math.min(3, Number(arg("jobs", "1"))))
// Tool only: scale the demands in this process's copy of the table.
// For sweeps only: FB_ROUNDS='[{"guests":1000,"maxX":19},...]' patches the round table in this process and its children.
const patch = JSON.parse(process.env.FB_ROUNDS ?? '[]') as Partial<FbRound>[]
patch.forEach((p, i) => Object.assign(ROUNDS[i] as FbRound, p))
Object.assign(BRIDGE, JSON.parse(process.env.FB_BRIDGE ?? '{}'))
Object.assign(NEAR_MISS, JSON.parse(process.env.FB_NEAR_MISS ?? '{}'))
// FB_PATCH='{"DAY":{"lethalReplaceShare":0.1},"MOVE":{"sellShare":0.75}}' patches any table by name, for a sweep.
for (const [name, patch] of Object.entries(JSON.parse(process.env.FB_PATCH ?? '{}') as Record<string, object>)) {
  Object.assign((TABLES as unknown as Record<string, object>)[name]!, patch)
}
for (const r of ROUNDS as FbRound[]) (r as { guests: number }).guests = Math.round(r.guests * goals)

const nightArg = arg('night', 'all')
const NIGHTS: Record<string, (park: FbPark) => NightReport> = {
  all: (park) => ({ ending: 'contain', broken: park.pens.map((p) => p.id), fallen: [] }),
  none: () => ({ ending: 'contain', broken: [], fallen: [] }),
  level: (park) => ({ ending: 'contain', broken: nightOf(park, park.mapSeed as Seed).act.level.animals.filter((a) => a.state !== 'held').map((a) => a.pen as number), fallen: [] }),
}
const night = NIGHTS[nightArg]!
if (!(nightArg in NIGHTS)) throw new Error(`--night is all, none or level, not ${nightArg}`)

/** R144: viewing spots whose sights (the species seen within STARS.sceneCells) another spot sees all of. */
function repeatsOf(park: FbPark): number {
  const fronts = park.pens.map((p) => penEnds(p).front)
  const sights = fronts.map((f) => new Set(park.pens.filter((_, j) => fronts[j]! >= 0 && cheb(fronts[j]!, f) <= STARS.sceneCells).map((p) => p.species)))
  return sights.filter((s, i) => sights.some((o, j) => j !== i && [...s].every((x) => o.has(x)))).length
}

function summarise(seed: number, player: PlayerName): Summary {
  let headline: FbPark | null = null
  let sceneNamed = false
  const g = playGame(seed, player, (before, _a, after) => {
    if (before.round !== SCENE_ROUND) return
    headline = after
    if (player === 'follower') { const n = advice(before).need; if (n.kind === 'animal' && n.scene) sceneNamed = true }
  }, { slipShare, night })
  const attack = g.park.attack
  const opened = g.park.record.find((x) => x.round === (attack?.round ?? 0) - 1)?.day ?? 0
  const firstDeadline = ROUNDS.map((_, i) => g.park.record.find((r) => r.round === i)?.firstDeadline ?? false)
  const met = ROUNDS.map((_, i) => g.park.record.find((r) => r.round === i)?.met ?? false)
  const r = reading(g.park)
  const h = headline === null ? null : reading(headline)
  return {
    seed, player, firstDeadline, met,
    missed: firstDeadline.filter((x) => !x).length,
    late: g.park.record.filter((r) => r.met && !r.firstDeadline && !r.bridged).length,
    bridged: g.days.filter((d) => d.verdict === 'bridge').length,
    phases: g.phases.length,
    stuck: g.phases.filter((p) => p.stuck).length,
    phasesAfter: g.phases.filter((p) => attack && p.round === attack.round && p.day >= attack.day).length,
    stuckAfter: g.phases.filter((p) => attack && p.round === attack.round && p.day >= attack.day && p.stuck).length,
    idle: g.phases.filter((p) => p.idle).length,
    noFit: g.phases.filter((p) => p.noFit).length,
    poor: g.phases.filter((p) => p.poor).length,
    firstDay: ROUNDS.map((_, i) => g.phases.find((p) => p.round === i)?.counted ?? 0),
    roundPhases: ROUNDS.map((_, i) => g.phases.filter((p) => p.round === i).length),
    roundStuck: ROUNDS.map((_, i) => g.phases.filter((p) => p.round === i && p.stuck).length),
    pens: r.pens.length,
    threeStar: r.pens.filter((p) => p.stars === 3).length,
    guests: r.guests,
    clicks: g.clicks.length,
    moves: g.clicks.filter((c) => c === 'move').length,
    sells: g.clicks.filter((c) => c === 'sell').length,
    breakouts: g.days.reduce((n, d) => n + d.breakouts.length, 0),
    billM: g.days.reduce((n, d) => n + d.breakouts.reduce((m, b) => m + b.billM, 0), 0),
    lethal: g.days.reduce((n, d) => n + d.breakouts.filter((b) => b.rounds === 'lethal').length, 0),
    refused: g.refused,
    days: g.days.length,
    stations: g.park.buildings.filter((b) => b.kind === 'station').length,
    armouries: g.park.buildings.filter((b) => b.armoury).length,
    cutBy: attack?.by ?? null,
    cutDay: attack ? attack.day - opened : 0,
    cutParts: attack?.parts ?? 0,
    wait: attack?.wait ?? 0,
    cutPens: attack?.pens ?? 0,
    broken: g.cut ? night(g.cut).broken.length : 0,
    brokenAtEnd: g.park.broken.length,
    ipoEnd: ((x) => (!x ? 'none' : x.firstDeadline ? 'bell' : x.met && x.late ? 'late' : x.met ? 'bridged' : 'missed'))(g.park.record.find((x) => x.round === ROUNDS.length - 1)),
    cutThree: g.cut ? reading(g.cut).pens.filter((p) => p.stars === 3).length : 0,
    cutPensRead: g.cut ? g.cut.pens.length : 0,
    headlineScene: h !== null && h.pens.some((p) => p.scenes.length > 0),
    sceneNamed,
    headlineTags: h ? [...new Set(h.pens.flatMap((p) => p.scenes))] : [],
    towersHeadline: headline ? (headline as FbPark).pens.filter((p) => p.tower).length : 0,
    towers: g.park.pens.filter((p) => p.tower).length,
    towerThemes: g.park.pens.filter((p) => p.tower).map((p) => TAGS.filter((t) => sceneCount(g.park, penEnds(p).front, t) >= SCENE_SPECIES)),
    repeats: headline ? repeatsOf(headline) : 0,
    nearRound: g.park.nearSpot ? g.phases.find((p) => p.day === g.park.nearSpot)?.round ?? -1 : -1,
    cashEnd: ROUNDS.map((_, i) => g.phases.filter((p) => p.round === i).at(-1)?.cashAfterM ?? NaN),
    headlinePens: h ? h.pens.length : 0,
    headlineThree: h ? h.pens.filter((p) => p.stars === 3).length : 0,
  }
}

function run(from: number, to: number): Summary[] {
  const out: Summary[] = []
  for (const player of PLAYERS) for (let s = from; s <= to; s++) out.push(summarise(s, player))
  return out
}

if (process.argv.includes('--worker')) {
  process.send!(run(lo, hi))
} else {
  const t0 = performance.now()
  let all: Summary[]
  if (jobs === 1) all = run(lo, hi)
  else {
    const size = Math.ceil((hi - lo + 1) / jobs)
    const parts = await Promise.all(Array.from({ length: jobs }, (_, k) => {
      const a = lo + k * size, b = Math.min(hi, a + size - 1)
      return new Promise<Summary[]>((done, fail) => {
        const child = fork(fileURLToPath(import.meta.url), ['--worker', '--seeds', `${a}-${b}`, '--goals', String(goals), '--slips', String(slipShare), '--night', nightArg])
        child.on('message', (m) => done(m as Summary[]))
        child.on('error', fail)
      })
    }))
    all = parts.flat()
  }
  const secs = (performance.now() - t0) / 1000
  const pct = (n: number, d: number): string => (d ? `${((100 * n) / d).toFixed(0)}%` : 'n/a')
  const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
  const by = (p: PlayerName): Summary[] => all.filter((s) => s.player === p)
  const lines: string[] = []
  const P = (s: string): void => { lines.push(s) }
  P(`The new core (04), seeds ${lo}-${hi}, demands x${goals}, slips ${slipShare}, near miss ${JSON.stringify(NEAR_MISS)}, night ${nightArg}, ${secs.toFixed(1)} s on ${jobs} process(es)`)
  P(`Demands: ${ROUNDS.map((r) => `${r.name} ${r.guests} by +${r.days}d`).join(', ')}`)
  P('')
  const row = (label: string, f: (xs: Summary[]) => string): void => P(label.padEnd(44) + PLAYERS.map((p) => f(by(p)).padEnd(16)).join(''))
  P(''.padEnd(44) + PLAYERS.map((p) => p.padEnd(16)).join(''))
  ROUNDS.forEach((r, i) => row(`first deadline met: ${r.name}`, (xs) => pct(xs.filter((x) => x.firstDeadline[i]).length, xs.length)))
  row('first deadlines met, all rounds', (xs) => pct(xs.reduce((n, x) => n + x.firstDeadline.filter(Boolean).length, 0), xs.length * ROUNDS.length))
  row('rounds missed a game (no first deadline)', (xs) => mean(xs.map((x) => x.missed)).toFixed(2))
  row('  of which met a day late (near miss) / bridged', (xs) => `${mean(xs.map((x) => x.late)).toFixed(2)} / ${mean(xs.map((x) => x.bridged)).toFixed(2)}`)
  row('phases idle (demand unmet, no click)', (xs) => pct(xs.reduce((n, x) => n + x.idle, 0), xs.reduce((n, x) => n + x.phases, 0)))
  row('phases stuck: no click would add guests', (xs) => pct(xs.reduce((n, x) => n + x.stuck, 0), xs.reduce((n, x) => n + x.phases, 0)))
  row('  stuck before the cut / from its day on', (xs) => `${pct(xs.reduce((n, x) => n + x.stuck - x.stuckAfter, 0), xs.reduce((n, x) => n + x.phases - x.phasesAfter, 0))} / ${pct(xs.reduce((n, x) => n + x.stuckAfter, 0), xs.reduce((n, x) => n + x.phasesAfter, 0))}`)
  row('  of which no pen fits anywhere', (xs) => pct(xs.reduce((n, x) => n + x.noFit, 0), xs.reduce((n, x) => n + x.phases, 0)))
  row('  of which no animal within the cash', (xs) => pct(xs.reduce((n, x) => n + x.poor, 0), xs.reduce((n, x) => n + x.phases, 0)))
  ROUNDS.forEach((r, i) => row(`stuck phases in ${r.name}`, (xs) => `${xs.reduce((n, x) => n + x.roundStuck[i]!, 0)} of ${xs.reduce((n, x) => n + x.roundPhases[i]!, 0)}`))
  ROUNDS.forEach((r, i) => row(`guests after ${r.name}'s first day (10/50/90)`, (xs) => {
    const v = xs.map((x) => x.firstDay[i]!).sort((a, b) => a - b)
    const q = (p: number): number => v[Math.min(v.length - 1, Math.floor(p * v.length))] ?? 0
    return `${q(0.1)}/${q(0.5)}/${q(0.9)}`
  }))
  row('pens at three stars, at the end', (xs) => pct(xs.reduce((n, x) => n + x.threeStar, 0), xs.reduce((n, x) => n + x.pens, 0)))
  row('pens at the end (mean)', (xs) => mean(xs.map((x) => x.pens)).toFixed(1))
  row('guests a day at the end (mean)', (xs) => mean(xs.map((x) => x.guests)).toFixed(0))
  row('clicks (mean) / moves / sells', (xs) => `${mean(xs.map((x) => x.clicks)).toFixed(0)} / ${mean(xs.map((x) => x.moves)).toFixed(1)} / ${mean(xs.map((x) => x.sells)).toFixed(1)}`)
  row('days played (mean)', (xs) => mean(xs.map((x) => x.days)).toFixed(1))
  row('breakouts a game / bill $M / lethal', (xs) => `${mean(xs.map((x) => x.breakouts)).toFixed(1)} / ${mean(xs.map((x) => x.billM)).toFixed(1)} / ${mean(xs.map((x) => x.lethal)).toFixed(1)}`)
  row('stations / armouries', (xs) => `${mean(xs.map((x) => x.stations)).toFixed(1)} / ${mean(xs.map((x) => x.armouries)).toFixed(1)}`)
  row('clicks the rules refused (player bugs)', (xs) => String(xs.reduce((n, x) => n + x.refused, 0)))
  P('')
  P("The Ice Age's cut (04 8)")
  const share = (xs: Summary[], f: (x: Summary) => boolean): string => pct(xs.filter(f).length, xs.length)
  row('cut by the Nth part / a pick-up on the last day / the bell', (xs) => `${share(xs, (x) => x.cutBy === 'part')} / ${share(xs, (x) => x.cutBy === 'pickUp')} / ${share(xs, (x) => x.cutBy === 'bell')}`)
  row('  no cut (the game ended before the project round)', (xs) => share(xs, (x) => x.cutBy === null))
  row("cut's day in its round: 1 / 2 / 3 / later", (xs) => [1, 2, 3].map((d) => share(xs, (x) => x.cutBy !== null && x.cutDay === d)).join(' / ') + ` / ${share(xs, (x) => x.cutBy !== null && x.cutDay > 3)}`)
  const dist = (xs: Summary[], f: (x: Summary) => number, values: number[]): string => values.map((v) => xs.filter((x) => x.cutBy !== null && f(x) === v).length).join('/')
  row('N, the parts waited: 3/4/5/6/7 (games)', (xs) => dist(xs, (x) => x.wait, [3, 4, 5, 6, 7]))
  row('N (mean) / parts staked at the cut (mean)', (xs) => { const c = xs.filter((x) => x.cutBy); return `${mean(c.map((x) => x.wait)).toFixed(2)} / ${mean(c.map((x) => x.cutParts)).toFixed(2)}` })
  row('  parts at a cut by part: 3/4/5/6/7 (games)', (xs) => dist(xs.filter((x) => x.cutBy === 'part'), (x) => x.cutParts, [3, 4, 5, 6, 7]))
  row('pens standing at the cut (mean, min-max)', (xs) => { const c = xs.filter((x) => x.cutBy).map((x) => x.cutPens); return `${mean(c).toFixed(1)} (${Math.min(...c)}-${Math.max(...c)})` })
  row('a scene standing after the headline / named by the advisor', (xs) => `${share(xs, (x) => x.headlineScene)} / ${share(xs, (x) => x.sceneNamed)}`)
  for (const tag of [...new Set(all.flatMap((x) => x.headlineTags))].sort()) row(`  a scene of ${tag} after the headline`, (xs) => share(xs, (x) => x.headlineTags.includes(tag)))
  row('pens at three stars after the headline', (xs) => `${pct(xs.reduce((n, x) => n + x.headlineThree, 0), xs.reduce((n, x) => n + x.headlinePens, 0))} of ${mean(xs.map((x) => x.headlinePens)).toFixed(1)}`)
  row('R144: towers after the headline / at the end (mean)', (xs) => `${mean(xs.map((x) => x.towersHeadline)).toFixed(2)} / ${mean(xs.map((x) => x.towers)).toFixed(2)}`)
  row('  games with a tower at the end', (xs) => share(xs, (x) => x.towers > 0))
  row('  towers over a poor view (no theme) at the end', (xs) => `${xs.reduce((n, x) => n + x.towerThemes.filter((t) => !t.length).length, 0)} of ${xs.reduce((n, x) => n + x.towers, 0)}`)
  for (const tag of TAGS) row(`  towers themed ${tag}`, (xs) => String(xs.reduce((n, x) => n + x.towerThemes.filter((t) => t.includes(tag)).length, 0)))
  row('R144: spots repeating another\'s sights, after the headline (mean)', (xs) => mean(xs.map((x) => x.repeats)).toFixed(2))
  row('R144: the line\'s moment in round 4 / 5 / never', (xs) => `${share(xs, (x) => x.nearRound === 4)} / ${share(xs, (x) => x.nearRound === 5)} / ${share(xs, (x) => x.nearRound < 0)}`)
  ROUNDS.forEach((r, i) => row(`cash once ${r.name}'s last day ran (median $M)`, (xs) => { const v = xs.map((x) => x.cashEnd[i]!).filter((c) => !Number.isNaN(c)).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)]!.toFixed(1) : 'n/a' }))
  row('IPO ends: by its bell / a day late / bridged / missed', (xs) => (['bell', 'late', 'bridged', 'missed'] as const).map((e) => share(xs, (x) => x.ipoEnd === e)).join(' / '))
  row('pens at three stars, at the cut / at the end', (xs) => `${pct(xs.reduce((n, x) => n + x.cutThree, 0), xs.reduce((n, x) => n + x.cutPensRead, 0))} / ${pct(xs.reduce((n, x) => n + x.threeStar, 0), xs.reduce((n, x) => n + x.pens, 0))}`)
  row('pens broken in the night / still broken at the end', (xs) => `${mean(xs.map((x) => x.broken)).toFixed(1)} / ${mean(xs.map((x) => x.brokenAtEnd)).toFixed(1)}`)
  console.log(lines.join('\n'))
  const json = arg('json', '')
  if (json) writeFileSync(json, JSON.stringify(all))
}
