// What the hotel manager takes off his hands (R422), and what it costs: the same island played twice by the same scripted player, the seats and the beds by hand and seen to.
//   node tools/areas/host.ts seeds 1-8 [days 24] [sensible,zookeeper]        islands from their landing
//   node tools/areas/host.ts kept FILE [FILE ...] [--days=8]                 games players have kept (a browser's storage as text), gone on with from where they stand
// Presses are a person's: a resort by hand is its tab, its tile and its ground; larger planes are a tile that asks twice; an offered resort is its row and its ground. A look for
// windows, a resort turned round and a glance at the numbers are not counted. "Earned" is what the days brought over what they cost, whatever was bought with it.
// --set=HOST.backDays=8 tries other numbers (numbers.ts). Every pair of games is a process of its own.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import './numbers.ts'
import { landIsle } from '../../src/core/areas/acts.ts'
import { playOn, type IsleGame } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { startIsle, type IsleRun } from '../../src/core/areas/run.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { decodeGame } from '../../src/game/app/gameSave.ts'

const PRESSES = { resort: 3, planes: 2, offered: 2, ordered: 0 } as const
const [, script, kind = 'seeds', ...rest] = process.argv, args = rest.filter((x) => !x.startsWith('--')), sets = rest.filter((x) => x.startsWith('--'))
const flag = (n: string): string | undefined => sets.find((x) => x.startsWith(`--${n}=`))?.split('=')[1]

/** The island in a browser's storage as somebody kept it: the newest game that stands on one. */
function kept(file: string): IsleRun {
  const text = readFileSync(file, 'utf8'), all = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>
  for (const [k, v] of Object.entries(all)) {
    const g = /^dinopark\.game/.test(k) ? decodeGame(v) : null
    const run = g?.ok && g.stands.at === 'island' ? openIsle(g.stands.isle)?.run : undefined
    if (run) return run
  }
  throw new Error(`no island in ${file}`)
}

interface Day { readonly day: number; readonly presses: number; readonly guests: number; readonly cashM: number; readonly earnedM: number }
interface Arm { readonly days: readonly Day[]; readonly yes: number | null; readonly resorts: number; readonly planes: number }
function armOf(g: IsleGame, first: number): Arm {
  const yes = g.acts.length && g.isle.host?.says === 'yes' ? g.isle.host.on : null
  let earned = 0
  const days = g.rows.map((r): Day => {
    const acts = g.acts.filter((x) => Math.floor(x.tick / DAY_TICKS) === r.day - 1)
    const presses = acts.reduce((n, { act, tick }) => n + (act.do === 'planes' ? PRESSES.planes : act.do === 'resort' && act.moving === undefined ? (yes !== null && Math.floor(tick / DAY_TICKS) >= yes ? PRESSES.offered : PRESSES.resort) : 0), 0)
    earned += r.inM - r.outM
    return { day: r.day, presses, guests: r.guests, cashM: r.cashM, earnedM: earned }
  })
  return { days: days.filter((d) => d.day > first), yes, resorts: g.isle.areas.reduce((n, a) => n + a.resorts.length, 0), planes: g.isle.planes }
}
function pairOf(what: string, player: IslePlayer, days: number): { readonly hand: Arm; readonly seen: Arm } {
  const start = (): IsleRun => (/^\d+$/.test(what) ? startIsle(landIsle(Number(what), landingZoo(Number(what)))) : kept(what))
  const one = (host: boolean): Arm => { const r = start(), first = r.isle.day; return armOf(playOn(r, player, days, { breeds: 'goal', host }), first) }
  return { hand: one(false), seen: one(true) }
}

if (kind === 'one') console.log(JSON.stringify(pairOf(args[0]!, args[1] as IslePlayer, Number(args[2]))))
else {
  const files = kind === 'kept', [a, b] = (args[0] ?? '1-8').split('-').map(Number) as [number, number?]
  const whats = files ? args : Array.from({ length: (b ?? a) - a + 1 }, (_, i) => String(a + i))
  const days = Number(files ? flag('days') ?? 8 : args[1] ?? 24), players = (files ? ['sensible'] : args[2]?.split(',') ?? ['sensible', 'zookeeper']) as IslePlayer[]
  const jobs = players.flatMap((player) => whats.map((what) => ({ what, player }))), out = new Map<string, ReturnType<typeof pairOf>>()
  const child = (what: string, player: string): Promise<ReturnType<typeof pairOf>> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [script!, 'one', what, player, String(days), ...sets], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => { text += d })
    p.on('close', (code) => (code === 0 ? done(JSON.parse(text) as ReturnType<typeof pairOf>) : fail(new Error(`${what}, ${player}: exit ${code}`))))
  })
  const todo = [...jobs]
  await Promise.all(Array.from({ length: Math.min(jobs.length, Number(flag('at') ?? availableParallelism())) }, async () => { for (let j = todo.shift(); j; j = todo.shift()) out.set(`${j.player}:${j.what}`, await child(j.what, j.player)) }))
  const mid = (v: readonly number[]): number => { const s = [...v].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN }
  for (const player of players) {
    const all = whats.map((what) => ({ what, ...out.get(`${player}:${what}`)! }))
    console.log(`\n## ${player}, ${days} days, by hand | seen to`)
    for (const { what, hand, seen } of all) {
      const from = seen.yes, since = (arm: Arm): readonly Day[] => arm.days.filter((d) => from !== null && d.day > from), sum = (arm: Arm): number => since(arm).reduce((n, d) => n + d.presses, 0), last = (arm: Arm): Day => arm.days.at(-1)!
      console.log(`${what.split('/').slice(-3).join('/')}: ${from === null ? 'never asked' : `asked on day ${from + 1}; presses since, a day ${(sum(hand) / since(hand).length).toFixed(1)} | ${(sum(seen) / since(seen).length).toFixed(1)}`}; resorts ${hand.resorts} | ${seen.resorts}, planes ${hand.planes} | ${seen.planes}, guests at the end ${last(hand).guests} | ${last(seen).guests}, money ${last(hand).cashM.toFixed(0)} | ${last(seen).cashM.toFixed(0)}, earned ${last(hand).earnedM.toFixed(0)} | ${last(seen).earnedM.toFixed(0)}`)
    }
    const daysOf = (arm: 'hand' | 'seen', day: number): Day[] => all.flatMap((g) => g[arm].days.filter((d) => d.day === day))
    console.log('\n| day | games | presses by hand | seen to | guests | seen to | money $M | seen to | earned so far $M | seen to |\n|---|---|---|---|---|---|---|---|---|---|')
    for (const day of [...new Set(all.flatMap((g) => g.hand.days.map((d) => d.day)))].sort((x, y) => x - y)) {
      const h = daysOf('hand', day), s = daysOf('seen', day), row = (f: (d: Day) => number): string => `${mid(h.map(f)).toFixed(0)} | ${mid(s.map(f)).toFixed(0)}`, mean = (v: Day[]): string => (v.reduce((n, d) => n + d.presses, 0) / v.length).toFixed(1)
      console.log(`| ${day} | ${h.length} | ${mean(h)} | ${mean(s)} | ${row((d) => d.guests)} | ${row((d) => d.cashM)} | ${row((d) => d.earnedM)} |`)
    }
  }
}
