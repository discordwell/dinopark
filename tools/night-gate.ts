// Usage: node tools/night-gate.ts [--jobs 4] [--from 1] [--count 8] [--switches published,rifleAtDoor,...,ruled,05]
// The publish gate's batch (`pnpm play:node batch all 1 8 4 skilled`, ~/coordinator/bin/worker-gate-run.sh) under
// 05's held switches (Addendum 12): each of the new core's builders (follower, optimiser, careful) builds seeds
// from..from+count-1 to the cut, the park is cut to the night (nightOf, as tools/play-node.ts playOne does), the
// switches are set by `holding05` (as night-rows and night-table set them), and the night is played by the
// skilled profile of the builder's night persona to its ending. The gate passes a batch when every night ends in
// escape or contain (local-gate.sh). Prints, per switch setting, a cell a night: its ending and its minutes.
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import type { Held05 } from '../src/contract/level.ts'
import { holding05 } from '../src/core/breach/held.ts'
import { ALL_05, HELD_05 } from '../src/core/data/held.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { PLAYERS, type PlayerName } from '../src/core/frontback/players.ts'
import { seedOf } from '../src/core/ids.ts'
import type { Persona } from '../src/core/scripted/personas.ts'
import { runOnFrom, type RunResult } from '../src/core/scripted/run.ts'
import { PUBLISHED_05 } from './night-parks.ts'
import { parkAtTheCut } from '../src/core/testing/referenceParks.ts'

/** tools/play-node.ts's, so the batch here is the gate's night for night. */
const MAX_INPUTS = 400_000
const NIGHT_PERSONA: Readonly<Record<PlayerName, Persona>> = { follower: 'followerLinear', optimiser: 'thrillSeeker', careful: 'careful' }

const SWITCHES = Object.keys(HELD_05) as (keyof Held05)[]
/** `published` is the rules' table as the gate plays it (HELD_05), `ruled` the owner's two of 2026-12-19 on (PUBLISHED_05), `05` all four. */
const settingOf = (name: string): Held05 => (name === 'published' ? HELD_05 : name === 'ruled' ? PUBLISHED_05 : name === '05' ? ALL_05 : { ...HELD_05, [name]: true })

interface Job {
  readonly setting: string
  readonly player: PlayerName
  readonly seed: number
}
interface Cell extends Job {
  readonly ending: string
  readonly minutes: number
  /** Hits that landed on a man or on you, and the flares thrown: a switch the night never reaches changes nothing. */
  readonly hits: number
  readonly flares: number
}

function playOne({ setting, player, seed }: Job): Cell {
  const { act } = nightOf(parkAtTheCut(seed, player), seedOf(seed))
  const start = holding05(act, settingOf(setting))
  const before: RunResult = { final: start, ended: false, inputs: 0, ticks: { operations: 0, breach: 0 }, log: [], refusals: 0, counts: {} }
  const run = runOnFrom(before, { seed: seedOf(seed), persona: NIGHT_PERSONA[player], maxInputs: MAX_INPUTS, profile: 'skilled' })
  const ending = run.ended && run.final.act === 'ending' ? run.final.card.ending : `stuck in ${run.final.act}`
  const hits = run.final.act === 'ending' ? run.final.card.hits.length : run.final.act === 'breach' ? run.final.breach.hits.length : 0
  return { setting, player, seed, ending, minutes: run.ticks.breach / TICK_HZ / 60, hits, flares: run.counts['flareThrown'] ?? 0 }
}

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? (process.argv[i + 1] ?? fallback) : fallback
}

if (process.argv[2] === 'worker') {
  process.on('message', (jobs: Job[]) => {
    process.send!(jobs.map(playOne), () => process.exit(0))
  })
} else {
  const from = Number(arg('from', '1'))
  const count = Number(arg('count', '8'))
  const jobsN = Math.max(1, Number(arg('jobs', '4')))
  const settings = arg('switches', ['published', ...SWITCHES, 'ruled', '05'].join(',')).split(',')
  for (const s of settings) if (s !== 'published' && s !== 'ruled' && s !== '05' && !SWITCHES.includes(s as keyof Held05)) throw new Error(`no switch ${s}: ${SWITCHES.join(', ')}, published, ruled or 05`)
  // A builder's seed to one process, every setting with it, so each park is built in one process.
  const jobs = PLAYERS.flatMap((player) => Array.from({ length: count }, (_, i) => settings.map((setting): Job => ({ setting, player, seed: from + i }))))
  const lanes = Array.from({ length: Math.min(jobsN, jobs.length) }, (_, w) => jobs.filter((_, i) => i % jobsN === w).flat())
  const started = Date.now()
  const self = fileURLToPath(import.meta.url)
  const cells = (await Promise.all(lanes.map((lane) => new Promise<Cell[]>((resolve, reject) => {
    const child = fork(self, ['worker'])
    child.once('message', (m) => resolve(m as Cell[]))
    child.once('error', reject)
    child.once('exit', (code) => reject(new Error(`a gate process exited ${code} before its nights came`)))
    child.send(lane)
  })))).flat()
  const passes = (c: Cell): boolean => c.ending === 'escape' || c.ending === 'contain'
  console.log(`# The gate's batch under 05's switches (${cells.length} nights, ${Math.round((Date.now() - started) / 60000)} min)\n`)
  console.log(`Each cell: how the skilled night ended, its minutes, and h<hits on a man or you>/f<flares thrown>. The gate passes a batch whose ${PLAYERS.length * count} nights all end in escape or contain.\n`)
  for (const setting of settings) {
    const mine = cells.filter((c) => c.setting === setting)
    const ok = mine.filter(passes).length
    console.log(`## ${setting === 'published' ? 'as the gate plays it (HELD_05)' : setting === 'ruled' ? "the owner's ruling (rifleAtDoor and everyHitKillsTheMan on)" : setting === '05' ? "05's way (every switch on)" : `${setting} on`}: ${ok} of ${mine.length} end, the batch ${ok === mine.length ? 'passes' : '**fails**'}\n`)
    console.log(`| builder | ${Array.from({ length: count }, (_, i) => `seed ${from + i}`).join(' | ')} |`)
    console.log(`|---|${Array.from({ length: count }, () => '---').join('|')}|`)
    for (const player of PLAYERS) {
      const row = Array.from({ length: count }, (_, i) => mine.find((c) => c.player === player && c.seed === from + i))
      console.log(`| ${player} | ${row.map((c) => (c ? `${passes(c) ? c.ending : `**${c.ending}**`} ${c.minutes.toFixed(1)} h${c.hits}/f${c.flares}` : '-')).join(' | ')} |`)
    }
    console.log('')
  }
}
