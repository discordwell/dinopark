// Usage:
//   pnpm play:node [persona] [seed] [profile]           one run, its log and tick counts
//   pnpm play:node first [persona|all] [from] [count] [workers]
//                                                       the first half only (R67): the value at each
//                                                       bell, minutes at the console, builder commands,
//                                                       and the builder commands that moved value most
//   pnpm play:node arc [persona|all] [from] [count] [workers] [night|noNight]
//                                                       the first half as an arc (R75, R83): each round
//                                                       of building, the days between, minutes, the park
//                                                       at the bell, the contain offer, the largest move
//                                                       in the value shown, and the night it makes
//                                                       (skilled; noNight stops at the break)
//   pnpm play:node sirens [persona] [from] [count] [workers]
//                                                       the opening week's sirens (R86): the persona
//                                                       builds, and the sirens are answered with the
//                                                       first button (nearest station, stun) or by
//                                                       reading what each button costs; to the first bell
//   pnpm play:node choice [persona|all] [from] [count] [workers] [out.json]
//                                                       the strongpoint's choice (R97): each player and
//                                                       both profiles through the night; who is offered
//                                                       contain, who takes it, what each ending paid and
//                                                       what the other choice would have paid (played on
//                                                       from the same arrival)
//   pnpm play:node bridge [personas] [from] [count] [workers] [out.json]
//                                                       the bridge against the first bell (rule 59): each
//                                                       park played public at its first bell and through
//                                                       the bridge round from that same bell (forced when
//                                                       it went public), and what the founder keeps of each
//   pnpm play:node batch [persona|all] [from] [count] [workers] [profile|both]
//                                                       many runs on seeds from..from+count-1, in up
//                                                       to `workers` processes (default 4), and a report
// Plays whole runs in Node from the seed to the ending card with the scripted players (unit
// `scripted`). persona: careful | thrillSeeker | twistAware | followerLinear | followerSprawling.
// profile (R27): skilled | firstTimer; a batch plays each seed's operations once and its breach
// with each profile (default both).
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import type { BuilderCommand } from '../src/contract/builder.ts'
import type { GameInput, GameState } from '../src/contract/game.ts'
import type { Cause } from '../src/contract/level.ts'
import { BREACH_PROFILES, type BreachProfile } from '../src/core/data/bot.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { SPECIES } from '../src/core/data/species.ts'
import { advanceGame, newGame } from '../src/core/game.ts'
import { seedOf } from '../src/core/ids.ts'
import { ratePark } from '../src/core/ratings/rate.ts'
import { shownValue } from '../src/core/ratings/shown.ts'
import { walkCheck } from '../src/core/park/facts.ts'
import { walkedAgain } from '../src/core/park/loop.ts'
import { FUNDING } from '../src/core/data/economy.ts'
import { OPERATIONS } from '../src/core/data/operations.ts'
import { nextFirstTimerInput, seriesBCommand, TASTES } from '../src/core/scripted/firstTimerBot.ts'
import { seriesBToSpend, sirenCostsM } from '../src/core/ratings/funding.ts'
import { hurtChance, injuryChance, routeSteps, teamRoute } from '../src/core/ops/response.ts'
import { FOLLOWERS, PERSONAS, type Persona } from '../src/core/scripted/personas.ts'
import { personaInput, runOnFrom, runToBreach, runToEnd, type RunResult } from '../src/core/scripted/run.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../src/core/scripted/breachBot.ts'
import { playStyleOf } from '../src/core/scripted/personas.ts'
import { writeFileSync } from 'node:fs'
import { legalInputs } from '../src/core/game.ts'

const MAX_INPUTS = 400_000
const PROFILES = Object.keys(BREACH_PROFILES) as BreachProfile[]

interface Summary {
  readonly persona: Persona
  readonly profile: BreachProfile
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
  /** R65: open keeper tunnels in the level. */
  readonly tunnels: number
  readonly coverage: { readonly publicCells: number; readonly touredPublicCells: number } | null
  readonly memberDeaths: number
  readonly playerDeaths: number
  readonly deathCauses: readonly string[]
  readonly causedDeaths: number
  readonly ending: string | null
  /** R13, r92: the strongpoint offered contain (the IPO at or over the contain line). */
  readonly containOffered: boolean
  readonly share: number | null
  readonly counts: Readonly<Record<string, number>>
  readonly tail: readonly string[]
}

const causeName = (c: Cause): string => (c.kind === 'feeding' ? `feeding:${c.site}` : c.kind)

function summarise(persona: Persona, profile: BreachProfile, seed: number, before: RunResult, run: RunResult, ms: number): Summary {
  const final = run.final
  const bridged = (run.counts['actChanged:ipo->build'] ?? 0) > 0
  const breached = final.act === 'breach' || final.act === 'ending'
  const sold = final.act === 'ending' ? final.card.sold : false
  const outcome = !breached ? 'none' : sold ? 'sold' : bridged ? 'bridgePublic' : 'public'
  const hits = final.act === 'breach' ? final.breach.hits : final.act === 'ending' ? final.card.hits : []
  const deaths = hits.filter((h) => h.died)
  const level = before.final.act === 'breach' ? before.final.level : null
  return {
    persona,
    profile,
    seed,
    ended: run.ended,
    finalAct: final.act,
    ms,
    refusals: run.refusals,
    outcome,
    ipoM: breached && final.park.ipo ? final.park.ipo.valuationM : null,
    breachMinutes: run.ticks.breach / TICK_HZ / 60,
    // r89: the strongpoint opens only with every relay on, so a finished breach restored them all.
    relaysOn: final.act === 'breach' ? final.breach.relaysOn.filter(Boolean).length : final.act === 'ending' ? (level?.relays.length ?? 0) : 0,
    relays: level?.relays.length ?? 0,
    tunnels: level?.tunnels.filter((t) => t.open).length ?? 0,
    coverage: level ? { publicCells: level.coverage.publicCells, touredPublicCells: level.coverage.touredPublicCells } : null,
    memberDeaths: deaths.filter((h) => h.takenBy !== 'player').length,
    playerDeaths: deaths.filter((h) => h.takenBy === 'player').length,
    deathCauses: deaths.map((h) => `${h.takenBy === 'player' ? 'player' : 'member'}:${causeName(h.cause)}`),
    // R14: a death carries a cause when its hit names the builder choice behind it.
    causedDeaths: deaths.filter((h) => h.cause !== null).length,
    ending: final.act === 'ending' ? final.card.ending : null,
    containOffered: level?.ending.containOffered ?? false,
    share: final.act === 'ending' ? final.card.sharePercent : null,
    counts: run.counts,
    tail: run.ended ? [] : run.log.slice(-8),
  }
}

/** One seed's operations, then its breach once per profile from the same start. */
function playOne(persona: Persona, seed: number, profiles: readonly BreachProfile[]): Summary[] {
  const started = performance.now()
  const options = { seed: seedOf(seed), persona, maxInputs: MAX_INPUTS }
  const before = runToBreach(options)
  const shared = performance.now() - started
  return profiles.map((profile) => {
    const t = performance.now()
    const run = before.final.act === 'breach' ? runOnFrom(before, { ...options, profile }) : before
    return summarise(persona, profile, seed, before, run, Math.round(shared + performance.now() - t))
  })
}

const quantile = (xs: readonly number[], q: number): number => {
  const s = [...xs].sort((a, b) => a - b)
  if (s.length === 0) return NaN
  const i = (s.length - 1) * q
  const lo = Math.floor(i)
  const hi = Math.ceil(i)
  return (s[lo] as number) + ((s[hi] as number) - (s[lo] as number)) * (i - lo)
}
const median = (xs: readonly number[]): number => quantile(xs, 0.5)
const pct = (n: number, d: number): string => (d === 0 ? '-' : `${Math.round((100 * n) / d)}%`)
const f1 = (x: number): string => x.toFixed(1)

function tally<R>(runs: readonly R[], keys: (r: R) => readonly string[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const r of runs) for (const k of keys(r)) out[k] = (out[k] ?? 0) + 1
  return out
}

