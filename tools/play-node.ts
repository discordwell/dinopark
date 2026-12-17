// Usage:
//   pnpm play:node [persona] [seed]                     one run, its log and tick counts
//   pnpm play:node batch [persona|all] [from] [count] [workers]
//                                                       many runs on seeds from..from+count-1, in up
//                                                       to `workers` processes (default 4), and a report
// Plays whole runs in Node from the seed to the ending card with the scripted players (unit
// `scripted`). persona: careful | thrillSeeker | twistAware.
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { seedOf } from '../src/core/ids.ts'
import { PERSONAS, type Persona } from '../src/core/scripted/personas.ts'
import { runToEnd, type RunResult } from '../src/core/scripted/run.ts'

const MAX_INPUTS = 400_000

interface Summary {
  readonly persona: Persona
  readonly seed: number
  readonly ended: boolean
  readonly finalAct: string
  readonly ms: number
  readonly refusals: number
  readonly outcome: 'public' | 'bridgePublic' | 'sold' | 'none'
  readonly ipoM: number | null
  readonly breachMinutes: number
  readonly relaysOn: number
  readonly relays: number
  readonly memberDeaths: number
  readonly playerDeaths: number
  readonly deathCauses: readonly string[]
  readonly ending: string | null
  readonly share: number | null
  readonly counts: Readonly<Record<string, number>>
  readonly tail: readonly string[]
}

function summarise(persona: Persona, seed: number, run: RunResult, ms: number): Summary {
  const final = run.final
  const bridged = (run.counts['actChanged:ipo->build'] ?? 0) > 0
  const breached = final.act === 'breach' || final.act === 'ending'
  const sold = final.act === 'ending' ? final.card.sold : false
  const outcome = !breached ? 'none' : sold ? 'sold' : bridged ? 'bridgePublic' : 'public'
  const hits = final.act === 'breach' ? final.breach.hits : final.act === 'ending' ? final.card.hits : []
  const relaysOn = final.act === 'breach' ? final.breach.relaysOn : null
  return {
    persona,
    seed,
    ended: run.ended,
    finalAct: final.act,
    ms,
    refusals: run.refusals,
    outcome,
    ipoM: breached && final.park.ipo ? final.park.ipo.valuationM : null,
    breachMinutes: run.ticks.breach / TICK_HZ / 60,
    relaysOn: relaysOn ? relaysOn.filter(Boolean).length : final.act === 'ending' ? (run.counts.relayOn ?? 0) : 0,
    relays: final.act === 'breach' ? final.level.relays.length : final.act === 'ending' ? (run.counts.relayOn ?? 0) : 0,
    memberDeaths: hits.filter((h) => h.died && h.takenBy !== 'player').length,
    playerDeaths: hits.filter((h) => h.takenBy === 'player').length,
    deathCauses: hits.filter((h) => h.died).map((h) => `${h.takenBy === 'player' ? 'player' : 'member'}:${h.cause.kind}`),
    ending: final.act === 'ending' ? final.card.ending : null,
    share: final.act === 'ending' ? final.card.sharePercent : null,
    counts: run.counts,
    tail: run.ended ? [] : run.log.slice(-8),
  }
}

function playOne(persona: Persona, seed: number): Summary {
  const started = performance.now()
  const run = runToEnd({ seed: seedOf(seed), persona, maxInputs: MAX_INPUTS })
  return summarise(persona, seed, run, Math.round(performance.now() - started))
}

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length === 0 ? NaN : s.length % 2 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2
}
const pct = (n: number, d: number): string => (d === 0 ? '-' : `${Math.round((100 * n) / d)}%`)

