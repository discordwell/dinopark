/**
 * What a death by night costs him (R436): over scripted nights, for each death there was and for every ten seconds of play as if he had died then,
 * the seconds of play and the metres walked since the moment he wakes at.
 *
 *   node tools/play/wayBack.ts <way of ways.ts> <seed> [days=16] [minutes=120] [--old] [--states=DIR]    a row for each such moment, then the night's own (`night`); --old: as he woke before R436;
 *                                                      --states: the night as he wakes to it, twice for each kind of thing, for tools/look/shots.ts
 *   node tools/play/wayBack.ts --table FILE...         the table of such rows, by kind of leg
 *
 * Play that was undone by a death counts once: who wakes with four minutes behind him has four, however often he died there.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { BreachState, Reached } from '../../src/contract/breach.ts'
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import { roundOf } from '../../src/core/breach/animals/prowlRounds.ts'
import { spawnActors } from '../../src/core/breach/animals/spawn.ts'
import { nightLost } from '../../src/core/breach/hits.ts'
import { atTheLastThing } from '../../src/core/breach/reached.ts'
import { REACHED } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { playNight } from './ways.ts'

interface Row { readonly way: string; readonly seed: number; readonly on: string; readonly leg: string; readonly at: number; readonly lost: number; readonly metres: number; readonly to: string; readonly died?: true }

/** What he has woken at in a night just begun again, and the tick he had come there. */
function origin(b: BreachState): { readonly what: string; readonly tick: number } {
  const { arrived, cut } = b, last = b.rooms?.last, thing = b.reached?.at(-1)
  return thing !== undefined ? { what: thing.what, tick: thing.snapshot.tick } : last !== undefined ? { what: 'hall', tick: last.snapshot.tick } : arrived !== undefined ? { what: 'gate', tick: arrived.snapshot.tick } : { what: 'post', tick: cut?.tick ?? 0 }
}

/** The kind of ground he is on. */
function kindOf({ journey, breach: b }: BreachAct): string {
  if (journey!.leg.kind === 'road') return b.player.jeep === undefined ? 'road' : 'road, driving'
  const hall = b.rooms?.last === undefined ? 'before the hall' : 'after the hall'
  return b.player.underground !== null ? `below, ${hall}` : `area, ${hall}`
}

/** Those whose own place, as a night begins, is near to where he came up to a thing. */
const turnedDown = ({ level }: BreachAct, r: Reached): string =>
  spawnActors(level).flatMap((a) => { const round = roundOf(level, a.pack), d = distance(a.at, r.came); return round === undefined || round.pen !== undefined || d > 45 ? [] : [`${a.kind} ${a.id} ${round.habit} ${Math.round(d)} m, a round of ${Math.round(round.metres)}`] }).join('; ') || 'nobody'

function played(way: Parameters<typeof playNight>[2], seed: number, days: number, minutes: number, states?: string): void {
  const shown = new Map<string, number>()
  if (states !== undefined) mkdirSync(states, { recursive: true })
  /** The ticks of play behind him at each tick of this leg. */
  let behind: number[] = [], leg: unknown = null, was: BreachAct | null = null
  const say = (act: BreachAct, tick: number, metres: number, from: { readonly what: string; readonly tick: number }, died: boolean): void => {
    const l = act.journey!.leg
    const row: Row = { way, seed, on: kindOf(act), leg: l.kind === 'road' ? `road to ${l.road.to.join(' or ')}` : l.area, at: Math.round(tick / TICK_HZ), lost: Math.round((behind[tick]! - (behind[from.tick] ?? 0)) / TICK_HZ), metres: Math.round(metres), to: from.what, ...(died ? { died: true as const } : {}) }
    console.log(JSON.stringify(row))
  }
  const night = playNight(seed, days, way, minutes, undefined, undefined, undefined, undefined, (act: BreachAct, events: readonly GameEvent[]) => {
    const b = act.breach, tick = b.tick as number
    if (act.journey!.leg !== leg) { leg = act.journey!.leg; behind = []; was = null }
    const before = was
    was = act
    if (events.some((e) => e.kind === 'reloaded') && before !== null) {
      const from = origin(b), then = before.breach.tick as number
      say(before, then, before.breach.player.walkedMetres - b.player.walkedMetres, from, true)
      behind[tick] = behind[from.tick] ?? 0
      return
    }
    const his = b.opening === null && b.armed && b.leaving === undefined && act.journey!.through === undefined
    behind[tick] = (behind[tick - 1] ?? 0) + (his ? 1 : 0)
    if (!his || tick % (10 * TICK_HZ) !== 0) return
    const again = nightLost(b, act.level)
    const from = origin(again), n = shown.get(from.what) ?? 0
    if (process.argv.includes('--why') && behind[tick]! - (behind[from.tick] ?? 0) > 100 * TICK_HZ) {
      // Each thing he has, the newest first: how long ago, how far off, and who hunts near where he came up to it.
      const has = [...(b.reached ?? [])].reverse().map((r) => ({
        id: r.id, ago: Math.round((tick - (r.snapshot.tick as number)) / TICK_HZ), off: Math.round(distance(r.came, b.player.at)), near: atTheLastThing({ ...b, reached: [r] }, act.level, b) === null ? turnedDown(act, r) : 'he may wake there',
      }))
      console.error(JSON.stringify({ way, seed, leg: act.journey!.leg.kind === 'road' ? 'road' : act.journey!.leg.area, at: Math.round(tick / TICK_HZ), below: b.player.underground !== null, up: b.player.up !== undefined, inside: b.player.inside !== null, you: [Math.round(b.player.at.x), Math.round(b.player.at.z)], has }))
    }
    say(act, tick, b.player.walkedMetres - again.player.walkedMetres, from, false)
    if (states === undefined || n >= 2 || tick % (70 * TICK_HZ) !== 0) return
    shown.set(from.what, n + 1)
    writeFileSync(`${states}/wakes-${from.what}-${way}-${seed}-${n}.json`, JSON.stringify({ ...act, breach: again }))
  })
  console.log(JSON.stringify({ night: true, ...night }))
}