function reportBreach(persona: Persona, profile: BreachProfile, runs: readonly Summary[]): void {
  const breached = runs.filter((r) => r.outcome !== 'none')
  const ended = breached.filter((r) => r.ended)
  const minutes = ended.map((r) => r.breachMinutes)
  const sum = (f: (r: Summary) => number): number => breached.reduce((a, r) => a + f(r), 0)
  const per = (f: (r: Summary) => number): string => `median ${f1(median(breached.map(f)))}, mean ${(sum(f) / Math.max(1, breached.length)).toFixed(2)}`
  const deaths = sum((r) => r.memberDeaths + r.playerDeaths)
  const counts = (key: string): number => sum((r) => r.counts[key] ?? 0)
  const strikeEnds = Object.fromEntries(
    [...new Set(breached.flatMap((r) => Object.keys(r.counts).filter((k) => k.startsWith('strikeEnd:'))))].sort().map((k) => [k.slice('strikeEnd:'.length), counts(k)]),
  )
  const covered = breached.flatMap((r) => (r.coverage ? [r.coverage] : []))
  const shares = covered.map((c) => c.touredPublicCells / Math.max(1, c.publicCells))
  console.log(`\n-- ${persona} / ${profile}: ${breached.length} breaches, ${pct(ended.length, breached.length)} finished; endings ${JSON.stringify(tally(ended, (r) => [r.ending ?? '?']))}`)
  console.log(`breach minutes: median ${f1(median(minutes))}, p10 ${f1(quantile(minutes, 0.1))}, p90 ${f1(quantile(minutes, 0.9))} (min ${f1(Math.min(...minutes))}, max ${f1(Math.max(...minutes))})`)
  console.log(`opening (R51): deaths a run ${per((r) => r.counts.openingDeath ?? 0)}; seconds from the cut to the map: median ${f1(median(breached.map((r) => (r.counts.openingTick ?? 0) / TICK_HZ)))}, max ${f1(Math.max(...breached.map((r) => (r.counts.openingTick ?? 0) / TICK_HZ)))}`)
  const unarmed = breached.map((r) => (r.counts.unarmedTick ?? 0) / Math.max(1, r.breachMinutes * 60 * TICK_HZ - (r.counts.openingTick ?? 0)))
  const unarmedSeconds = breached.map((r) => (r.counts.unarmedTick ?? 0) / TICK_HZ)
  console.log(`unarmed (R53, R60): share of the breach proper before the first station's rifle: median ${pct(median(unarmed), 1)}, p90 ${pct(quantile(unarmed, 0.9), 1)}; seconds: median ${f1(median(unarmedSeconds))}, p10 ${f1(quantile(unarmedSeconds, 0.1))}, p90 ${f1(quantile(unarmedSeconds, 0.9))}, max ${f1(Math.max(...unarmedSeconds))}`)
  const empty = breached.map((r) => (r.counts.emptyLongestTick ?? 0) / TICK_HZ)
  console.log(`alive on the route (R89): longest walk with nothing seen or heard, seconds: median ${f1(median(empty))}, p90 ${f1(quantile(empty, 0.9))}, max ${f1(Math.max(...empty))}; walks of a minute or more ${counts('emptyMinute')} (${f1(counts('emptyMinute') / Math.max(1, breached.length))} a run)`)
  console.log(`sight (R59): hunters or packs that noticed you (warning) ${counts('sightWarning')} (${f1(counts('sightWarning') / Math.max(1, breached.length))} a run), that turned on you by sight ${counts('truceBreak:sight')} (${f1(counts('truceBreak:sight') / Math.max(1, breached.length))} a run)`)
  const deathKeys = [...new Set(breached.flatMap((r) => Object.keys(r.counts).filter((k) => k.startsWith('death:'))))].sort()
  console.log(`deaths by what struck and what turned it: ${JSON.stringify(Object.fromEntries(deathKeys.map((k) => [k.slice('death:'.length), counts(k)])))}`)
  const breaks = Object.fromEntries(['sight', 'shot', 'sprint', 'flare', 'relay', 'companion'].map((k) => [k, counts(`truceBreak:${k}`)]))
  const noteKinds = ['brokenIn', 'fenceDown', 'relayDead', 'relayRestored', 'body', 'wreck']
  console.log(`map (R42, R56): up ${per((r) => (r.counts.mapUpTick ?? 0) / TICK_HZ)} seconds a run, the circle shown ${per((r) => r.counts.mapCircle ?? 0)} times a run; notes ${per((r) => noteKinds.reduce((n, k) => n + (r.counts[`mapNote:${k}`] ?? 0), 0))} a run, by ${JSON.stringify(Object.fromEntries(noteKinds.map((k) => [k, counts(`mapNote:${k}`)])))}`)
  console.log(`companion (R55, R62): warnings ${counts('companionWarning')} (runs with one or more: ${breached.filter((r) => (r.counts.companionWarning ?? 0) > 0).length}), breaks ${counts('companionBreak')}, member deaths ${counts('companionMemberDeath')} (hits survived ${counts('companionMemberHit')}), player deaths ${counts('companionPlayerDeath')}, over ${breached.length} runs`)
  console.log(`truce (R54): broken ${f1(Object.values(breaks).reduce((a, b) => a + b, 0) / Math.max(1, breached.length))} times a run (a pack or animal each), by ${JSON.stringify(breaks)}`)
  console.log(`player deaths a run: ${per((r) => r.playerDeaths)}; member deaths a run: ${per((r) => r.memberDeaths)}`)
  // R81: every player death by an animal had its warning shown for the time first.
  console.log(`player deaths warned first (R81): ${counts('deathWarned:yes')} warned, ${counts('deathWarned:no')} not, ${counts('deathWarned:headline')} by the headline's strike (heard by its call)`)
  // Step 8 (round five): does doing well at the first part decide the choice, how often each persona gets it, and how long each ending takes.
  const offered = breached.filter((r) => r.containOffered)
  const ipoOf = (rs: readonly Summary[]): string => `$${median(rs.flatMap((r) => (r.ipoM === null ? [] : [r.ipoM]))).toFixed(0)}M`
  const minutesOf = (ending: string): string => {
    const ms = ended.filter((r) => r.ending === ending).map((r) => r.breachMinutes)
    return ms.length === 0 ? '-' : `median ${f1(median(ms))}, p90 ${f1(quantile(ms, 0.9))} (${ms.length})`
  }
  console.log(`contain (r92, step 8): offered on ${offered.length} of ${breached.length} (${pct(offered.length, breached.length)}; IPO median offered ${ipoOf(offered)}, not offered ${ipoOf(breached.filter((r) => !r.containOffered))}); taken ${offered.filter((r) => r.ending === 'contain').length} of ${offered.length}; minutes to contain ${minutesOf('contain')}, to escape ${minutesOf('escape')}`)
  console.log(`deaths with a cause: ${pct(sum((r) => r.causedDeaths), deaths)} of ${deaths}; causes ${JSON.stringify(tally(breached, (r) => r.deathCauses))}`)
  console.log(`strikes: ${counts('strikeStart')} (${f1(counts('strikeStart') / Math.max(1, breached.length))} a run), lured ${counts('strikeLured')}, ended by ${JSON.stringify(strikeEnds)}`)
  console.log(`relays restored: ${sum((r) => r.relaysOn)} of ${sum((r) => r.relays)}; tunnel trips (R65) ${counts('underground')} over ${breached.filter((r) => (r.counts.underground ?? 0) > 0).length} runs (from a strike ${counts('underground:strike')}, round a hunter's ground or on the way ${counts('underground:quiet')}; parks with a tunnel ${breached.filter((r) => r.tunnels > 0).length}); median share ${median(ended.flatMap((r) => (r.share === null ? [] : [r.share])))}%`)
  console.log(`public cells on or beside the tour: median ${pct(median(shares), 1)}, lowest ${pct(Math.min(...shares), 1)}, under 70% on ${shares.filter((s) => s < 0.7).length} levels`)
  for (const r of breached.filter((x) => !x.ended)) console.log(`NOT ENDED seed ${r.seed} in ${r.finalAct}: ${r.tail.join(' / ')}`)
}

