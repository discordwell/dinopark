// Usage: node tools/core-nights.ts [--seeds 1-60] [--players follower,optimiser,careful] [--cuts 2,6]
//                                  [--night skilled,firstTimer] [--jobs 4] [--json out.json]
// The new park at night, played: for each scripted player and seed, the park at the cut (after
// round two: when round three opens, before its first click; after round six: the park at the end),
// the night `nightOf` builds on it, and that night played to its ending by each night player. Prints
// per player, cut and night player: nights ended, levels with the lead and at least one errand, and
// nights where the walker pressed to move for a minute and stayed in place, then every failure with its seed.
import { fork } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { GameState } from '../src/contract/game.ts'
import type { Seed } from '../src/contract/ids.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { nightOf, nightReportOf } from '../src/core/frontback/night.ts'
import type { NightReport } from '../src/core/frontback/morning.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { parkAtRound, playGame } from '../src/core/frontback/play.ts'
import { readPark } from '../src/core/frontback/rules.ts'
import { PLAYERS, type PlayerName } from '../src/core/frontback/players.ts'
import { advanceGame } from '../src/core/game.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { FRESH_MIND, nextBreachStep } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'

interface Row {
  player: PlayerName
  seed: number
  cut: number
  night: BreachProfile
  ending: string | null
  minutes: number
  lead: boolean
  errands: number
  /**
   * Longest time the walker pressed to move and stayed within a few metres of one place, outside any
   * refuge, in seconds, and where (a relay's hold and a pause to read the map are not counted: no move is asked).
   */
  stillSeconds: number
  stillAt: string
  /** At the Ice Age's cut: the park met the Act; how the cut came; and after the morning, the IPO's first deadline and verdict. */
  actMet: boolean
  by: string
  ipoFirst: boolean | null
  ipoMet: boolean | null
  broken: number
}

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
const [lo, hi] = arg('seeds', '1-60').split('-').map(Number) as [number, number]
const players = arg('players', PLAYERS.join(',')).split(',') as PlayerName[]
const cuts = arg('cuts', '2,6').split(',').map(Number)
const nights = arg('night', 'skilled,firstTimer').split(',') as BreachProfile[]
const jobs = Math.max(1, Math.min(3, Number(arg('jobs', '1'))))

/** An hour of night: still going after it, the night is stuck. */
const NIGHT_TICKS_MAX = 60 * 60 * TICK_HZ
/** Standing within this many metres of one spot counts as standing still. */
const STILL_METRES = 3

type Played = Omit<Row, 'player' | 'seed' | 'cut' | 'night' | 'actMet' | 'by' | 'ipoFirst' | 'ipoMet' | 'broken'> & { report: NightReport }

function playOne(park: FbPark, seed: number, profile: BreachProfile): Played {
  const cut = nightOf(park, seed as Seed)
  if (cut.act.act !== 'breach') throw new Error('nightOf did not cut to a breach')
  const relays = cut.act.level.relays
  let state: GameState = cut.act
  let mind = FRESH_MIND
  let ticks = 0
  let anchor = cut.act.breach.player.at
  let pushing = 0
  let stillTicks = 0
  let stillAt = ''
  while (state.act === 'breach' && ticks < NIGHT_TICKS_MAX) {
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`the breach refused a scripted input: ${JSON.stringify(next.refusal)}`)
    state = next.state
    ticks++
    if (state.act !== 'breach') break
    const b = state.breach
    const sheltered = b.player.inside !== null || b.player.underground !== null || b.opening !== null || b.phase !== 'crossing'
    if (sheltered || distance(anchor, b.player.at) > STILL_METRES) {
      anchor = b.player.at
      pushing = 0
    } else if (step.input.moveX !== 0 || step.input.moveZ !== 0) {
      pushing++
      if (pushing > stillTicks) {
        stillTicks = pushing
        const m = cut.act.level.cellWorldMetres
        stillAt = `(${Math.floor(b.player.at.x / m)},${Math.floor(b.player.at.z / m)}) at ${(ticks / TICK_HZ / 60).toFixed(1)} min`
      }
    }
  }
  // A night with no ending reports every pen out and nobody lost, so the game can go on to the bell.
  const report: NightReport = state.act === 'ending'
    ? nightReportOf(park, cut.act.level, state.card)
    : { ending: 'contain', broken: park.pens.map((p) => p.id), fallen: [] }
  return {
    report,
    ending: state.act === 'ending' ? state.card.ending : null,
    minutes: ticks / TICK_HZ / 60,
    lead: relays.some((r) => r.kind === 'lead'),
    errands: relays.filter((r) => r.kind !== 'lead').length,
    stillSeconds: stillTicks / TICK_HZ,
    stillAt,
  }
}

