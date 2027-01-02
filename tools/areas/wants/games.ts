/**
 * The games whose months are counted (wants.ts): those of scripted players, played here, and those that people have kept. Of each the end of every month is laid down as the page keeps a game, so that a month can be
 * counted by itself, again and again, and by other rules than it was played by.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { playIsle } from '../../../src/core/areas/play.ts'
import type { IslePlayer } from '../../../src/core/areas/players.ts'
import type { IsleRun } from '../../../src/core/areas/run.ts'
import { dueOut } from '../../../src/core/areas/escapes.ts'
import { fieldOf } from '../../../src/core/areas/night.ts'
import { enterIsle, isleRuns, tickIsle } from '../../../src/core/areas/run.ts'
import { areaOf } from '../../../src/core/areas/state.ts'
import { landingZoo } from '../../../src/core/areas/zoo.ts'
import { commander } from '../../../src/core/control/commanders.ts'
import { playEscape } from '../../../src/core/control/escape.ts'
import { resultOf } from '../../../src/core/control/result.ts'
import { encodeIsle, openIsle } from '../../../src/core/keep/isleKeep.ts'
import { keepZoo, openZoo, type ZooKept } from '../../../src/core/keep/zooKeep.ts'
import { MONTH_TICKS, monthsAt, ofMonth } from '../../../src/core/running/clock.ts'
import { dueEscape } from '../../../src/core/running/escapes.ts'
import { playRunning, playedBy, type Builder, type Leaving } from '../../../src/core/running/play.ts'
import type { Run } from '../../../src/core/running/state.ts'
import { enter, runs, tickRun } from '../../../src/core/running/step.ts'
import { isleOfKept, keptGame, keptNames, zooOf } from '../keptGames.ts'

/** A game at the end of a month: the zoo's clock or the island's. */
export type Game = { readonly at: 'zoo'; readonly run: Run } | { readonly at: 'isle'; readonly run: IsleRun }
/** As it lies in the folder. `month`: months gone by of this half; `first`: of the calendar, the zoo's months before it. */
export interface MonthEnd { readonly who: string; readonly at: 'zoo' | 'isle'; readonly month: number; readonly text: string }

export const lay = (g: Game): string => (g.at === 'zoo' ? JSON.stringify(keepZoo({ run: g.run, entries: null })) : encodeIsle({ run: g.run }, 0))
export function take(m: Pick<MonthEnd, 'at' | 'text'>): Game {
  if (m.at === 'zoo') { const z = openZoo(JSON.parse(m.text) as ZooKept); if (!z) throw new Error('a zoo that does not open'); return { at: 'zoo', run: z.run } }
  const i = openIsle(m.text)
  if (!i) throw new Error('an island that does not open')
  return { at: 'isle', run: i.run }
}

const fileOf = (who: string, at: string, month: number): string => `${who}.${at}.${String(month).padStart(2, '0')}.json`
export function laid(dir: string): readonly MonthEnd[] {
  return !existsSync(dir) ? [] : readdirSync(dir).sort().flatMap((f) => { const m = /^(.+)\.(zoo|isle)\.(\d+)\.json$/.exec(f); return m ? [{ who: m[1]!, at: m[2] as 'zoo' | 'isle', month: Number(m[3]), get text() { return readFileSync(join(dir, f), 'utf8') } }] : [] })
}
export const layMonth = (dir: string, who: string, g: Game, month: number): void => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, fileOf(who, g.at, month)), lay(g)) }

/** What a builder of the zoo does with its second year, who stays to the end of it: twelve months to count, where he goes after five or nine (running/play.ts LEAVING). */
const STAYS: Readonly<Record<Exclude<Builder, 'careless'>, Leaving>> = {
  follower: { builds: false, lobby: true, takes: (_, o) => o.kind !== 'company', buys: true, goodbye: true, stays: 12 },
  optimiser: { builds: true, lobby: false, takes: (_, o) => o.kind !== 'buyer' && o.kind !== 'company', buys: true, goodbye: true, stays: 12 },
  careful: { builds: true, lobby: true, takes: (_, o) => o.kind !== 'buyer' && o.kind !== 'company' && o.kind !== 'camp', buys: true, goodbye: true, stays: 12 },
}
export const ZOO_PLAYERS = ['follower', 'careful', 'optimiser'] as const
export const ISLE_PLAYERS = ['squares', 'breeder'] as const