function report(all: readonly Summary[], profiles: readonly BreachProfile[]): void {
  for (const persona of PERSONAS) {
    const seeds = all.filter((r) => r.persona === persona && r.profile === profiles[0])
    if (seeds.length === 0) continue
    const reachedIpo = seeds.filter((r) => r.outcome === 'public' || r.outcome === 'bridgePublic')
    console.log(`\n== ${persona}: ${seeds.length} seeds`)
    console.log(`reached the IPO: ${pct(reachedIpo.length, seeds.length)} (first try ${pct(seeds.filter((r) => r.outcome === 'public').length, seeds.length)}, after a bridge ${pct(seeds.filter((r) => r.outcome === 'bridgePublic').length, seeds.length)}, sold ${pct(seeds.filter((r) => r.outcome === 'sold').length, seeds.length)})`)
    const ipo = seeds.flatMap((r) => (r.ipoM === null ? [] : [r.ipoM]))
    console.log(`IPO valuation: median $${median(ipo).toFixed(0)}M, p10 $${quantile(ipo, 0.1).toFixed(0)}M, p90 $${quantile(ipo, 0.9).toFixed(0)}M`)
    const refused = seeds.filter((r) => r.refusals > 0)
    if (refused.length > 0) console.log(`runs with refused inputs: ${refused.map((r) => `${r.seed}(${r.refusals})`).join(' ')}`)
    for (const r of seeds.filter((x) => x.outcome === 'none' && !x.ended)) console.log(`NO BREACH seed ${r.seed} in ${r.finalAct}: ${r.tail.join(' / ')}`)
    for (const profile of profiles) reportBreach(persona, profile, all.filter((r) => r.persona === persona && r.profile === profile))
  }
  const totals: Record<string, number> = {}
  for (const r of all) for (const [k, v] of Object.entries(r.counts)) totals[k] = (totals[k] ?? 0) + v
  console.log('\n== event counts over every run')
  console.log(Object.entries(totals).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k} ${v}`).join('\n'))
  const watched = [
    'siren', 'dispatched:stun', 'dispatched:lethal', 'guestsHurt', 'memberInjured', 'keepersCaught', 'riskTaken:seat',
    'actChanged:ipo->build', 'rollCall', 'relayOn', 'memberJoined', 'packAlerted', 'leap', 'charge', 'actorDown', 'hit', 'hit:headline', 'hit:fence',
    'hit:stun', 'hit:feeding', 'hit:scatter', 'reloaded', 'headlineCall', 'strikeStart', 'strikeLured', 'stationFlare', 'strikeEnd:station',
    'strikeEnd:lostSight', 'strikeEnd:member', 'strikeEnd:underground', 'flareThrown', 'dryFire', 'doorOpen', 'ended:contain', 'ended:escape', 'underground',
  ]
  const zero = watched.filter((k) => !totals[k])
  console.log(`\n== counters at zero: ${zero.length ? zero.join(', ') : 'none'}`)
}

async function batch(which: string, from: number, count: number, workers: number, profiles: readonly BreachProfile[]): Promise<void> {
  const personas = which === 'all' ? PERSONAS : [which as Persona]
  const jobs = personas.flatMap((persona) => Array.from({ length: count }, (_, i) => ({ persona, seed: from + i, profiles })))
  const results: Summary[] = []
  const self = fileURLToPath(import.meta.url)
  const lanes = Array.from({ length: Math.min(workers, jobs.length) }, (_, w) => jobs.filter((_, i) => i % workers === w))
  await Promise.all(
    lanes.map(
      (lane) =>
        new Promise<void>((resolve, reject) => {
          const child = fork(self, ['worker', JSON.stringify(lane)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
          child.on('message', (m) => {
            for (const s of m as Summary[]) {
              results.push(s)
              process.stderr.write(`${s.persona} ${s.seed} ${s.profile}: ${s.ended ? s.ending : `stuck in ${s.finalAct}`} ${s.breachMinutes.toFixed(1)} min ${s.ms} ms\n`)
            }
          })
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited ${code}`))))
        }),
    ),
  )
  results.sort((a, b) => a.persona.localeCompare(b.persona) || a.seed - b.seed)
  report(results, profiles)
}

// ---------------------------------------------------------------- the first half (R67)

interface FirstHalf {
  readonly persona: Persona
  readonly seed: number
  /** The IPO valuation at each bell and what the bell decided. */
  readonly bells: readonly { readonly valueM: number; readonly outcome: string }[]
  readonly consoleMinutes: number
  readonly commands: number
  /** Each builder command's change to the park's valuation, by what it was. */
  readonly moves: readonly { readonly label: string; readonly deltaM: number }[]
  readonly stuck: string | null
}

function commandLabel(state: GameState, command: BuilderCommand): string {
  const park = state.act === 'seed' || state.act === 'build' ? state.park : null
  const species = (pen: number): string => {
    const p = park?.pens.find((x) => x.id === pen)
    return p ? SPECIES[p.species].name.toLowerCase() : '?'
  }
  switch (command.kind) {
    case 'placePen':
      return `pen: ${SPECIES[command.species].name.toLowerCase()}`
    case 'setTier':
      return `fence ${command.tier}: ${species(command.pen)}`
    case 'placeView':
      return `${command.view}: ${species(command.pen)}`
    case 'placeGlass':
      return `glass: ${species(command.pen)}`
    case 'placeBuilding':
      return `building: ${command.building}`
    case 'extendWalk':
    case 'trimWalk':
      return 'walk'
    default:
      return command.kind
  }
}

function playFirstHalf(persona: Persona, seed: number): FirstHalf {
  let state: GameState = newGame(seedOf(seed))
  const bells: { valueM: number; outcome: string }[] = []
  const moves: { label: string; deltaM: number }[] = []
  let ticks = 0
  let commands = 0
  let inIpo = false
  for (let n = 0; n < MAX_INPUTS && state.act !== 'breach' && state.act !== 'ending'; n++) {
    if (state.act === 'ipo' && !inIpo) {
      inIpo = true
      bells.push({ valueM: state.valuation.totalM, outcome: state.outcome })
    }
    if (state.act !== 'ipo') inIpo = false
    const input = personaInput(state, persona)
    // The plan has nothing the act accepts (its park does not fit this site): stop, as a run does.
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) return { persona, seed, bells, consoleMinutes: ticks / TICK_HZ / 60, commands, moves, stuck: `${state.act}: ${JSON.stringify(next.refusal)}` }
    if (state.act === 'operations') ticks++
    if ((state.act === 'seed' || state.act === 'build') && (input.act === 'seed' || input.act === 'build') && (next.state.act === 'seed' || next.state.act === 'build')) {
      commands++
      const deltaM = ratePark(next.state.park, next.state.risk).valuationM - ratePark(state.park, state.risk).valuationM
      if (Math.abs(deltaM) >= 0.05) moves.push({ label: commandLabel(state, input.input.command), deltaM })
    }
    state = next.state
  }
  const stuck = state.act === 'breach' || state.act === 'ending' ? null : `stopped in ${state.act}`
  return { persona, seed, bells, consoleMinutes: ticks / TICK_HZ / 60, commands, moves, stuck }
}

function reportFirstHalf(all: readonly FirstHalf[]): void {
  const money = (m: number): string => `$${m.toFixed(0)}M`
  for (const persona of PERSONAS) {
    const runs = all.filter((r) => r.persona === persona)
    if (runs.length === 0) continue
    const firsts = runs.flatMap((r) => (r.bells[0] ? [r.bells[0].valueM] : []))
    const seconds = runs.flatMap((r) => (r.bells[1] ? [r.bells[1].valueM] : []))
    const outcomes = tally(runs, (r) => [r.bells.map((b) => b.outcome).join('>') || 'none'])
    console.log(`\n== ${persona}: ${runs.length} seeds; bells ${JSON.stringify(outcomes)}`)
    console.log(`first bell: median ${money(median(firsts))}, p10 ${money(quantile(firsts, 0.1))}, p90 ${money(quantile(firsts, 0.9))}, min ${money(Math.min(...firsts))}, max ${money(Math.max(...firsts))}`)
    if (seconds.length > 0) console.log(`second bell (${seconds.length} runs): median ${money(median(seconds))}, min ${money(Math.min(...seconds))}, max ${money(Math.max(...seconds))}`)
    console.log(`console minutes: median ${f1(median(runs.map((r) => r.consoleMinutes)))}; builder commands: median ${median(runs.map((r) => r.commands))}, max ${Math.max(...runs.map((r) => r.commands))}`)
    const byLabel = new Map<string, number[]>()
    for (const r of runs) for (const m of r.moves) byLabel.set(m.label, [...(byLabel.get(m.label) ?? []), m.deltaM])
    const ranked = [...byLabel.entries()]
      .map(([label, ds]) => ({ label, perRun: ds.reduce((a, b) => a + b, 0) / runs.length, n: ds.length }))
      .sort((a, b) => Math.abs(b.perRun) - Math.abs(a.perRun))
    console.log(`moved value most (sum a run, over ${runs.length}): ${ranked.slice(0, 6).map((m) => `${m.label} ${m.perRun >= 0 ? '+' : ''}${money(m.perRun)} (${m.n}x)`).join('; ')}`)
    for (const r of runs.filter((x) => x.stuck !== null)) console.log(`STUCK seed ${r.seed}: ${r.stuck}`)
    for (const r of runs.filter((x) => x.bells.some((b) => b.outcome !== "public"))) console.log(`MISSED seed ${r.seed}: ${r.bells.map((b) => `${money(b.valueM)} ${b.outcome}`).join(', ')}`)
  }
}

