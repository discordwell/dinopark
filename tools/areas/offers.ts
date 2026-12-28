/**
 * What the island brings a player by itself on each of its first days (core/areas/pace.ts): islands of the scripted player, landed rich
 * and landed poor. `at once`: each thing the moment it could be spoken of, as it was until 2026-12-24; `paced`: as it is, for somebody
 * who has been to look at each some hours after it was said, and for one who never looks.
 *
 *   node tools/areas/offers.ts [seeds=6] [days=8] [first=1] [rich=127] [poor=40]
 */
import { mayBring, thingsReady, type Brought } from '../../src/core/areas/pace.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { kindOf } from '../../src/core/data/areas.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { DAY_TICKS, months, ofDay } from '../../src/core/running/clock.ts'

const [, , n = '6', d = '8', f = '1', rich = '127', poor = '40'] = process.argv
/** Ticks before the next line, as the screen had it: a line read, and five seconds of nothing. */
const BREATH = 13 * RUN_CLOCK.ticksASecond
/** The share of a month till somebody who looks has looked. */
const LOOKS = 0.13
interface Came { readonly what: string; readonly at: number }
const ways = ['at once', 'paced, he looks', 'paced, he never looks'] as const
const day = (t: number): number => Math.floor(t / DAY_TICKS) + 1
const mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? 0
const all = new Map<string, Came[][]>()
for (const purse of ['rich', 'poor'] as const) for (let seed = Number(f); seed < Number(f) + Number(n); seed++) {
  const zoo = { ...landingZoo(seed, purse === 'rich' ? 'careful' : 'follower', 'good'), cashM: Number(purse === 'rich' ? rich : poor) }
  const came = ways.map((): Came[] => []), said = ways.map(() => new Set<string>()), last: (Brought | null)[] = ways.map(() => ({ thing: 'letter', at: 0, looked: true })), letters = ways.map(() => 0)
  playIsle(seed, zoo, 'sensible', Number(d), {
    breeds: 'goal',
    onTick(r) {
      const { isle, tick } = r
      ways.forEach((way, i) => {
        const bring = (thing: Brought['thing'], looked = false): void => { came[i]!.push({ what: thing, at: tick }); last[i] = { thing, at: tick, looked } }
        // A letter: with the last one's stamp, or on the morning after.
        if (isle.letter.open > letters[i]! && (i === 0 || (isle.letter.from ?? 0) <= isle.day)) { letters[i] = isle.letter.open; bring('letter', true) }
        if (tick % 10) return
        const seen = last[i]!
        if (way === 'paced, he looks' && !seen.looked && tick - seen.at >= months(LOOKS)) last[i] = { ...seen, at: tick, looked: true }
        if (i === 0 ? tick - seen.at < BREATH : !mayBring(last[i]!, tick)) return
        const next = isle.areas.filter((a) => ['landing', 'hatchery'].includes(kindOf(a.id))).flatMap((a) => thingsReady(isle, a.id)).find((t) => !said[i]!.has(t === 'area' ? `area${isle.areas.length}` : t))
        if (next) { said[i]!.add(next === 'area' ? `area${isle.areas.length}` : next); bring(next) }
      })
    },
  })
  came.forEach((c, i) => { const key = `${purse}, ${ways[i]}`; all.set(key, [...(all.get(key) ?? []), c]) })
}
for (const [key, games] of all) {
  const gaps = games.map((g) => Math.min(...g.slice(1).map((c, i) => c.at - g[i]!.at)) / RUN_CLOCK.ticksASecond), quiet = games.map((g) => Math.max(...[...g.map((c) => c.at), Number(d) * DAY_TICKS].map((t, i, ts) => t - (ts[i - 1] ?? 0))) / RUN_CLOCK.ticksASecond)
  console.log(`\n${key}: new things a day, the middle island: ${Array.from({ length: Number(d) }, (_, i) => mid(games.map((g) => g.filter((c) => day(c.at) === i + 1).length))).join(' ')}; most in a fifteenth of a month ${mid(games.map((g) => Math.max(...g.map((c) => g.filter((x) => x.at >= c.at && x.at < c.at + months(1 / 15)).length))))}; least between two ${mid(gaps).toFixed(0)} s, longest with none ${mid(quiet).toFixed(0)} s of the first speed`)
  console.log(`  the first: ${games[0]!.map((c) => `${c.what} M${day(c.at)} ${Math.round((ofDay(c.at) / DAY_TICKS) * 100)}%`).join(', ')}`)
}
