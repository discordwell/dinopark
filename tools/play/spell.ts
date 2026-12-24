// What throws a player out of the one night, counted over scripted nights (playtests one-1 to one-4, 2026-12-23).
//
//   node tools/play/spell.ts [--policy=sneak] [--places=compact,sprawling,exposed] [--seeds=1-3] [--minutes=30] [--jobs=6] [--json] [--say]
//
// - flips: an animal within NEAR metres that turned about more than FLIP degrees in a tick and back within half a second (the first animal one-4
//   met "flicked between side-on and head-on"); in ticks.
// - treads: seconds a walking animal within NEAR metres got nowhere (under TREAD metres in two seconds, and turned under a quarter): it walks on the spot.
// - stands: seconds a hunter that comes for you, within REACH metres and with you in reach of it, neither moved nor turned, past the first
//   STILL seconds of each time; the longest, seconds; and how many such times.
// - empty: the longest stretch above ground, seconds, in which nothing was heard that was not you or the rain, nothing alive was seen or heard eating within EATS metres and nothing was
//   said; how many lasted over 30 seconds; and the share of the night in them.
// - seen: hunters that stood in view (within the frame, SEEN metres, nothing between, lit or against the sky) for half a second, before the
//   first all-clear and in all; `calm`: of those in all, the ones that knew nothing of you as you saw them. `there`: the same whichever way he looked:
//   what one who turned toward what he heard would have seen. `zones`: the zones he spent 45 seconds or more in, and in how many of them such a hunter,
//   knowing nothing of him, was there to see.
// - ends: how each pair left off that had nothing of him any more, where he could hear or see it (src/core/breach/animals/ends.ts), a table by end; `far`: those he could not;
//   `twice`: times two running were the same.
// --say prints each as it happens.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import type { Actor, BreachState } from '../../src/contract/breach.ts'
import type { GameEvent, GameState } from '../../src/contract/game.ts'
import type { End } from '../../src/contract/prowl.ts'
import type { FirstPersonView } from '../../src/contract/view.ts'
import { huntsBySight } from '../../src/core/breach/sight.ts'
import { inTheLight } from '../../src/core/breach/wayLamps.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Spot, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear, eyeOf, yourEye } from '../../src/core/ground/sight.ts'
import { feetOf } from '../../src/core/ground/world.ts'
import { hearCue } from '../../src/game/sound/engine.ts'
import { HEARING, createNightPlay } from './nightPlay.ts'
import { policyOf, seedsOf, startOf } from './one-night.ts'

export const SPELL = { near: 45, flip: 50, tread: 0.4, reach: 9, still: 1.2, seen: 25, eats: 25, empty: 30, frame: 38 } as const