async function firstHalfBatch(which: string, from: number, count: number, workers: number): Promise<void> {
  const personas = which === 'all' ? PERSONAS : [which as Persona]
  const jobs = personas.flatMap((persona) => Array.from({ length: count }, (_, i) => ({ persona, seed: from + i })))
  const results: FirstHalf[] = []
  const self = fileURLToPath(import.meta.url)
  const lanes = Array.from({ length: Math.min(workers, jobs.length) }, (_, w) => jobs.filter((_, i) => i % workers === w))
  await Promise.all(
    lanes.map(
      (lane) =>
        new Promise<void>((resolve, reject) => {
          const child = fork(self, ['firstWorker', JSON.stringify(lane)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
          child.on('message', (m) => results.push(m as FirstHalf))
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited ${code}`))))
        }),
    ),
  )
  results.sort((a, b) => a.persona.localeCompare(b.persona) || a.seed - b.seed)
  reportFirstHalf(results)
}

// ---------------------------------------------------------------- the first half as an arc (R75)

/** One stretch of building: the seed act, a build act's round, or the rebuilds between two days. */
interface ArcRound {
  readonly name: string
  readonly commands: number
  /** Estimated clicks: two for each placement or removal (pick the part, place it), one per walk cell, one for a button. */
  readonly clicks: number
  readonly cashInM: number
  readonly spentM: number
  readonly endValueM: number
}

interface ArcRun {
  readonly persona: Player
  readonly seed: number
  readonly rounds: readonly ArcRound[]
  /** Opening days played between rounds, in order: the count in each stretch at the console. */
  readonly dayStretches: readonly number[]
  readonly bells: readonly { readonly valueM: number; readonly outcome: string; readonly pastContainLine: boolean; readonly sirens: number; readonly sirenCostM: number }[]
  /** R76, R83: the largest change one builder command made to the value shown, and the command's kind; a walk finished while the gauge showed it pending is left out. */
  readonly largestMove: { readonly deltaM: number; readonly kind: string }
  readonly consoleMinutes: number
  readonly pens: number
  readonly walkCells: number
  /** R85: walk cells walked again at the bell (spurs' ways back), and the joins that made a loop. */
  readonly walkedAgain: number
  readonly loops: number
  readonly views: number
  readonly profitAYearM: number
  /** The week's clock (seconds of running day, days end to end) at each siren of the first half. */
  readonly sirenClock: readonly number[]
  readonly night: { readonly minutes: number; readonly relays: number; readonly tourCells: number; readonly publicCells: number; readonly animals: number; readonly ending: string | null } | null
  readonly stuck: string | null
}

const clicksOf = (command: BuilderCommand): number => {
  switch (command.kind) {
    case 'extendWalk':
      return command.cells.length
    case 'trimWalk':
      return command.count
    case 'openPark':
    case 'presentDemo':
      return 1
    default:
      return 2
  }
}

/** The builder's minutes from clicks at the first-timer's measured pace: about 60 clicks in 20 minutes of Series A. */
const BUILDER_CLICKS_A_MINUTE = 3
/** The seed act's demo card and each IPO or day card, read: the first-timer's 20 seconds. */
const CARD_MINUTES = 1 / 3

/** R75's scripted first-timer, by walk shape; it plays the console and the night as the follower of that shape. */
const FIRST_TIMER_FOLLOWS = { firstTimerLinear: 'followerLinear', firstTimerSprawling: 'followerSprawling' } as const
/**
 * R94's three players, each a linear first-timer: the advisor's taste (firstTimerLinear), every gentle
 * choice (a stegosaurus demo, plant-eaters for the advisor's animals, no predator deck or lighter
 * fence), and every dangerous one (a dilophosaurus demo, the most menacing animal it can afford,
 * menace weighed in every move).
 */
const NERVES = {
  firstTimerGentle: { taste: 'careful', demo: 'stegosaurus' },
  firstTimerDaring: { taste: 'daring', demo: 'dilophosaurus' },
} as const
const FIRST_TIMERS = { ...FIRST_TIMER_FOLLOWS, firstTimerGentle: 'followerLinear', firstTimerDaring: 'followerLinear' } as const
type Player = Persona | keyof typeof FIRST_TIMERS
const isFirstTimer = (who: Player): who is keyof typeof FIRST_TIMERS => who in FIRST_TIMERS

function playerInput(state: GameState, who: Player): GameInput | null {
  if (!isFirstTimer(who)) return personaInput(state, who)
  const follower = FIRST_TIMERS[who]
  const nerve = who in NERVES ? NERVES[who as keyof typeof NERVES] : null
  const plan = nerve === null ? FOLLOWERS[follower].follower : { ...FOLLOWERS[follower].follower, demo: nerve.demo }
  const taste = TASTES[nerve?.taste ?? 'firstTimer']
  if (state.act === 'seed' || state.act === 'build') {
    const input = nextFirstTimerInput(state, plan, taste)
    return input && ({ act: state.act, input } as GameInput)
  }
  // R75: the first-timer spends Series B by the hand, as it chose in Series A.
  const spend = state.act === 'operations' && seriesBToSpend(state) ? seriesBCommand(state, plan, taste) : null
  if (spend !== null) return { act: 'operations', input: { kind: 'tick', input: { command: { kind: 'rebuild', command: spend } } } }
  return personaInput(state, follower)
}

/**
 * `forceBridge`: a first bell that went public is answered as a miss instead (the bridge round, then
 * the bell again), so the same park is played both ways from that bell (the bridge mode).
 */
function playArc(persona: Player, seed: number, withNight: boolean, forceBridge = false): ArcRun {
  let state: GameState = newGame(seedOf(seed))
  const rounds: ArcRound[] = []
  const dayStretches: number[] = []
  const bells: ArcRun['bells'][number][] = []
  let largestMove = { deltaM: 0, kind: 'none' }
  let loops = 0
  let open: { name: string; commands: number; clicks: number; cashIn: number; spent: number } | null = null
  let ticks = 0
  let inputs = 0
  let inIpo = false
  let daysInStretch = 0
  let stuck: string | null = null
  const sirenClock: number[] = []
  const funded = (s: GameState): number => ('park' in s ? s.park.rounds.reduce((a, r) => a + r.amountM, 0) : 0)
  const close = (s: GameState): void => {
    if (open === null) return
    rounds.push({ name: open.name, commands: open.commands, clicks: open.clicks, cashInM: open.cashIn, spentM: open.spent, endValueM: 'park' in s ? ratePark(s.park, s.risk).valuationM : 0 })
    open = null
  }
  for (; inputs < MAX_INPUTS && state.act !== 'breach' && state.act !== 'ending'; inputs++) {
    if (state.act === 'ipo' && !inIpo)
      bells.push({
        valueM: state.valuation.totalM,
        outcome: state.outcome,
        pastContainLine: state.park.ipo.pastContainLine,
        sirens: state.park.operations?.events.length ?? 0,
        sirenCostM: -(state.valuation.incidentsM + state.valuation.killsM),
      })
    inIpo = state.act === 'ipo'
    if (forceBridge && state.act === 'ipo' && bells.length === 1 && state.outcome === 'public') {
      const ops = state.park.operations ?? { events: [], bridgeRounds: 0 }
      state = { ...state, outcome: 'bridge', park: { ...state.park, operations: { ...ops, bridgeRounds: 1 } } }
      bells[0] = { ...(bells[0] as ArcRun['bells'][number]), outcome: 'forcedBridge' }
    }
    const input = playerInput(state, persona)
    if (input === null) {
      stuck = `stopped in ${state.act}`
      break
    }
    const next = advanceGame(state, input)
    if (!next.ok) {
      stuck = `${state.act}: ${JSON.stringify(next.refusal)}`
      break
    }
    if (state.act === 'operations') ticks++
    if (next.state.act === 'operations') {
      const ops = next.state.ops
      const inDay = ops.phase.phase === 'day' ? ops.phase.tickInDay : 0
      for (const e of next.events) if (e.kind === 'siren') sirenClock.push((ops.day - 1) * OPERATIONS.secondsPerDay + inDay / TICK_HZ)
    }
    const command: BuilderCommand | null =
      (input.act === 'seed' || input.act === 'build') && input.input.kind === 'command'
        ? input.input.command
        : input.act === 'operations' && input.input.kind === 'tick' && input.input.input.command?.kind === 'rebuild'
          ? input.input.input.command.command
          : null
    if (command !== null) {
      if (daysInStretch > 0) {
        dayStretches.push(daysInStretch)
        daysInStretch = 0
      }
      const name = state.act === 'seed' ? 'seed' : state.act === 'build' ? state.round : `between days ${state.act === 'operations' ? state.ops.day : '?'}`
      if (open === null || open.name !== name) {
        close(state)
        open = { name, commands: 0, clicks: 0, cashIn: rounds.length === 0 ? funded(state) : 0, spent: 0 }
      }
      open.commands++
      open.clicks += clicksOf(command)
      if ('park' in next.state && command.kind !== 'openPark' && command.kind !== 'presentDemo') {
        const before = shownValue(state.park, state.risk)
        // R76: a move that finishes a walk the gauge showed as pending was announced; it is not ordinary.
        const announced = before.pendingM !== null && walkCheck(next.state.park).ok
        const deltaM = shownValue(next.state.park, next.state.risk).valueM - before.valueM
        if (command.kind === 'extendWalk' && walkCheck(next.state.park).ok && walkedAgain(next.state.park.walk) < walkedAgain(state.park.walk)) loops++
        if (!announced && Math.abs(deltaM) > Math.abs(largestMove.deltaM)) largestMove = { deltaM, kind: command.kind }
      }
      if ('park' in next.state) {
        open.spent += next.state.park.spentM - state.park.spentM
        open.cashIn += funded(next.state) - funded(state)
      }
    } else if (state.act === 'operations' && next.state.act === 'operations' && next.state.ops.day > state.ops.day) {
      close(state)
      daysInStretch++
    } else if (state.act !== next.state.act) {
      // Money a round brings arrives as the act changes (Series A, the bridge): it opens that round.
      if ('park' in next.state && 'park' in state && funded(next.state) > funded(state)) {
        close(state)
        open = { name: next.state.act === 'build' ? next.state.round : next.state.act, commands: 0, clicks: 0, cashIn: funded(next.state) - funded(state), spent: 0 }
      }
    }
    state = next.state
  }
  close(state)
  if (daysInStretch > 0) dayStretches.push(daysInStretch)
  const park = 'park' in state ? state.park : null
  let night: ArcRun['night'] = null
  if (state.act === 'breach' && withNight) {
    const level = state.level
    const before: RunResult = { final: state, ended: false, inputs, ticks: { operations: ticks, breach: 0 }, log: [], refusals: 0, counts: {} }
    const run = runOnFrom(before, { seed: seedOf(seed), persona: isFirstTimer(persona) ? FIRST_TIMERS[persona] : persona, maxInputs: MAX_INPUTS, profile: 'skilled' })
    night = {
      minutes: run.ticks.breach / TICK_HZ / 60,
      relays: level.relays.length,
      tourCells: level.tour.cells.length,
      publicCells: level.coverage.publicCells,
      animals: level.animals.length,
      ending: run.final.act === 'ending' ? run.final.card.ending : null,
    }
  }
  return {
    persona,
    seed,
    rounds,
    dayStretches,
    bells,
    largestMove,
    consoleMinutes: ticks / TICK_HZ / 60,
    pens: park?.pens.length ?? 0,
    walkCells: new Set(park?.walk ?? []).size,
    walkedAgain: walkedAgain(park?.walk ?? []),
    loops,
    views: park?.views.length ?? 0,
    profitAYearM: 'park' in state ? ratePark(state.park, state.risk).profitM : 0,
    sirenClock,
    night,
    stuck,
  }
}

const minutesOf = (r: ArcRun): number => r.rounds.reduce((a, x) => a + x.clicks, 0) / BUILDER_CLICKS_A_MINUTE + r.consoleMinutes + CARD_MINUTES * (1 + r.bells.length + r.dayStretches.reduce((a, b) => a + b, 0))

function reportArc(all: readonly ArcRun[]): void {
  const m = (x: number): string => `$${x.toFixed(0)}M`
  for (const persona of [...PERSONAS, ...(Object.keys(FIRST_TIMERS) as Player[])]) {
    const runs = all.filter((r) => r.persona === persona)
    if (runs.length === 0) continue
    console.log(`\n== ${persona}: ${runs.length} seeds; bells ${JSON.stringify(tally(runs, (r) => [r.bells.map((b) => b.outcome).join('>') || 'none']))}; day stretches ${JSON.stringify(tally(runs, (r) => [r.dayStretches.join('+') || 'none']))}`)
    const names = [...new Set(runs.flatMap((r) => r.rounds.map((x) => x.name)))]
    for (const name of names) {
      const rs = runs.flatMap((r) => r.rounds.filter((x) => x.name === name))
      const med = (f: (x: ArcRound) => number): string => f1(median(rs.map(f)))
      console.log(`  ${name} (${rs.length} runs): commands ${med((x) => x.commands)}, clicks ${med((x) => x.clicks)}, minutes ${f1(median(rs.map((x) => x.clicks / BUILDER_CLICKS_A_MINUTE)))}, cash in ${m(median(rs.map((x) => x.cashInM)))}, spent ${m(median(rs.map((x) => x.spentM)))}, value after ${m(median(rs.map((x) => x.endValueM)))}`)
    }
    const at = (f: (r: ArcRun) => number): string => `${f1(median(runs.map(f)))} (p10 ${f1(quantile(runs.map(f), 0.1))}, p90 ${f1(quantile(runs.map(f), 0.9))})`
    console.log(`  at the bell: pens ${at((r) => r.pens)}, walk cells ${at((r) => r.walkCells)} (walked again ${at((r) => r.walkedAgain)}, loops made ${at((r) => r.loops)}), views ${at((r) => r.views)}, profit a year ${at((r) => r.profitAYearM)}M; first bell ${m(median(runs.flatMap((r) => (r.bells[0] ? [r.bells[0].valueM] : []))))}`)
    console.log(`  minutes: console ${at((r) => r.consoleMinutes)}, all (builder clicks / ${BUILDER_CLICKS_A_MINUTE} + console + cards) ${at(minutesOf)}; building rounds ${at((r) => r.rounds.length)}`)
    const firstBells = runs.flatMap((r) => (r.bells[0] ? [r.bells[0].valueM / FUNDING.ipoGateM] : []))
    const contain = runs.filter((r) => r.bells.some((b) => b.pastContainLine)).length
    const moves = runs.map((r) => Math.abs(r.largestMove.deltaM) / FUNDING.ipoGateM)
    const first = runs.flatMap((r) => (r.bells[0] ? [r.bells[0]] : []))
    const q = (xs: number[]): string => `${f1(median(xs))} (p10 ${f1(quantile(xs, 0.1))}, p90 ${f1(quantile(xs, 0.9))})`
    const gaps = runs.flatMap((r) => r.sirenClock.slice(1).map((t, i) => t - (r.sirenClock[i] as number))).filter((g) => g >= 0)
    console.log(`  sirens: gaps between one and the next on the day's clock ${gaps.length > 0 ? `${q(gaps)} s, shortest ${f1(Math.min(...gaps))} s, under 3 s ${gaps.filter((g) => g < 3).length} of ${gaps.length}` : 'none'}`)
    console.log(`  R94: sirens in the opening week ${q(first.map((b) => b.sirens))}; what they cost $${q(first.map((b) => b.sirenCostM))}M; weeks with no siren past the forced one ${first.filter((b) => b.sirens <= OPERATIONS.minBreaches).length} of ${first.length}`)
    const lastBells = runs.flatMap((r) => (r.bells.length > 1 ? [(r.bells.at(-1) as ArcRun['bells'][number]).valueM / FUNDING.ipoGateM] : []))
    // Rule 59a: what the founder holds of it, the bridge's investors paid.
    const keep = 1 - FUNDING.bridgeStakeShare
    if (lastBells.length > 0) console.log(`  the bell after the bridge round: ${lastBells.length} runs, in gates ${f2(median(lastBells))} (p10 ${f2(quantile(lastBells, 0.1))}, p90 ${f2(quantile(lastBells, 0.9))}); the founder's ${Math.round(keep * 100)}% of it ${f2(median(lastBells) * keep)} (p90 ${f2(quantile(lastBells, 0.9) * keep)})`)
    console.log(`  R83: first bell in gates ${f2(median(firstBells))} (p10 ${f2(quantile(firstBells, 0.1))}, p90 ${f2(quantile(firstBells, 0.9))}); contain offered ${contain} of ${runs.length}; largest move in gates ${f2(median(moves))} (max ${f2(Math.max(...moves))}, by ${JSON.stringify(tally(runs, (r) => [r.largestMove.kind]))})`)
    const nights = runs.flatMap((r) => (r.night ? [r.night] : []))
    if (nights.length > 0) {
      const n = (f: (x: NonNullable<ArcRun['night']>) => number): string => f1(median(nights.map(f)))
      console.log(`  the night (skilled): minutes ${n((x) => x.minutes)}, relays ${n((x) => x.relays)}, tour cells ${n((x) => x.tourCells)}, public cells ${n((x) => x.publicCells)}, animals ${n((x) => x.animals)}; endings ${JSON.stringify(tally(nights, (x) => [x.ending ?? 'none']))}`)
    }
    for (const r of runs.filter((x) => x.stuck !== null)) console.log(`  STUCK seed ${r.seed}: ${r.stuck}`)
  }
}

const f2 = (x: number): string => x.toFixed(2)

async function arcBatch(which: string, from: number, count: number, workers: number, withNight: boolean): Promise<void> {
  const everyone: readonly Player[] = [...PERSONAS, ...(Object.keys(FIRST_TIMER_FOLLOWS) as Player[])]
  const personas = which === 'all' ? everyone : which === 'firstTimers' ? (Object.keys(FIRST_TIMERS) as Player[]) : which === 'nerves' ? (['firstTimerGentle', 'firstTimerLinear', 'firstTimerDaring'] as Player[]) : (which.split(',') as Player[])
  const jobs = personas.flatMap((persona) => Array.from({ length: count }, (_, i) => ({ persona, seed: from + i })))
  const results: ArcRun[] = []
  const self = fileURLToPath(import.meta.url)
  const lanes = Array.from({ length: Math.min(workers, jobs.length) }, (_, w) => jobs.filter((_, i) => i % workers === w))
  await Promise.all(
    lanes.map(
      (lane) =>
        new Promise<void>((resolve, reject) => {
          const child = fork(self, ['arcWorker', JSON.stringify(lane), withNight ? 'night' : 'noNight'], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
          child.on('message', (msg) => results.push(msg as ArcRun))
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited ${code}`))))
        }),
    ),
  )
  results.sort((a, b) => a.persona.localeCompare(b.persona) || a.seed - b.seed)
  reportArc(results)
}

const profilesOf = (arg: string | undefined): BreachProfile[] => {
  if (arg === undefined || arg === 'both') return PROFILES
  if (!PROFILES.includes(arg as BreachProfile)) throw new Error(`profile must be one of ${PROFILES.join(', ')} or both, got ${arg}`)
  return [arg as BreachProfile]
}

const [mode, ...args] = process.argv.slice(2)
// ---------------------------------------------------------------- the bridge against the first bell

/** One park both ways from its first bell: public there (when it was), and through the bridge to the bell after it. */
interface BridgePair {
  readonly persona: Player
  readonly seed: number
  readonly firstM: number
  readonly firstOutcome: string
  /** The bell after the bridge round: played (a real miss) or forced (a first bell that went public, answered as a miss). */
  readonly bridgeM: number | null
  readonly bridgeOutcome: string | null
  readonly forced: boolean
}

function playBridgePair(persona: Player, seed: number): BridgePair {
  const played = playArc(persona, seed, false)
  const first = played.bells[0]
  const forced = first?.outcome === 'public'
  const run = forced ? playArc(persona, seed, false, true) : played
  const after = run.bells[1] ?? null
  return { persona, seed, firstM: first?.valueM ?? 0, firstOutcome: first?.outcome ?? 'none', bridgeM: after?.valueM ?? null, bridgeOutcome: after?.outcome ?? null, forced }
}

/**
 * The founder's end at the bell, in gates: public at the first bell pays the valuation (a park that
 * missed would have paid at least the gate had it just made it); through the bridge, the valuation
 * after it times the stake the founder keeps, nothing if it sold.
 */
function reportBridge(pairs: readonly BridgePair[], keeps: readonly number[]): void {
  const gate = FUNDING.ipoGateM
  for (const persona of [...new Set(pairs.map((p) => p.persona))]) {
    const ps = pairs.filter((p) => p.persona === persona)
    const firstG = (p: BridgePair): number => Math.max(p.firstM, gate) / gate
    const viaG = (p: BridgePair, keep: number): number => (p.bridgeOutcome === 'public' ? ((p.bridgeM as number) * keep) / gate : 0)
    console.log(`\n== ${persona}: ${ps.length} seeds; first bell ${JSON.stringify(tally(ps, (p) => [p.firstOutcome]))}; after the bridge ${JSON.stringify(tally(ps, (p) => [p.bridgeOutcome ?? 'none']))}`)
    console.log(`  first bell (made, or the gate it just missed) in gates ${f2(median(ps.map(firstG)))} (p10 ${f2(quantile(ps.map(firstG), 0.1))}, p90 ${f2(quantile(ps.map(firstG), 0.9))})`)
    for (const keep of keeps) {
      const via = ps.map((p) => viaG(p, keep))
      const ahead = ps.filter((p) => viaG(p, keep) > firstG(p) + 1e-9)
      const worst = Math.max(...ps.map((p) => viaG(p, keep) / firstG(p)))
      console.log(
        `  founder keeps ${Math.round(keep * 100)}% after the bridge: in gates ${f2(median(via))} (p10 ${f2(quantile(via, 0.1))}, p90 ${f2(quantile(via, 0.9))}); ` +
          `the bridge ends ahead on ${ahead.length} of ${ps.length}${ahead.length > 0 ? ` (seeds ${ahead.map((p) => p.seed).join(', ')})` : ''}; worst bridge / first ${f2(worst)}`,
      )
    }
  }
}

async function bridgeBatch(which: string, from: number, count: number, workers: number, out: string | null): Promise<void> {
  const personas = which.split(',') as Player[]
  const jobs = personas.flatMap((persona) => Array.from({ length: count }, (_, i) => ({ persona, seed: from + i })))
  const results: BridgePair[] = []
  const self = fileURLToPath(import.meta.url)
  const lanes = Array.from({ length: Math.min(workers, jobs.length) }, (_, w) => jobs.filter((_, i) => i % workers === w))
  await Promise.all(
    lanes.map(
      (lane) =>
        new Promise<void>((resolve, reject) => {
          const child = fork(self, ['bridgeWorker', JSON.stringify(lane)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
          child.on('message', (msg) => results.push(msg as BridgePair))
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited ${code}`))))
        }),
    ),
  )
  results.sort((a, b) => a.persona.localeCompare(b.persona) || a.seed - b.seed)
  if (out !== null) writeFileSync(out, JSON.stringify(results, null, 1))
  reportBridge(results, [1, 1 - FUNDING.bridgeStakeShare])
}

// ---------------------------------------------------------------- the strongpoint's choice (R97)

/** Deaths so far: each lethal hit, the player's included (the card's count). */
const deathsIn = (s: GameState): number => (s.act === 'breach' ? s.breach.hits : s.act === 'ending' ? s.card.hits : []).filter((h) => h.died).length

/** How one night ended, from the arrival at the strongpoint on. */
interface ChoiceEnd {
  readonly ending: 'contain' | 'escape' | null
  /** Contain was chosen at some point after the arrival. */
  readonly tried: boolean
  /** Lethal hits after the arrival. */
  readonly deathsAfter: number
  readonly minutesAfter: number
  /** Why the branch was cut short: the bot gave up the contain walk with nobody left, or the clock ran out. */
  readonly cut: 'gaveUp' | 'clock' | null
  /** The ending card's share, as the rules read the night (R97's facts, approximate until the choice's tick is recorded). */
  readonly share: number | null
}

interface ChoiceRun {
  readonly persona: Player
  readonly profile: BreachProfile
  readonly seed: number
  readonly outcome: string
  readonly valuationM: number
  readonly sold: boolean
  readonly offered: boolean
  /** At the first arrival with contain offered: deaths on the way, the detail with you, flares in hand. Null if never arrived offered. */
  readonly arrival: { readonly deaths: number; readonly withYou: number; readonly flares: number; readonly minutes: number } | null
  readonly played: ChoiceEnd
  /** The other choice from the same arrival: escape there if the player contained, contain if it escaped. */
  readonly other: ChoiceEnd | null
  readonly minutes: number
  readonly deaths: number
}

const NIGHT_CAP_TICKS = 90 * 60 * TICK_HZ

/**
 * Plays the night on from `start` with the persona's night bot. `force` sends that choice the first
 * time the strongpoint asks; after that the bot chooses as it always does, with `force` as its plan.
 * Stops at the first arrival with contain offered when `stopAtArrival`.
 */
function nightFrom(start: GameState, mind0: BotMind, who: Persona, profile: BreachProfile, force: 'contain' | 'escape' | null, stopAtArrival: boolean) {
  const style = playStyleOf(who)
  const plan = force ?? style.atStrongpoint
  let state = start
  let mind = mind0
  let tried = false
  let forced = force === null
  let idleInside = 0
  let cut: ChoiceEnd['cut'] = null
  const t0 = state.act === 'breach' ? state.breach.tick : 0
  while (state.act === 'breach') {
    const b = state.breach
    if (stopAtArrival && b.phase === 'atStrongpoint' && state.level.ending.containOffered) break
    if (b.tick - t0 > NIGHT_CAP_TICKS) {
      cut = 'clock'
      break
    }
    // The bot walks back to the strongpoint to choose again when its last member is gone (r92); one
    // forced onto the contain walk from inside it with nobody stands there: it has given up.
    if (b.phase === 'contain' && b.withYou.length === 0 && b.player.inside === state.level.strongpoint) idleInside++
    else idleInside = 0
    if (idleInside > 5 * TICK_HZ) {
      cut = 'gaveUp'
      break
    }
    const step = nextBreachStep(state, style.skill, plan, profile, mind)
    mind = step.mind
    let input = step.input
    if (!forced && b.phase === 'atStrongpoint') {
      input = { ...input, choose: force }
      forced = true
    }
    if (b.phase === 'atStrongpoint' && input.choose === 'contain') tried = true
    let next = advanceGame(state, { act: 'breach', input })
    if (!next.ok) {
      const legal = legalInputs(state)
      if (legal.ended) break
      next = advanceGame(state, legal.inputs[0] as GameInput)
      if (!next.ok) throw new Error('a legal input was refused')
    }
    state = next.state
  }
  return { state, mind, tried, cut }
}

function playChoice(who: Player, seed: number): ChoiceRun[] {
  let state: GameState = newGame(seedOf(seed))
  for (let i = 0; i < MAX_INPUTS && state.act !== 'breach' && state.act !== 'ending'; i++) {
    const input = playerInput(state, who)
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) break
    state = next.state
  }
  const nightWho = isFirstTimer(who) ? FIRST_TIMERS[who] : who
  const bridged = 'park' in state && state.park.rounds.some((r) => r.kind === 'bridge')
  const outcome = state.act !== 'breach' ? 'none' : !state.park.ipo.reached ? 'sold' : bridged ? 'bridgePublic' : 'public'
  if (state.act !== 'breach') return []
  const breach = state
  return PROFILES.map((profile): ChoiceRun => {
    const minutesOfTicks = (t: number): number => t / TICK_HZ / 60
    const startTick = breach.breach.tick
    const toArrival = nightFrom(breach, FRESH_MIND, nightWho, profile, null, true)
    const atArrival = toArrival.state
    const arrived = atArrival.act === 'breach' && atArrival.breach.phase === 'atStrongpoint'
    const arrival =
      arrived && atArrival.act === 'breach'
        ? { deaths: deathsIn(atArrival), withYou: atArrival.breach.withYou.length, flares: atArrival.breach.flares, minutes: minutesOfTicks(atArrival.breach.tick - startTick) }
        : null
    const endOf = (r: ReturnType<typeof nightFrom>, from: GameState): ChoiceEnd => {
      const fromTick = from.act === 'breach' ? from.breach.tick : 0
      const endTick = r.state.act === 'breach' ? r.state.breach.tick : r.state.act === 'ending' ? Math.round(r.state.card.breachSeconds * TICK_HZ) : fromTick
      return {
        ending: r.state.act === 'ending' ? r.state.card.ending : null,
        tried: r.tried,
        deathsAfter: deathsIn(r.state) - deathsIn(from),
        minutesAfter: minutesOfTicks(endTick - fromTick),
        cut: r.cut,
        share: r.state.act === 'ending' ? r.state.card.sharePercent : null,
      }
    }
    if (arrival === null) {
      const whole = nightFrom(atArrival, toArrival.mind, nightWho, profile, null, false)
      const end = endOf(whole, breach)
      return { persona: who, profile, seed, outcome, valuationM: breach.park.ipo.valuationM, sold: !breach.park.ipo.reached, offered: breach.level.ending.containOffered, arrival, played: end, other: null, minutes: end.minutesAfter, deaths: deathsIn(whole.state) }
    }
    const played = nightFrom(atArrival, toArrival.mind, nightWho, profile, null, false)
    const playedEnd = endOf(played, atArrival)
    const otherChoice = playedEnd.tried ? 'escape' : 'contain'
    const other = nightFrom(atArrival, toArrival.mind, nightWho, profile, otherChoice, false)
    return {
      persona: who,
      profile,
      seed,
      outcome,
      valuationM: breach.park.ipo.valuationM,
      sold: !breach.park.ipo.reached,
      offered: true,
      arrival,
      played: playedEnd,
      other: endOf(other, atArrival),
      minutes: arrival.minutes + playedEnd.minutesAfter,
      deaths: arrival.deaths + playedEnd.deathsAfter,
    }
  })
}

async function choiceBatch(which: string, from: number, count: number, workers: number, out: string | null): Promise<void> {
  const everyone: readonly Player[] = [...PERSONAS, 'firstTimerLinear', 'firstTimerGentle', 'firstTimerDaring']
  const personas = which === 'all' ? everyone : (which.split(',') as Player[])
  const jobs = personas.flatMap((persona) => Array.from({ length: count }, (_, i) => ({ persona, seed: from + i })))
  const results: ChoiceRun[] = []
  const self = fileURLToPath(import.meta.url)
  const lanes = Array.from({ length: Math.min(workers, jobs.length) }, (_, w) => jobs.filter((_, i) => i % workers === w))
  await Promise.all(
    lanes.map(
      (lane) =>
        new Promise<void>((resolve, reject) => {
          const child = fork(self, ['choiceWorker', JSON.stringify(lane)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
          child.on('message', (msg) => results.push(msg as ChoiceRun))
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited ${code}`))))
        }),
    ),
  )
  results.sort((a, b) => a.persona.localeCompare(b.persona) || a.profile.localeCompare(b.profile) || a.seed - b.seed)
  if (out !== null) writeFileSync(out, JSON.stringify(results, null, 1))
  reportChoice(results)
}

function reportChoice(all: readonly ChoiceRun[]): void {
  for (const r of all) console.log(JSON.stringify(r))
}

// ---------------------------------------------------------------- the sirens (R86)

/** What one siren's answer cost: guests hurt, a member injured, an animal killed. */
interface SirenRun {
  readonly persona: Persona
  readonly policy: SirenPolicy
  readonly seed: number
  readonly sirens: number
  readonly stuns: number
  readonly lethals: number
  readonly incidents: number
  readonly injured: number
  readonly killsM: number
  readonly incidentsM: number
  readonly bellM: number
  readonly outcome: string
}

/**
 * How a player answers a siren. `first`: the first button, the nearest station with stun rounds (the
 * console's defaults). `reads`: the button that costs least by what the console shows, a member hurt
 * counted as a guest hurt (an incident's share of the value).
 */
type SirenPolicy = 'first' | 'reads'

function sirenAnswer(state: Extract<GameState, { act: 'operations' }>, policy: SirenPolicy): GameInput | null {
  const { ops, park } = state
  if (ops.phase.phase !== 'day') return null
  const alarm = ops.alarms.find((a) => a.state.phase === 'loose')
  if (!alarm) return null
  const busy = new Set(ops.alarms.flatMap((a) => (a.state.phase === 'responding' ? [a.state.team.station] : [])))
  const { incidentM, killM } = sirenCostsM(park, state.risk, alarm.pen)
  let best: { station: (typeof park.stations)[number]; rounds: 'stun' | 'lethal'; cost: number } | null = null
  for (const station of park.stations) {
    if (busy.has(station)) continue
    const route = teamRoute(park, station, alarm.pen)
    if (route === null) continue
    const steps = routeSteps(route)
    for (const rounds of policy === 'first' ? (['stun'] as const) : (['stun', 'lethal'] as const)) {
      const hurt = hurtChance(park, alarm.pen, steps, rounds) * incidentM
      const cost = policy === 'first' ? steps : hurt + (rounds === 'stun' ? injuryChance(park, alarm.pen) * incidentM : killM)
      if (best === null || cost < best.cost) best = { station, rounds, cost }
    }
  }
  if (best === null) return null
  return { act: 'operations', input: { kind: 'tick', input: { command: { kind: 'dispatch', alarm: alarm.id, station: best.station, rounds: best.rounds } } } }
}

function playSirens(persona: Persona, seed: number, policy: SirenPolicy): SirenRun {
  let state: GameState = newGame(seedOf(seed))
  let bell: { valueM: number; outcome: string; incidentsM: number; killsM: number } | null = null
  // The first bell ends the run: the sirens of the opening week are what it measures.
  for (let i = 0; i < MAX_INPUTS && bell === null && state.act !== 'breach' && state.act !== 'ending'; i++) {
    const input = (state.act === 'operations' ? sirenAnswer(state, policy) : null) ?? personaInput(state, persona)
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) break
    state = next.state
    if (state.act === 'ipo') bell = { valueM: state.valuation.totalM, outcome: state.outcome, incidentsM: state.valuation.incidentsM, killsM: state.valuation.killsM }
  }
  const events = 'park' in state ? (state.park.operations?.events ?? []) : []
  return {
    persona,
    policy,
    seed,
    sirens: events.length,
    stuns: events.filter((e) => e.rounds === 'stun').length,
    lethals: events.filter((e) => e.rounds === 'lethal').length,
    incidents: events.filter((e) => e.incident !== null).length,
    injured: events.filter((e) => e.injured !== null).length,
    killsM: -(bell?.killsM ?? 0),
    incidentsM: -(bell?.incidentsM ?? 0),
    bellM: bell?.valueM ?? 0,
    outcome: bell?.outcome ?? 'none',
  }
}

async function sirensBatch(persona: Persona, from: number, count: number, workers: number): Promise<void> {
  const jobs = (['first', 'reads'] as const).flatMap((policy) => Array.from({ length: count }, (_, i) => ({ persona, policy, seed: from + i })))
  const results: SirenRun[] = []
  const self = fileURLToPath(import.meta.url)
  const lanes = Array.from({ length: Math.min(workers, jobs.length) }, (_, w) => jobs.filter((_, i) => i % workers === w))
  await Promise.all(
    lanes.map(
      (lane) =>
        new Promise<void>((resolve, reject) => {
          const child = fork(self, ['sirenWorker', JSON.stringify(lane)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
          child.on('message', (msg) => results.push(msg as SirenRun))
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker exited ${code}`))))
        }),
    ),
  )
  for (const policy of ['first', 'reads'] as const) {
    const runs = results.filter((r) => r.policy === policy)
    const mean = (f: (r: SirenRun) => number): string => f1(runs.reduce((a, r) => a + f(r), 0) / Math.max(1, runs.length))
    const per = (f: (r: SirenRun) => number): string => f1(runs.reduce((a, r) => a + f(r), 0) / Math.max(1, runs.reduce((a, r) => a + r.sirens, 0)))
    console.log(
      `${persona} ${policy} (${runs.length} seeds): sirens a run ${mean((r) => r.sirens)} (stun ${mean((r) => r.stuns)}, lethal ${mean((r) => r.lethals)}); ` +
        `a run's cost: guests hurt ${mean((r) => r.incidents)} times, members injured ${mean((r) => r.injured)}, incidents of both $${mean((r) => r.incidentsM)}M, kills $${mean((r) => r.killsM)}M; ` +
        `a siren's cost: $${per((r) => r.incidentsM + r.killsM)}M and ${per((r) => r.injured)} members; bell median $${f1(median(runs.map((r) => r.bellM)))}M; ` +
        `outcomes ${JSON.stringify(tally(runs, (r) => [r.outcome]))}`,
    )
  }
  // Seed by seed: the same sirens come to both (the days roll by seed), so the bells compare pair by pair.
  const reads = new Map(results.filter((r) => r.policy === 'reads').map((r) => [r.seed, r]))
  const pairs = results.filter((r) => r.policy === 'first').flatMap((f) => {
    const r = reads.get(f.seed)
    return r ? [{ gainM: r.bellM - f.bellM, members: f.injured - r.injured }] : []
  })
  console.log(
    `reads against first, seed by seed (${pairs.length}): bell higher on ${pairs.filter((p) => p.gainM > 0.05).length}, equal on ${pairs.filter((p) => Math.abs(p.gainM) <= 0.05).length}, ` +
      `lower on ${pairs.filter((p) => p.gainM < -0.05).length}; mean gain $${f1(pairs.reduce((a, p) => a + p.gainM, 0) / Math.max(1, pairs.length))}M; ` +
      `members kept for the night ${f1(pairs.reduce((a, p) => a + p.members, 0) / Math.max(1, pairs.length))} a run`,
  )
}