function report(all: readonly Summary[]): void {
  for (const persona of PERSONAS) {
    const runs = all.filter((r) => r.persona === persona)
    if (runs.length === 0) continue
    const ended = runs.filter((r) => r.ended)
    const reachedIpo = runs.filter((r) => r.outcome === 'public' || r.outcome === 'bridgePublic')
    const causes = new Map<string, number>()
    for (const r of runs) for (const c of r.deathCauses) causes.set(c, (causes.get(c) ?? 0) + 1)
    const sum = (f: (r: Summary) => number): number => runs.reduce((a, r) => a + f(r), 0)
    console.log(`\n== ${persona}: ${runs.length} runs`)
    console.log(`reached the IPO: ${pct(reachedIpo.length, runs.length)} (first try ${pct(runs.filter((r) => r.outcome === 'public').length, runs.length)}, after a bridge ${pct(runs.filter((r) => r.outcome === 'bridgePublic').length, runs.length)}, sold ${pct(runs.filter((r) => r.outcome === 'sold').length, runs.length)})`)
    console.log(`breaches finished: ${pct(ended.length, runs.length)}; endings ${JSON.stringify(Object.fromEntries(['contain', 'escape'].map((e) => [e, ended.filter((r) => r.ending === e).length])))}`)
    console.log(`median breach: ${median(ended.map((r) => r.breachMinutes)).toFixed(1)} min (min ${Math.min(...ended.map((r) => r.breachMinutes)).toFixed(1)}, max ${Math.max(...ended.map((r) => r.breachMinutes)).toFixed(1)})`)
    console.log(`median IPO: $${median(runs.flatMap((r) => (r.ipoM === null ? [] : [r.ipoM]))).toFixed(0)}M`)
    console.log(`deaths per run: members ${(sum((r) => r.memberDeaths) / runs.length).toFixed(2)}, player ${(sum((r) => r.playerDeaths) / runs.length).toFixed(2)}; causes ${JSON.stringify(Object.fromEntries(causes))}`)
    console.log(`relays restored: ${sum((r) => r.relaysOn)} of ${sum((r) => r.relays)}; median share ${median(ended.flatMap((r) => (r.share === null ? [] : [r.share])))}%`)
    const refused = runs.filter((r) => r.refusals > 0)
    if (refused.length > 0) console.log(`runs with refused inputs: ${refused.map((r) => `${r.seed}(${r.refusals})`).join(' ')}`)
    for (const r of runs.filter((x) => !x.ended)) console.log(`NOT ENDED seed ${r.seed} in ${r.finalAct}: ${r.tail.join(' / ')}`)
  }
  const totals: Record<string, number> = {}
  for (const r of all) for (const [k, v] of Object.entries(r.counts)) totals[k] = (totals[k] ?? 0) + v
  console.log('\n== event counts over every run')
  console.log(Object.entries(totals).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k} ${v}`).join('\n'))
  const watched = [
    'siren', 'dispatched:stun', 'dispatched:lethal', 'guestsHurt', 'memberInjured', 'keepersCaught', 'walkStarted:testRide', 'walkStarted:inspect',
    'actChanged:ipo->build', 'rollCall', 'relayOn', 'memberJoined', 'packAlerted', 'leap', 'charge', 'actorDown', 'hit', 'hit:headline', 'hit:fence',
    'hit:stun', 'hit:feeding', 'hit:scatter', 'reloaded', 'headlineCall', 'strikeStart', 'strikeEnd:flare', 'strikeEnd:station', 'strikeEnd:lostSight',
    'strikeEnd:member', 'strikeEnd:underground', 'flareThrown', 'dryFire', 'doorOpen', 'ended:contain', 'ended:escape', 'underground',
  ]
  const zero = watched.filter((k) => !totals[k])
  console.log(`\n== counters at zero: ${zero.length ? zero.join(', ') : 'none'}`)
}

async function batch(which: string, from: number, count: number, workers: number): Promise<void> {
  const personas = which === 'all' ? PERSONAS : [which as Persona]
  const jobs = personas.flatMap((persona) => Array.from({ length: count }, (_, i) => ({ persona, seed: from + i })))
  const results: Summary[] = []
  const self = fileURLToPath(import.meta.url)
  const lanes = Array.from({ length: Math.min(workers, jobs.length) }, (_, w) => jobs.filter((_, i) => i % workers === w))
  await Promise.all(
    lanes.map(
      (lane) =>
        new Promise<void>((resolve, reject) => {
          const child = fork(self, ['worker', JSON.stringify(lane)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
          child.on('message', (m) => {
            const s = m as Summary
            results.push(s)
            process.stderr.write(`${s.persona} ${s.seed}: ${s.ended ? s.ending : `stuck in ${s.finalAct}`} ${s.breachMinutes.toFixed(1)} min ${s.ms} ms\n`)
          })
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited ${code}`))))
        }),
    ),
  )
  results.sort((a, b) => a.persona.localeCompare(b.persona) || a.seed - b.seed)
  report(results)
}

const [mode, ...args] = process.argv.slice(2)
if (mode === 'worker') {
  for (const job of JSON.parse(args[0] ?? '[]') as { persona: Persona; seed: number }[]) process.send?.(playOne(job.persona, job.seed))
} else if (mode === 'batch') {
  await batch(args[0] ?? 'all', Number(args[1] ?? 1), Number(args[2] ?? 60), Number(args[3] ?? 4))
} else {
  const persona = (mode ?? 'thrillSeeker') as Persona
  if (!PERSONAS.includes(persona)) throw new Error(`persona must be one of ${PERSONAS.join(', ')}, got ${persona}`)
  const seed = seedOf(Number(args[0] ?? 20261217))
  const started = performance.now()
  const run = runToEnd({ seed, persona, maxInputs: MAX_INPUTS })
  for (const line of run.log) console.log(line)
  console.log(
    `${persona} seed ${seed}: ${run.ended ? `ended in ${run.final.act}` : `stopped in ${run.final.act}`}, ` +
      `${run.inputs} inputs, ${run.refusals} refused, ${run.ticks.operations} operations ticks, ${run.ticks.breach} breach ticks, ` +
      `${Math.round(performance.now() - started)} ms`,
  )
  if (!run.ended) process.exitCode = 1
}