/** One scripted game, its months laid down in `dir`. */
export function playScripted(dir: string, at: 'zoo' | 'isle', player: string, seed: number, months = at === 'zoo' ? 24 : 36): void {
  const who = `${player}-${seed}`
  if (at === 'zoo') {
    playRunning(seed, player as Exclude<Builder, 'careless'>, { days: months, leaves: STAYS[player as 'careful'], keepers: 'tunnel', lines: 'good', coasters: 'good', onTick: (run) => {
      // The last tick of a month: what has come in is there, and the next month's letter is not.
      if (ofMonth(run.tick) === MONTH_TICKS - 1 && !run.escape) layMonth(dir, who, { at: 'zoo', run }, monthsAt(run.tick) + 1)
    } })
    return
  }
  playIsle(seed, landingZoo(seed), player as IslePlayer, months, { desk: 'first-timer', keepers: 'tunnel', breeds: player === 'breeder' ? 'goal' : 'none', onTick: (run) => {
    if (ofMonth(run.tick) === MONTH_TICKS - 1 && !run.escape) layMonth(dir, who, { at: 'isle', run }, monthsAt(run.tick) + 1)
  } })
}

/** A zoo or an island let run to the last tick of its month, with nobody building and a beginner at the control screen. */
function toMonthsEnd(g: Game): Game {
  for (let n = 0; n < 2 * MONTH_TICKS && ofMonth(g.run.tick) !== MONTH_TICKS - 1; n++) {
    if (g.at === 'zoo') {
      const { run } = g
      if (run.escape && !runs(run)) { enter(run, { tick: run.tick, kind: 'result', result: playedBy(run, run.escape, 'first-timer') }); continue }
      tickRun(run)
      const out = dueEscape(run)
      if (out) enter(run, { tick: run.tick, kind: 'out', case: out })
    } else {
      const { run } = g
      if (run.escape && !isleRuns(run)) { enterIsle(run, { tick: run.tick, kind: 'result', result: resultOf(playEscape(fieldOf(areaOf(run.isle, run.escape.area)!), run.escape.case, commander('first-timer'))) }); continue }
      tickIsle(run)
      const due = run.escape ? null : dueOut(run)
      if (due) enterIsle(run, { tick: run.tick, kind: 'out', ...due })
    }
  }
  return g
}
/** The games of people: of each month the last that was kept, let run to its end. Those of an older version say no more what the player had than what stood there. */
export function layKept(dir: string, from: string, as: (player: string) => string): void {
  const last = new Map<string, { who: string; g: Game; month: number }>()
  for (const name of keptNames(from)) {
    let g: Game
    try { const k = keptGame(from, name); g = k.where === 'zoos' ? { at: 'zoo', run: zooOf(k) } : { at: 'isle', run: isleOfKept(k) } } catch { continue }
    const who = as(name.replace(/\d+$/, '')), month = monthsAt(g.run.tick) + 1
    last.set(`${who}:${g.at}:${month}`, { who, g, month })
  }
  for (const { who, g, month } of last.values()) layMonth(dir, who, toMonthsEnd(g), month)
}

/** So many at once as there are cores, each in a process of its own: `args` after the tool's own name, what it prints handed back in the order they were given. */
export async function atOnce(tool: string, all: readonly (readonly string[])[], n = availableParallelism()): Promise<readonly string[]> {
  const out: string[] = []
  let next = 0
  const one = (args: readonly string[]): Promise<string> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [tool, ...args], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => { text += d })
    p.on('close', (code) => (code === 0 ? done(text) : fail(new Error(`${args.join(' ')}: exit ${code}`))))
  })
  await Promise.all(Array.from({ length: Math.min(n, all.length) }, async () => { for (let i = next++; i < all.length; i = next++) out[i] = await one(all[i]!) }))
  return out
}