function rowsFor(seeds: readonly number[]): Row[] {
  const out: Row[] = []
  for (const player of players)
    for (const seed of seeds)
      for (const cut of cuts) {
        if (cut < 6) {
          const park = parkAtRound(seed, player, cut)
          for (const night of nights) {
            const { report: _, ...played } = playOne(park, seed, night)
            out.push({ player, seed, cut, night, ...played, actMet: readPark(park).breaches.length === 0, by: '', ipoFirst: null, ipoMet: null, broken: 0 })
          }
          continue
        }
        // The Ice Age's cut: the night inside the game, which then plays on from the morning to the bell.
        for (const night of nights) {
          let played: Played | null = null
          let actMet = false
          const g = playGame(seed, player, undefined, {
            night: (park) => {
              actMet = readPark(park).breaches.length === 0
              played = playOne(park, seed, night)
              return played.report
            },
          })
          const p = played as Played | null
          if (!p) throw new Error(`no cut on ${player} seed ${seed}`)
          const { report, ...rest } = p
          const ipo = g.park.record.find((r) => r.round === 5)
          out.push({ player, seed, cut, night, ...rest, actMet, by: g.park.attack?.by ?? '', ipoFirst: ipo?.firstDeadline ?? false, ipoMet: ipo?.met ?? false, broken: report.broken.length })
        }
      }
  return out
}

const pct = (n: number, d: number): string => `${n}/${d}`

function report(rows: readonly Row[]): void {
  console.log(`seeds ${lo}-${hi}: nights ended, levels with the lead and an errand, nights pinned for a minute`)
  console.log('player     cut  night        ended   lead+errand  pinned>=60s  Act met  IPO first/met after')
  for (const player of players)
    for (const cut of cuts)
      for (const night of nights) {
        const rs = rows.filter((r) => r.player === player && r.cut === cut && r.night === night)
        const ended = rs.filter((r) => r.ending !== null).length
        const level = rs.filter((r) => r.lead && r.errands > 0).length
        const still = rs.filter((r) => r.stillSeconds >= 60).length
        const act = rs.filter((r) => r.actMet).length
        const ipo = cut >= 6 ? `${rs.filter((r) => r.ipoFirst).length}/${rs.filter((r) => r.ipoMet).length}` : ''
        const endedMet = rs.filter((r) => r.actMet && r.ending !== null).length
        console.log(`${player.padEnd(10)} ${String(cut).padEnd(4)} ${night.padEnd(12)} ${pct(ended, rs.length).padEnd(7)} ${pct(level, rs.length).padEnd(12)} ${String(still).padEnd(12)} ${`${act} (${endedMet} ended)`.padEnd(8)} ${ipo}`)
      }
  const all = rows.length
  console.log(`all: ended ${rows.filter((r) => r.ending !== null).length}/${all}, lead+errand ${rows.filter((r) => r.lead && r.errands > 0).length}/${all}, still ${rows.filter((r) => r.stillSeconds >= 60).length}`)
  const bad = rows.filter((r) => r.ending === null || !r.lead || r.errands === 0 || r.stillSeconds >= 60)
  for (const r of bad) console.log(`  ${r.player} seed ${r.seed} cut ${r.cut} ${r.night}: ${r.ending ?? 'no ending'} ${r.minutes.toFixed(1)} min, lead ${r.lead}, errands ${r.errands}, still ${r.stillSeconds.toFixed(0)} s ${r.stillAt}, Act ${r.actMet ? 'met' : 'breached'}${r.by ? `, cut by ${r.by}` : ''}`)
}

const seeds = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
if (process.send) {
  process.on('message', (part: number[]) => {
    process.send!(rowsFor(part))
    process.exit(0)
  })
} else if (jobs === 1) {
  const rows = rowsFor(seeds)
  report(rows)
  const json = arg('json', '')
  if (json) writeFileSync(json, JSON.stringify(rows))
} else {
  const parts = Array.from({ length: jobs }, (_, j) => seeds.filter((_, i) => i % jobs === j))
  const self = fileURLToPath(import.meta.url)
  const results = await Promise.all(parts.map((part) => new Promise<Row[]>((resolve, reject) => {
    const child = fork(self, process.argv.slice(2))
    child.once('message', (rows) => resolve(rows as Row[]))
    child.once('error', reject)
    child.send(part)
  })))
  const rows = results.flat().sort((a, b) => a.seed - b.seed)
  report(rows)
  const json = arg('json', '')
  if (json) writeFileSync(json, JSON.stringify(rows))
}