export interface SpellRow {
  readonly place: string
  readonly seed: number
  readonly minutes: number
  readonly ended: string | null
  readonly hurts: number
  readonly nightsLost: number
  readonly shots: number
  /** Hunters that fell to his own rounds, and the men he lost. */
  readonly kills: number
  readonly men: number
  readonly flips: number
  readonly treads: number
  readonly stands: number
  readonly longestStand: number
  readonly timesStood: number
  readonly empty: number
  readonly emptyTimes: number
  readonly emptyShare: number
  readonly seenFirst: number
  readonly seenAll: number
  readonly seenCalm: number
  readonly thereFirst: number
  readonly thereAll: number
  readonly zones: number
  readonly zonesSeen: number
  readonly ends: Readonly<Record<End, number>>
  readonly far: number
  readonly twice: number
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const degrees = (a: number): number => (Math.abs(wrap(a)) * 180) / Math.PI
const r1 = (n: number): number => Math.round(n * 10) / 10

/** What one body did lately. */
interface Trail { at: Vec2; facing: number; turned: number[]; flippedAt: number; past: Vec2[]; still: number; stood: boolean; walked: boolean }

export function watcher(say: (line: string) => void) {
  const trails = new Map<string, Trail>()
  const inView = new Map<number, number>()
  const seen = new Map<number, { first: boolean; calm: boolean }>()
  const there = new Map<number, { ticks: number; first: boolean; long: boolean }>()
  let kills = 0
  let [flips, treads, stands, longest, times, empty, emptyMost, emptyTimes, emptySum, out, first] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  const clock = (tick: number): string => `${(tick / TICK_HZ).toFixed(1)} s`
  const body = (key: string, a: { at: Vec2; facing: number }, near: boolean, walks: boolean, stalls: string | null, tick: number, what: () => string): void => {
    const was = trails.get(key)
    if (was === undefined) return void trails.set(key, { at: a.at, facing: a.facing, flippedAt: -99, turned: [], past: [a.at], still: 0, stood: false, walked: false })
    const turned = degrees(a.facing - was.facing)
    if (turned > SPELL.flip) {
      if (near && tick - was.flippedAt <= TICK_HZ / 2) {
        if (flips === 0 || tick % TICK_HZ === 0) say(`${clock(tick)} flips: ${key} ${what()} by ${turned.toFixed(0)} degrees at ${a.at.x.toFixed(1)},${a.at.z.toFixed(1)}`)
        flips++
      }
      was.flippedAt = tick
    }
    if (!walks) [was.past, was.turned] = [[], []]
    was.past.push(a.at)
    was.turned.push(turned)
    if (was.past.length > 2 * TICK_HZ) { was.past.shift(); was.turned.shift() }
    if (near && walks && was.past.length === 2 * TICK_HZ && distance(was.past[0]!, a.at) < SPELL.tread && was.turned.reduce((x, y) => x + y, 0) < 90) {
      if (!was.walked) say(`${clock(tick)} treads: ${key} ${what()} at ${a.at.x.toFixed(1)},${a.at.z.toFixed(1)}`)
      was.walked = true
      treads++
    } else was.walked = false
    const quiet = distance(was.at, a.at) < 0.01 && turned < 0.7
    was.still = stalls !== null && quiet ? was.still + 1 : 0
    if (was.still / TICK_HZ > SPELL.still) {
      if (!was.stood) { times++; say(`${clock(tick)} stands: ${key} ${what()} ${stalls}`) }
      was.stood = true
      stands++
      longest = Math.max(longest, was.still)
    } else was.stood = false
    was.at = a.at
    was.facing = a.facing
  }
  const ahead = (b: BreachState, a: Actor): boolean => degrees(Math.atan2(-(a.at.x - b.player.at.x), -(a.at.z - b.player.at.z)) - b.player.yaw) <= SPELL.frame
  const shown = (state: Extract<GameState, { act: 'breach' }>, a: Actor): boolean => {
    const { level, breach: b, park } = state
    const d = distance(a.at, b.player.at)
    if (d > SPELL.seen) return false
    const eye = yourEye(level, b.player)
    const top: Spot = { ...eyeOf(level, a), y: feetOf(level, a) + 1.2 }
    if (!clear(level, eye, top)) return false
    if (inTheLight(level, park, b, top, b.tick)) return true
    // Against the sky: the line past it goes on into the open air.
    const on = 1 + 30 / Math.max(1, d)
    return clear(level, eye, { x: eye.x + (top.x - eye.x) * on, z: eye.z + (top.z - eye.z) * on, y: eye.y + (top.y - eye.y) * on })
  }
  const heard = (view: FirstPersonView): string | null => {
    const { at, yaw } = view.camera
    for (const cue of [...view.sounds, ...view.moments.map((m) => m.cue)]) {
      if (cue.sound === 'voice.say') return 'a voice'
      if (cue.at === null || cue.sound.startsWith('step.')) continue
      const h = hearCue(cue, { x: at.x, y: at.y, z: at.z, yaw })
      if (h.gain >= HEARING.leastGain && h.metres > 2.5) return cue.sound
    }
    return null
  }
  let last: string = ''
  const ends: Record<End, number> = { rounds: 0, returns: 0, calls: 0, lies: 0, trails: 0, gone: 0 }
  let [ended, far, twice]: [End | null, number, number] = [null, 0, 0]
  let minds: BreachState['prowl'] = undefined
  /** Which pairs were sent, by whom and when, for what came of it. */
  const sent = new Map<number, string>()
  const passing = new Map<number, { from: number; nearest: number; seen: number; why: string }>()
  /** Seconds in each zone (the room nearest you), and those where a hunter that knew nothing of you stood where you could see it. */
  const zones = new Map<number, { ticks: number; seen: boolean }>()
  return {
    tick(state: GameState, events: readonly GameEvent[], tick: number, view: FirstPersonView | null): void {
      if (state.act !== 'breach' || state.breach.opening !== null || state.breach.leaving !== undefined) return
      const { breach: b, level } = state
      const p = b.player
      if (tick % (60 * TICK_HZ) === 0) say(`${clock(tick)} at ${p.at.x.toFixed(1)},${p.at.z.toFixed(1)}, feet ${(p.feet ?? 0).toFixed(1)}, ${p.stance}${p.underground === null ? '' : `, under pen ${p.underground}`}, ${b.relaysOn.filter(Boolean).length} signalled`)
      const h0 = b.headline
      const drew = events.some((e) => e.kind === 'nightStirs' && (e.what === 'stall' || e.what === 'bin'))
      const zoneAt = level.rooms === undefined ? -1 : level.rooms.reduce((best, r, z) => (distance(r.room.at, p.at) < distance(level.rooms![best]!.room.at, p.at) ? z : best), 0)
      if (p.underground === null && zoneAt >= 0) zones.set(zoneAt, { ticks: (zones.get(zoneAt)?.ticks ?? 0) + 1, seen: zones.get(zoneAt)?.seen === true })
      for (const m of b.prowl ?? []) {
        const was = minds?.find((x) => x.pack === m.pack)
        if (was !== undefined && m.ended !== undefined && m.ended.at !== was.ended?.at) {
          const how = m.ended!.how, near = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead').sort((x, y) => distance(x.at, p.at) - distance(y.at, p.at))[0]
          ends[how]++
          if (how === ended) twice++
          ended = how
          say(`${clock(tick)} ends: pair ${m.pack} ${how}, ${near === undefined ? '-' : distance(near.at, p.at).toFixed(0)} m off, after ${was!.knows}, he ${p.underground === null ? p.stance : 'below'}`)
        } else if (m.knows === 'ending' && was !== undefined && was.knows !== 'ending') far++
        const pass = passing.get(m.pack as number)
        const pair = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead')
        if (pass !== undefined) {
          const d = Math.min(Infinity, ...pair.map((a) => distance(a.at, p.at)))
          pass.nearest = Math.min(pass.nearest, d)
          if (tick % 3 === 0 && pair.some((a) => shown(state, a))) pass.seen += 3
          if (m.visits === undefined || pair.length === 0 || (m.visits.until !== undefined && tick - pass.from > 90 * TICK_HZ)) {
            say(`${clock(tick)} passed: pair ${m.pack} after ${((tick - pass.from) / TICK_HZ).toFixed(0)} s, nearest ${pass.nearest.toFixed(0)} m, in view ${(pass.seen / TICK_HZ).toFixed(1)} s, now ${m.knows}, he ${p.underground === null ? p.stance : 'below'}`)
            passing.delete(m.pack as number)
          }
        } else if (m.visits?.passes === true) passing.set(m.pack as number, { from: tick, nearest: Infinity, seen: 0, why: '' })
        const v = m.visits
        if (v !== undefined && !sent.has(m.pack as number)) {
          const how = v.casts === true ? 'lingered' : drew ? 'drawn' : v.passes === true ? 'passes' : 'comes by'
          sent.set(m.pack as number, `${how} from ${clock(tick)}`)
          const first = b.actors.find((a) => a.pack === m.pack && a.mode !== 'dead')
          say(`${clock(tick)} sent: pair ${m.pack} ${how}, to ${distance(v.at, p.at).toFixed(0)} m off you, from ${first === undefined ? '-' : distance(first.at, p.at).toFixed(0)} m`)
        } else if (v === undefined && m.knows === 'unaware') sent.delete(m.pack as number)
      }
      for (const e of events) if (e.kind === 'actorDown' && e.by === 'you') kills++
      for (const e of events) if (e.kind === 'hurt' || e.kind === 'guardSaves') {
        const pack = typeof e.by === 'number' ? b.actors[e.by]?.pack : null
        say(`${clock(tick)} HURT by ${pack ?? 'the big one'}: ${pack === null || pack === undefined ? `${h0.phase} ${h0.hunt?.leg ?? ''}, he ${p.stance}` : (sent.get(pack as number) ?? 'its own round')}`)
      }
      minds = b.prowl
      const above = p.underground === null && p.inside === null
      const h = b.headline
      if (h.phase === 'called' || h.phase === 'striking') body('headline', h, above && distance(h.at, p.at) <= SPELL.near, false, null, tick, () => `${h.phase} ${h.hunt?.leg ?? ''}`)
      let something: string | null = null
      for (const a of b.actors) {
        if (a.mode === 'dead') continue
        const d = distance(a.at, p.at)
        const mind = b.prowl?.find((m) => m.pack === a.pack)
        const walks = a.prowl?.does === 'walks' || a.prowl?.does === 'goes'
        const level2 = Math.abs(feetOf(level, a) - feetOf(level, p)) < 5
        const comes = mind?.knows === 'coming' && above && d <= SPELL.reach && level2 && a.busy === undefined && a.mode !== 'leap'
        body(String(a.id), a, above && d <= SPELL.near, walks, comes ? `${d.toFixed(1)} m off, ${(feetOf(level, a) - feetOf(level, p)).toFixed(1)} over you, ${a.mode}` : null, tick, () => `${a.kind} ${a.prowl?.does ?? a.mode}`)
        // One long sound that begins once: a pair ate nine metres before him, and the minute he lay there listening was called empty (exposed, 2026-12-24).
        if (above && d <= SPELL.eats && (a.prowl?.does === 'eats' || a.mode === 'feeding')) something ??= `eats ${a.id}`
        if (!huntsBySight(a.kind) || tick % 3 !== 0 || !above) continue
        const visible = shown(state, a)
        const t = there.get(a.id) ?? { ticks: 0, first: !b.relaysOn.some(Boolean), long: false }
        if (visible && mind?.knows === 'unaware' && zoneAt >= 0) zones.get(zoneAt)!.seen = true
        there.set(a.id, { ...t, ticks: visible ? t.ticks + 3 : 0, long: t.long || (visible && t.ticks + 3 >= TICK_HZ / 2) , first: t.long ? t.first : !b.relaysOn.some(Boolean) })
        if (visible && ahead(b, a)) {
          something = `sees ${a.id}`
          const n = (inView.get(a.id) ?? 0) + 3
          inView.set(a.id, n)
          const calm = mind?.knows === 'unaware'
          if (n >= TICK_HZ / 2) {
            const was = seen.get(a.id)
            if (was === undefined || (calm && !was.calm)) say(`${clock(tick)} seen: ${a.id} ${a.prowl?.does ?? a.mode} ${d.toFixed(0)} m off, ${mind?.knows}`)
            seen.set(a.id, { first: was?.first ?? !b.relaysOn.some(Boolean), calm: calm || was?.calm === true })
          }
        } else inView.set(a.id, 0)
      }
      if (view !== null) something ??= heard(view)
      if (above) out++
      if (something !== null || !above) {
        if (empty > SPELL.empty * TICK_HZ) {
          emptyTimes++
          emptySum += empty
          say(`${clock(tick)} empty for ${r1(empty / TICK_HZ)} s, after ${last}, until ${above ? something : 'below'}; you at ${p.at.x.toFixed(0)},${p.at.z.toFixed(0)}`)
        }
        empty = 0
        if (something !== null) last = something
      } else if (++empty > emptyMost) emptyMost = empty
      first = b.relaysOn.some(Boolean) ? first || tick : first
    },
    row: () => {
      const all = [...seen.values()]
      return {
        flips, treads: r1(treads / TICK_HZ), stands: r1(stands / TICK_HZ), longestStand: r1(longest / TICK_HZ), timesStood: times,
        kills, empty: r1(emptyMost / TICK_HZ), emptyTimes, emptyShare: Math.round((100 * emptySum) / Math.max(1, out)) / 100,
        seenFirst: all.filter((s) => s.first).length, seenAll: all.length, seenCalm: all.filter((s) => s.calm).length,
        thereFirst: [...there.values()].filter((t) => t.long && t.first).length, thereAll: [...there.values()].filter((t) => t.long).length,
        zones: [...zones.values()].filter((z) => z.ticks > 45 * TICK_HZ).length, zonesSeen: [...zones.values()].filter((z) => z.ticks > 45 * TICK_HZ && z.seen).length,
        ends: { ...ends }, far, twice,
      }
    },
  }
}

const COLUMNS = ['minutes', 'hurts', 'nightsLost', 'shots', 'kills', 'men', 'flips', 'treads', 'stands', 'longestStand', 'timesStood', 'empty', 'emptyTimes', 'emptyShare', 'seenFirst', 'seenAll', 'seenCalm', 'thereFirst', 'thereAll', 'zones', 'zonesSeen'] as const

export function spellTable(rows: readonly SpellRow[]): string {
  const lines = [`place | nights | out | ${COLUMNS.join(' | ')}`]
  for (const place of [...new Set(rows.map((r) => r.place)), 'all']) {
    const mine = place === 'all' ? rows : rows.filter((r) => r.place === place)
    const mean = (k: (typeof COLUMNS)[number]): string => {
      const xs = mine.map((r) => r[k])
      return k === 'empty' || k === 'longestStand' ? `${r1(xs.reduce((a, b) => a + b, 0) / xs.length)} (${Math.max(...xs)})` : String(Math.round((100 * xs.reduce((a, b) => a + b, 0)) / xs.length) / 100)
    }
    lines.push([place, mine.length, mine.filter((r) => r.ended === 'escape').length, ...COLUMNS.map(mean)].join(' | '))
  }
  const kinds = ['rounds', 'returns', 'calls', 'lies', 'trails', 'gone'] as const, sum = (f: (r: SpellRow) => number): number => rows.reduce((t, r) => t + f(r), 0)
  lines.push('', `how they left off, a night: ${kinds.join(' | ')} | where he could not know it | two running the same, in all`)
  lines.push([...kinds.map((k) => (sum((r) => r.ends[k]) / Math.max(1, rows.length)).toFixed(2)), (sum((r) => r.far) / Math.max(1, rows.length)).toFixed(2), sum((r) => r.twice)].join(' | '))
  return lines.join('\n')
}

if (process.argv[1]?.endsWith('/spell.ts')) {
  const flags = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
  const [policy, minutes] = [flags.get('policy') ?? 'sneak', Number(flags.get('minutes') ?? 30)]
  const nights = (flags.get('places') ?? 'compact,sprawling,exposed').split(',').flatMap((place) => seedsOf(flags.get('seeds') ?? '1-3').map((seed) => ({ place, seed })))
  if (flags.has('one')) {
    for (const { place, seed } of nights) {
      const start = startOf(place, seed)
      if (start === null) continue
      const w = watcher((line) => void (flags.has('say') && console.error(`${place} ${seed}: ${line}`)))
      const night = createNightPlay({ start: start.act, park: place, seed: start.seed, reactionMs: 0, out: null, onTick: w.tick })
      ;(await policyOf(policy)).play(night, Math.round(minutes * 60 * TICK_HZ))
      const s = night.end()
      console.log(JSON.stringify({ place, seed: start.seed, minutes: r1(s.minutes), ended: s.ended, hurts: s.hurts.length, nightsLost: s.deaths, shots: s.rounds.fired, men: s.menLost.length, ...w.row() } satisfies SpellRow))
    }
  } else {
    const rows: SpellRow[] = []
    let next = 0
    await Promise.all(Array.from({ length: Math.min(Number(flags.get('jobs') ?? Math.max(1, availableParallelism() - 1)), nights.length) }, async () => {
      while (next < nights.length) {
        const n = nights[next++]!
        await new Promise<void>((done) => {
          const child = spawn(process.execPath, [process.argv[1]!, '--one', `--policy=${policy}`, `--minutes=${minutes}`, `--places=${n.place}`, `--seeds=${n.seed ?? '-'}`, ...(flags.has('say') ? ['--say'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
          let text = ''
          child.stdout.on('data', (d: Buffer) => (text += d.toString()))
          child.on('close', (code, signal) => {
            if (code !== 0) console.error(`${n.place} ${n.seed ?? ''}: its process ended with ${signal ?? code}; this night is not in the table`)
            if (text.trim() !== '') rows.push(JSON.parse(text) as SpellRow)
            done()
          })
        })
      }
    }))
    rows.sort((a, b) => a.place.localeCompare(b.place) || a.seed - b.seed)
    if (flags.has('json')) for (const r of rows) console.log(JSON.stringify(r))
    console.log(`${policy}\n${spellTable(rows)}`)
  }
}
