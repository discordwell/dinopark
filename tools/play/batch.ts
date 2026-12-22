// Many nights at once through the native night tool (tools/play/night.ts), one policy across places and seeds, as a table:
// a lane's balance question in one command. tools/play/README.md says how to read it.
//
//   node tools/play/batch.ts --policy=firstTimer --places=compact,sprawling --seeds=1-10 [--jobs=4]
//     --policy: a scripted night player (skilled, firstTimer, screen, frightened, backTurner, slow, finisher, holder),
//               which reads the whole state each tick; `stand`, which only waits; or a module path (./my-policy.ts)
//               whose default export takes each look and answers with an act's words (`do=walk&dir=12&ms=2000`), or
//               null to end the night: it sees only what a player of the tool sees
//     --places: any of compact, sprawling, exposed, thin, rich, fenced (default all); --seeds: 1-10, 1,4,9 or - for
//               each place's own (default -); --fight=wound, --way=map: as night.ts takes them; --reaction-ms: a
//               module's or stand's (default 250); a scripted player keeps its own and the tool adds none
//     --racks=empty: every rack holds nothing all night, so a player runs dry on the rounds it starts with and walks on
//     --minutes: a night not ended by then is ended (default 45); --out=dir: each night's transcript under dir; --json
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { BreachAct } from '../../src/contract/game.ts'
import { BREACH_PROFILES, type BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { NIGHT_PARKS, nightAtTheDoor, parseAct, type DoorSwitches } from './night.ts'
import { actionsOf, createNightPlay, REACTION_MS, type LookData, type NightPlay, type Summary } from './nightPlay.ts'

/** A policy written as a module: each look in, an act's words out (night.ts's `op=act` query), or null to end. */
export type LookPolicy = (look: LookData & { readonly text: string }) => string | null

/** How a policy plays: through the looks a player gets, or reading the whole state as the scripted players do. */
export interface NightPolicy {
  readonly name: string
  readonly sees: 'the looks' | 'the whole state'
  /** The reaction the tool adds before an act takes effect; null takes the batch's (--reaction-ms). */
  readonly reactionMs: number | null
  play(night: NightPlay, mostTicks: number): void
}

/**
 * A scripted night player (src/core/scripted/breachBot.ts) deciding each tick. It keeps its own reaction (its profile's
 * reactionSeconds), so the tool adds none: with 250 ms more on a choice made every tick, its turns came late and piled up,
 * and the first-timer on compact fired nothing in 45 minutes where it escapes in 22.
 */
function scripted(profile: BreachProfile): NightPolicy {
  return {
    name: profile,
    sees: 'the whole state',
    reactionMs: 0,
    play(night, mostTicks) {
      let mind: BotMind = FRESH_MIND
      while (!night.over && night.tick < mostTicks) {
        const step = nextBreachStep(night.state as BreachAct, NIGHT_PLAYERS[profile], 'escape', profile, mind)
        mind = step.mind
        night.act(actionsOf(step.input), 1)
      }
    },
  }
}

/** A policy that reads looks and answers with words, one act per look. */
export function byLooks(name: string, decide: LookPolicy): NightPolicy {
  return {
    name,
    sees: 'the looks',
    reactionMs: null,
    play(night, mostTicks) {
      while (!night.over && night.tick < mostTicks) {
        const words = decide(night.look())
        if (words === null) return
        const { actions, ticks } = parseAct(new URLSearchParams(words))
        night.act(actions, Math.min(Math.max(ticks, 1), mostTicks - night.tick), words)
      }
    },
  }
}

/** The tool's choice (2026-12-20): `stand` waits ten seconds a look, the night of a player who does nothing. */
const STAND = byLooks('stand', () => 'do=wait&ms=10000')

/** A policy by name: a scripted player, `stand`, or a module's default export. */
export async function policyNamed(name: string): Promise<NightPolicy> {
  if (name in BREACH_PROFILES) return scripted(name as BreachProfile)
  if (name === 'stand') return STAND
  if (!/[./]/.test(name)) throw new Error(`no policy named ${name}; try ${[...Object.keys(BREACH_PROFILES), 'stand'].join(', ')} or a module path`)
  const mod = (await import(pathToFileURL(resolve(name)).href)) as { default?: LookPolicy }
  if (typeof mod.default !== 'function') throw new Error(`${name} has no default export taking a look`)
  return byLooks(name, mod.default)
}

export interface BatchOptions {
  readonly reactionMs: number
  readonly switches: DoorSwitches
  /** R191 (4), (6): every rack empty from the door, so the night is played on the rounds the player starts with. */
  readonly racks: 'full' | 'empty'
  readonly minutes: number
  /** A folder for each night's transcript (`<out>/<place>-<seed>`); null writes nothing. */
  readonly out: string | null
}

export interface Row {
  readonly place: string
  readonly seed: number
  readonly summary: Summary
}

/** One night: the place at the door, the policy playing it, ended at `minutes` if it has not ended. */
export function playOne(policy: NightPolicy, place: string, seedArg: number | undefined, o: BatchOptions): Row {
  const door = nightAtTheDoor(place, seedArg, o.switches)
  const { seed } = door
  const act: BreachAct = o.racks === 'full' ? door.act : { ...door.act, breach: { ...door.act.breach, racksTaken: door.act.level.stations.map((s) => s.cell) } }
  const night = createNightPlay({ start: act, park: place, seed, reactionMs: policy.reactionMs ?? o.reactionMs, out: o.out === null ? null : join(o.out, `${place}-${seed}`) })
  policy.play(night, Math.round(o.minutes * 60 * TICK_HZ))
  return { place, seed, summary: night.end() }
}

/** `1-10`, `1,4,9`, or `-` (each place's own seed, undefined). */
export function parseSeeds(text: string): (number | undefined)[] {
  if (text === '-' || text === '') return [undefined]
  return text.split(',').flatMap((part) => {
    const [from, to] = part.split('-').map(Number)
    if (!Number.isInteger(from) || (to !== undefined && !Number.isInteger(to))) throw new Error(`--seeds=${text}: use 1-10, 1,4,9 or -`)
    return to === undefined ? [from!] : Array.from({ length: to - from! + 1 }, (_, i) => from! + i)
  })
}

const pad = (cells: readonly string[], widths: readonly number[]): string => cells.map((c, i) => (i < 2 ? c.padEnd(widths[i]!) : c.padStart(widths[i]!))).join('  ')

/** The table: a row a night, in place and seed order, then each place's totals. */
export function batchTable(policy: NightPolicy, rows: readonly Row[], o: BatchOptions): string {
  const head = ['place', 'seed', 'ending', 'minutes', 'rounds fired', 'hits', 'men lost', 'blows landed', 'deaths', 'dry min', 'longest dry', 'jobs']
  const cells = (r: Row): string[] => {
    const s = r.summary
    return [r.place, String(r.seed), s.ended ?? `none (${s.endedBy === 'op=end' ? `stopped at ${o.minutes} min` : 'gave up'})`, s.minutes.toFixed(2), String(s.rounds.fired), String(s.rounds.hits), String(s.menLost.length), String(s.hurts.length), String(s.deaths), s.dryMinutes.toFixed(2), s.longestDryMinutes.toFixed(2), String(s.jobsDone)]
  }
  const body = rows.map(cells)
  const totals = [...new Set(rows.map((r) => r.place))].map((place) => {
    const mine = rows.filter((r) => r.place === place).map((r) => r.summary)
    const sum = (f: (s: Summary) => number): number => mine.reduce((t, s) => t + f(s), 0)
    const ends = ['escape', 'contain', null].map((e) => mine.filter((s) => s.ended === e).length)
    return [place, `${mine.length} nights`, `${ends[0]} esc, ${ends[1]} con, ${ends[2]} none`, (sum((s) => s.minutes) / mine.length).toFixed(2), String(sum((s) => s.rounds.fired)), String(sum((s) => s.rounds.hits)), String(sum((s) => s.menLost.length)), String(sum((s) => s.hurts.length)), String(sum((s) => s.deaths)), (sum((s) => s.dryMinutes) / mine.length).toFixed(2), Math.max(...mine.map((s) => s.longestDryMinutes)).toFixed(2), (sum((s) => s.jobsDone) / mine.length).toFixed(1)]
  })
  const widths = head.map((h, i) => Math.max(h.length, ...[...body, ...totals].map((c) => c[i]!.length)))
  return [
    `Policy ${policy.name} (it sees ${policy.sees}${policy.sees === 'the whole state' ? ': no row is what a person would do' : ''}), ${policy.reactionMs === null ? `reaction ${o.reactionMs} ms` : 'its own reaction, none added'}${o.switches.fight ? ', fight=wound' : ''}${o.switches.way ? ', way=map' : ''}${o.switches.rooms ? ', rooms' : ''}${o.racks === 'empty' ? ', every rack empty' : ''}; dry: no round in either gun, from the first held; a night still on at ${o.minutes} minutes is stopped.`,
    pad(head, widths),
    ...body.map((c) => pad(c, widths)),
    'Totals by place (minutes, dry minutes and jobs: the mean; longest dry: the longest):',
    ...totals.map((c) => pad(c, widths)),
  ].join('\n') + '\n'
}

/** Runs each night in its own process, at most `jobs` at once; rows come back in the order asked. */
async function runAll(args: readonly string[], nights: readonly { place: string; seed: number | undefined }[], jobs: number): Promise<Row[]> {
  const rows: Row[] = new Array(nights.length)
  let next = 0
  const worker = async (): Promise<void> => {
    while (next < nights.length) {
      const i = next++
      const { place, seed } = nights[i]!
      rows[i] = await new Promise<Row>((done, fail) => {
        const child = spawn(process.execPath, [new URL(import.meta.url).pathname, ...args, `--one=${place}:${seed ?? '-'}`], { stdio: ['ignore', 'pipe', 'inherit'] })
        let out = ''
        child.stdout.on('data', (d: Buffer) => (out += d.toString()))
        child.on('error', fail)
        child.on('close', (code) => (code === 0 ? done(JSON.parse(out) as Row) : fail(new Error(`${place} seed ${seed ?? '-'} exited ${code}`))))
      })
    }
  }
  await Promise.all(Array.from({ length: Math.min(jobs, nights.length) }, worker))
  return rows
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const flags = new Map(args.map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
  const policy = await policyNamed(flags.get('policy') ?? 'firstTimer')
  const o: BatchOptions = {
    reactionMs: flags.has('reaction-ms') ? Number(flags.get('reaction-ms')) : REACTION_MS,
    switches: { ...(flags.get('fight') === 'wound' ? { fight: 'wound' as const } : {}), ...(flags.get('way') === 'map' ? { way: 'map' as const } : {}), ...(flags.get('prowl') === '1' ? { prowl: true as const } : {}), ...(flags.has('rooms') ? { rooms: true as const } : {}) },
    racks: flags.get('racks') === 'empty' ? 'empty' : 'full',
    // The tool's choice (2026-12-20): 45 minutes, the night tests' own longest night (tools/play/night.test.ts).
    minutes: flags.has('minutes') ? Number(flags.get('minutes')) : 45,
    out: flags.has('out') ? resolve(flags.get('out')!) : null,
  }
  const one = flags.get('one')
  if (one !== undefined) {
    const [place, seed] = one.split(':')
    process.stdout.write(JSON.stringify(playOne(policy, place!, parseSeeds(seed ?? '-')[0], o)))
    return
  }
  const places = (flags.get('places') ?? NIGHT_PARKS.join(',')).split(',')
  for (const p of places) if (!(NIGHT_PARKS as readonly string[]).includes(p)) throw new Error(`no test park named ${p}; try ${NIGHT_PARKS.join(', ')}`)
  const nights = places.flatMap((place) => parseSeeds(flags.get('seeds') ?? '-').map((seed) => ({ place, seed })))
  // The tool's choice (2026-12-20): four nights at once unless --jobs says otherwise, never more than the cores.
  const jobs = Math.max(1, Math.min(Number(flags.get('jobs') ?? 4), availableParallelism()))
  const rows = await runAll(args.filter((a) => !a.startsWith('--jobs') && !a.startsWith('--json')), nights, jobs)
  process.stdout.write(flags.has('json') ? JSON.stringify(rows, null, 2) + '\n' : batchTable(policy, rows, o))
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  })
}