if (mode === 'bridgeWorker') {
  for (const job of JSON.parse(args[0] ?? '[]') as { persona: Player; seed: number }[]) process.send?.(playBridgePair(job.persona, job.seed))
} else if (mode === 'bridge') {
  await bridgeBatch(args[0] ?? 'careful,firstTimerLinear,firstTimerDaring', Number(args[1] ?? 1), Number(args[2] ?? 30), Number(args[3] ?? 2), args[4] ?? null)
} else if (mode === 'choiceWorker') {
  for (const job of JSON.parse(args[0] ?? '[]') as { persona: Player; seed: number }[]) for (const run of playChoice(job.persona, job.seed)) process.send?.(run)
} else if (mode === 'choice') {
  await choiceBatch(args[0] ?? 'all', Number(args[1] ?? 1), Number(args[2] ?? 30), Number(args[3] ?? 4), args[4] ?? null)
} else if (mode === 'worker') {
  for (const job of JSON.parse(args[0] ?? '[]') as { persona: Persona; seed: number; profiles: BreachProfile[] }[]) process.send?.(playOne(job.persona, job.seed, job.profiles))
} else if (mode === 'firstWorker') {
  for (const job of JSON.parse(args[0] ?? '[]') as { persona: Persona; seed: number }[]) process.send?.(playFirstHalf(job.persona, job.seed))
} else if (mode === 'arcWorker') {
  for (const job of JSON.parse(args[0] ?? '[]') as { persona: Player; seed: number }[]) process.send?.(playArc(job.persona, job.seed, args[1] !== 'noNight'))
} else if (mode === 'sirenWorker') {
  for (const job of JSON.parse(args[0] ?? '[]') as { persona: Persona; policy: SirenPolicy; seed: number }[]) process.send?.(playSirens(job.persona, job.seed, job.policy))
} else if (mode === 'sirens') {
  await sirensBatch((args[0] ?? 'thrillSeeker') as Persona, Number(args[1] ?? 1), Number(args[2] ?? 10), Number(args[3] ?? 4))
} else if (mode === 'arc') {
  await arcBatch(args[0] ?? 'all', Number(args[1] ?? 1), Number(args[2] ?? 10), Number(args[3] ?? 4), args[4] !== 'noNight')
} else if (mode === 'first') {
  await firstHalfBatch(args[0] ?? 'all', Number(args[1] ?? 1), Number(args[2] ?? 20), Number(args[3] ?? 4))
} else if (mode === 'batch') {
  await batch(args[0] ?? 'all', Number(args[1] ?? 1), Number(args[2] ?? 60), Number(args[3] ?? 4), profilesOf(args[4]))
} else {
  const persona = (mode ?? 'thrillSeeker') as Persona
  if (!PERSONAS.includes(persona)) throw new Error(`persona must be one of ${PERSONAS.join(', ')}, got ${persona}`)
  const seed = seedOf(Number(args[0] ?? 20261217))
  const [profile] = profilesOf(args[1] ?? 'skilled')
  const started = performance.now()
  const run = runToEnd({ seed, persona, maxInputs: MAX_INPUTS, profile })
  for (const line of run.log) console.log(line)
  console.log(
    `${persona} seed ${seed} (${profile}): ${run.ended ? `ended in ${run.final.act}` : `stopped in ${run.final.act}`}, ` +
      `${run.inputs} inputs, ${run.refusals} refused, ${run.ticks.operations} operations ticks, ${run.ticks.breach} breach ticks, ` +
      `${Math.round(performance.now() - started)} ms`,
  )
  if (!run.ended) process.exitCode = 1
}