function table(files: readonly string[]): void {
  const all = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row & { night?: true; again: number; minutes: number; hurts: number; ended: string | null }))
  const rows = all.filter((r) => r.night !== true), nights = all.filter((r) => r.night === true)
  const line = (name: string, of: readonly Row[]): void => {
    if (of.length === 0) return
    const s = of.map((r) => r.lost).sort((a, b) => a - b), m = of.map((r) => r.metres).sort((a, b) => a - b), at = (x: readonly number[], q: number): string => String(x[Math.min(x.length - 1, Math.floor(q * x.length))]).padStart(5)
    const over = (n: number): string => `${Math.round((100 * s.filter((x) => x > n).length) / s.length)}`.padStart(4)
    console.log(`  ${name.padEnd(26)} ${String(of.length).padStart(6)}   ${at(s, 0.5)} ${at(s, 0.9)} ${at(s, 1)}   ${over(60)} ${over(100)}   ${at(m, 0.5)} ${at(m, 0.9)} ${at(m, 1)}`)
  }
  for (const died of [false, true]) {
    const of = rows.filter((r) => (r.died === true) === died)
    console.log(died ? 'each death' : 'every ten seconds, as if he had died then')
    console.log(`  ${''.padEnd(26)} ${'n'.padStart(6)}   ${'seconds: half, 9 of 10, longest'.padEnd(17)}   % over 60, 100   metres: half, 9 of 10, longest`)
    for (const on of [...new Set(of.map((r) => r.on))].sort()) line(on, of.filter((r) => r.on === on))
    line('all', of)
    for (const to of [...new Set(of.map((r) => r.to))].sort()) line(`  wakes at: ${to}`, of.filter((r) => r.to === to))
  }
  console.log('the longest:')
  for (const r of [...rows].sort((a, b) => b.lost - a.lost).filter((r, i, s) => s.findIndex((q) => q.way === r.way && q.seed === r.seed && q.leg === r.leg && q.to === r.to) === i).slice(0, 12)) console.log(`  ${r.lost} s, ${r.metres} m: ${r.way} ${r.seed}, ${r.leg} (${r.on}) at ${r.at} s, to the ${r.to}`)
  for (const way of [...new Set(nights.map((n) => n.way))]) {
    const of = nights.filter((n) => n.way === way), sum = (f: (n: (typeof of)[number]) => number): number => of.reduce((t, n) => t + f(n), 0)
    console.log(`${way}: ${of.length} nights, out ${of.filter((n) => n.ended !== null && n.ended !== 'stuck').length}, stuck ${of.filter((n) => n.ended === 'stuck').length}; began again ${sum((n) => n.again)} times in ${of.filter((n) => n.again > 0).length} nights; hurt ${sum((n) => n.hurts)}; minutes ${(sum((n) => n.minutes) / of.length).toFixed(1)}`)
  }
}

if (process.argv[2] === '--table') table(process.argv.slice(3))
else {
  const [, , way = 'sneak', seed = '1', days = '16', minutes = '120'] = process.argv.filter((a) => !a.startsWith('--'))
  if (process.argv.includes('--old')) (REACHED as { on: boolean }).on = false
  played(way as Parameters<typeof playNight>[2], Number(seed), Number(days), Number(minutes), process.argv.find((a) => a.startsWith('--states='))?.slice(9))
}
