// R219 to R221 (round ten, the big one): what a player gets of the night's big one through the map's night.
//
// The opening shows it; is it met again? A scripted player plays a night through the native tool, heard through the game's
// own sound engine and seen as the native tool sees (tools/play/perceive.ts), exactly as tools/play/quiet.ts plays its
// nights; this counts the big one alone (`BreachState.headline`), in three parts of the night: before the second sensor,
// from the second to the last, and after the last.
//
// Per part: the seconds in which something of it was heard (its call, its feet, its growl or roar; the engine's gain for its
// distance at least HEARING.leastGain) and its far calls; the seconds in which it stood in view (a shape at up to
// `seenMetres`, or clear), its nearest metres; the charges it made, what they came to, and whether its bite was growled first.
// Per night: how it ended, minutes, blows, men lost, deaths, and which of them were the big one's.
//
//   node tools/play/bigOne.ts --policy=firstTimer|skilled|lost|replay:<played.json> [--places=compact,sprawling,exposed,built]
//        [--seeds=1-10] [--minutes=45] [--jobs=6] [--json]
//   `built`: the built way parks (src/core/testing/wayParks.ts) by their seeds; one with no big one is left out of the table.
//   BIG_TRACE=1 prints, every five seconds of each night, where the big one is and what it does.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { socketsDone, socketsOf, wayOut } from '../../src/core/breach/power.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import { createOpeningSounds } from '../../src/game/fp/opening/sounds.ts'
import { createEngine, type Listener } from '../../src/game/sound/engine.ts'
import { animalAt } from '../../src/game/sound/heard.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { NullContext } from '../sound/nullAudio.ts'
import { policyNamed, type NightPolicy } from './batch.ts'
import { lostPolicy, replayPolicy } from './lost.ts'
import { createNightPlay, HEARING, type Summary } from './nightPlay.ts'
import { perceive } from './perceive.ts'
import { quietStart } from './quiet.ts'

/** The tool's choice (R220): how far off a large dark shape against the fog counts as seen, and how often the view is read. */
export const BIG_MEASURE = { seenMetres: 60, readTicks: 6 } as const

/** The night's three parts: before the second sensor, from it to the last, after the last. */
export const PARTS = ['before the second', 'second to last', 'after the last'] as const

export interface BigPart {
  /** Seconds this part lasted (0: the night had none). */
  readonly seconds: number
  /** Seconds in which something of it was heard, and its far calls (`big.call`). */
  readonly heard: number
  readonly calls: number
  /** The sounds heard of it, by name, with how many. */
  readonly sounds: Readonly<Record<string, number>>
  /** Seconds in which it stood in view, and of those the ones it was near enough or lit to be told. */
  readonly seen: number
  readonly clear: number
  /** Its nearest to you, metres. */
  readonly nearest: number | null
  readonly charges: number
  /** How each charge ended: `turned`, `hurt`, `member`, `lostSight`, `station`, `underground`; `on` when the night ended under one. */
  readonly ends: readonly string[]
}

export interface BigRow {
  readonly place: string
  readonly seed: number
  readonly policy: string
  readonly big: string | null
  readonly opening: string
  readonly ended: string | null
  readonly minutes: number
  /** The night's minute each sensor was done. */
  readonly sensors: readonly number[]
  /** Metres from you to the way out as the last sensor was done. */
  readonly lastWalk: number | null
  readonly parts: readonly BigPart[]
  /** Blows that landed, the big one's among them, and whether each of its bites had its growl first. */
  readonly blows: number
  readonly bigBlows: readonly { readonly minute: number; readonly what: string; readonly part: number; readonly growled: boolean }[]
  readonly menLost: number
  readonly deaths: number
}

interface Tally { seconds: Set<number>; heard: Set<number>; calls: number; sounds: Record<string, number>; seen: Set<number>; clear: Set<number>; nearest: number; charges: number; ends: string[] }
const tally = (): Tally => ({ seconds: new Set(), heard: new Set(), calls: 0, sounds: {}, seen: new Set(), clear: new Set(), nearest: Infinity, charges: 0, ends: [] })

/** Plays one night by `policy` and counts the big one in it. */
export function bigNight(policy: NightPolicy, place: string, seedArg: number | undefined, minutes: number): BigRow | null {
  const door = quietStart(place, seedArg)
  if (door === null) return null
  const { act: start, seed } = door
  const ctx = new NullContext()
  const engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, seed)
  const moments = createOpeningSounds()
  const parts = PARTS.map(tally)
  const sensors: number[] = []
  const needed = socketsOf(start.level)
  let lastWalk: number | null = null
  let done = 0
  let blows = 0
  let charging = false
  let told: { tick: number; inSeconds: number } | null = null
  const bigBlows: { minute: number; what: string; part: number; growled: boolean }[] = []
  /** The lasting sounds of it going now, by name. */
  const open = new Set<string>()
  const onTick = (state: GameState, events: readonly GameEvent[], tick: number): void => {
    if (state.act !== 'breach') return
    const b = state.breach
    const { level } = state
    const t = tick / TICK_HZ
    const second = Math.floor(t)
    ctx.currentTime = t
    const now = socketsDone(level, b.relaysOn)
    for (; done < now; done++) sensors.push(Math.round((t / 60) * 100) / 100)
    if (now >= needed && lastWalk === null) lastWalk = Math.round(distance(b.player.at, wayOut(level)))
    const k = now >= needed ? 2 : now >= 2 ? 1 : 0
    const part = parts[k]!
    part.seconds.add(second)
    const h = b.headline
    if (level.bigOne !== undefined && h.phase !== 'away') part.nearest = Math.min(part.nearest, distance(h.at, b.player.at))
    const view = viewOf(state, IDLE_UI, events)
    const listener: Listener | null = view.screen === 'firstPerson' ? { ...view.view.camera.at, yaw: view.view.camera.yaw } : null
    const scene = sceneOf(state, view)
    const hear = (key: string, gain: number, at: number, who: string | null): void => {
      if (!(key.startsWith('animal.') || key === 'big.call')) return
      // A held growl and one coming end as one (quiet.ts); whose is not said at the stop.
      if (key.endsWith(':stop')) {
        const base = key.slice(0, -':stop'.length)
        for (const name of base === 'animal.coming' ? [base, 'animal.growl:held'] : [base]) open.delete(name)
        return
      }
      if (who !== 'headline' && key !== 'big.call') return
      if (gain < HEARING.leastGain) return
      if (key === 'animal.coming' || key === 'animal.growl:held' || key === 'animal.stun') open.add(key)
      part.heard.add(Math.floor(at))
      part.sounds[key] = (part.sounds[key] ?? 0) + 1
      if (key === 'big.call') part.calls++
    }
    for (const x of engine.update(scene, listener, t)) hear(x.key, x.gain, x.at ?? t, x.who ?? null)
    for (const cue of [...(view.screen !== 'card' ? view.view.sounds : []), ...moments(view)] as readonly SoundCue[]) {
      const x = engine.cue(cue, scene, listener, t)
      if (x) hear(cue.sound, x.gain, t + (cue.after ?? 0), cue.at ? (animalAt(scene, cue.at, cue.by)?.key ?? null) : null)
    }
    if (open.size > 0) part.heard.add(second)
    if (tick % BIG_MEASURE.readTicks === 0 && level.bigOne !== undefined && view.screen === 'firstPerson' && b.player.inside === null && distance(h.at, b.player.at) <= BIG_MEASURE.seenMetres) {
      const it = perceive(state, view.view).animals.find((a) => a.key === 'headline')
      if (it !== undefined) part.seen.add(second)
      if (it?.how === 'clear') part.clear.add(second)
    }
    for (const e of events) {
      if (e.kind === 'strikeStart') {
        part.charges++
        charging = true
      }
      if (e.kind === 'strikeEnd') {
        part.ends.push(e.why)
        charging = false
      }
      if (e.kind === 'tell' && e.by === 'headline') told = { tick, inSeconds: e.inSeconds }
      const blow = e.kind === 'hurt' ? { what: 'hurt', by: e.by } : e.kind === 'guardSaves' ? { what: 'a man took it', by: e.by } : e.kind === 'hit' && e.hit.takenBy === 'player' && e.hit.died ? { what: 'died', by: e.by } : null
      if (blow === null) continue
      blows++
      if (blow.by === 'headline') bigBlows.push({ minute: Math.round((t / 60) * 100) / 100, what: blow.what, part: k, growled: told !== null && tick - told.tick >= Math.round(told.inSeconds * TICK_HZ) - 1 })
    }
    if (process.env.BIG_TRACE && tick % (5 * TICK_HZ) === 0) {
      process.stderr.write(`m${(t / 60).toFixed(2)} jobs=${now} you=${b.player.at.x.toFixed(0)},${b.player.at.z.toFixed(0)}${b.player.inside === null ? '' : ' in'} big=${h.phase} ${JSON.stringify((h as { hunt?: unknown }).hunt ?? null)} at=${h.at.x.toFixed(0)},${h.at.z.toFixed(0)} goal=${h.goal === undefined ? '-' : `${h.goal.x.toFixed(0)},${h.goal.z.toFixed(0)}`} d=${distance(h.at, b.player.at).toFixed(0)}\n`)
    }
  }
  const night = createNightPlay({ start, park: place, seed, reactionMs: policy.reactionMs ?? 250, out: null, onTick })
  policy.play(night, Math.round(minutes * 60 * TICK_HZ))
  const s: Summary = night.end()
  if (charging) (parts.find((p) => p.charges > p.ends.length) ?? parts[2]!).ends.push('on')
  return {
    place, seed, policy: policy.name,
    big: start.level.bigOne?.species ?? null,
    opening: `${start.level.opening.pair.large} over ${start.level.opening.pair.small}`,
    ended: s.ended,
    minutes: Math.round(s.minutes * 100) / 100,
    sensors, lastWalk,
    parts: parts.map((p) => ({ seconds: p.seconds.size, heard: p.heard.size, calls: p.calls, sounds: p.sounds, seen: p.seen.size, clear: p.clear.size, nearest: Number.isFinite(p.nearest) ? Math.round(p.nearest) : null, charges: p.charges, ends: p.ends })),
    blows, bigBlows, menLost: s.menLost.length, deaths: s.deaths,
  }
}

async function policyOf(name: string, seed: number): Promise<NightPolicy> {
  if (name === 'lost') return lostPolicy(seed)
  if (name.startsWith('replay:')) return replayPolicy(resolve(name.slice('replay:'.length)))
  return policyNamed(name)
}

const seedsOf = (text: string): (number | undefined)[] =>
  text === '-' ? [undefined] : text.split(',').flatMap((part) => {
    const [from, to] = part.split('-').map(Number)
    return to === undefined ? [from!] : Array.from({ length: to - from! + 1 }, (_, i) => from! + i)
  })

/** The table: each place's nights together, a line for each part of the night. */
export function bigTable(rows: readonly BigRow[]): string {
  const out: string[] = []
  const of = (n: number, all: number): string => `${n} of ${all}`
  for (const place of [...new Set(rows.map((r) => r.place)), 'all']) {
    const mine = rows.filter((r) => (place === 'all' || r.place === place) && r.big !== null)
    const none = rows.filter((r) => (place === 'all' || r.place === place) && r.big === null).length
    if (mine.length === 0) {
      out.push(`${place}: ${none} nights, no big one`)
      continue
    }
    const sum = (f: (r: BigRow) => number): number => mine.reduce((t, r) => t + f(r), 0)
    out.push(`${place}: ${mine.length} nights with a big one${none > 0 ? ` (${none} without)` : ''}; ended ${sum((r) => (r.ended === null ? 0 : 1))}; minutes ${(sum((r) => r.minutes) / mine.length).toFixed(2)}; blows ${sum((r) => r.blows)}, the big one's ${sum((r) => r.bigBlows.length)} (${sum((r) => r.bigBlows.filter((b) => !b.growled).length)} with no growl); men ${sum((r) => r.menLost)}; deaths ${sum((r) => r.deaths)}`)
    PARTS.forEach((name, k) => {
      const have = mine.filter((r) => r.parts[k]!.seconds > 0)
      if (have.length === 0) return
      const p = (r: BigRow): BigPart => r.parts[k]!
      const mean = (f: (x: BigPart) => number): string => (have.reduce((t, r) => t + f(p(r)), 0) / have.length).toFixed(1)
      const ends = have.flatMap((r) => p(r).ends)
      out.push(`  ${name.padEnd(17)} (${mean((x) => x.seconds)} s): heard ${of(have.filter((r) => p(r).heard > 0).length, have.length)} (feet or voice near ${have.filter((r) => Object.keys(p(r).sounds).some((s) => s !== 'big.call')).length}; ${mean((x) => x.heard)} s), seen ${of(have.filter((r) => p(r).seen > 0).length, have.length)} (${mean((x) => x.seen)} s; clear ${have.filter((r) => p(r).clear > 0).length}), charged ${of(have.filter((r) => p(r).charges > 0).length, have.length)}, struck ${of(have.filter((r) => r.bigBlows.some((b) => b.part === k)).length, have.length)}; ${[...new Set(ends)].map((e) => `${e} ${ends.filter((x) => x === e).length}`).join(', ')}`)
    })
  }
  return out.join('\n') + '\n'
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const flags = new Map(args.map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
  const policy = flags.get('policy') ?? 'firstTimer'
  const minutes = Number(flags.get('minutes') ?? 45)
  const one = flags.get('one')
  if (one !== undefined) {
    const [place, given] = one.split(':')
    const seed = given === '-' ? undefined : Number(given)
    process.stdout.write(JSON.stringify(bigNight(await policyOf(policy, seed ?? 0), place!, seed, minutes)))
    return
  }
  const places = (flags.get('places') ?? 'compact,sprawling,exposed').split(',')
  const nights = places.flatMap((place) => seedsOf(flags.get('seeds') ?? '1-10').map((seed) => ({ place, seed })))
  const jobs = Math.max(1, Math.min(Number(flags.get('jobs') ?? 6), availableParallelism()))
  const rows: (BigRow | null)[] = new Array(nights.length)
  let next = 0
  const pass = args.filter((a) => !a.startsWith('--jobs') && !a.startsWith('--json'))
  await Promise.all(Array.from({ length: Math.min(jobs, nights.length) }, async () => {
    while (next < nights.length) {
      const i = next++
      const { place, seed } = nights[i]!
      rows[i] = await new Promise<BigRow | null>((done, fail) => {
        const child = spawn(process.execPath, [new URL(import.meta.url).pathname, ...pass, `--one=${place}:${seed ?? '-'}`], { stdio: ['ignore', 'pipe', 'inherit'] })
        let out = ''
        child.stdout.on('data', (d: Buffer) => (out += d.toString()))
        child.on('error', fail)
        child.on('close', (code) => (code === 0 ? done(JSON.parse(out) as BigRow | null) : fail(new Error(`${place} ${seed} exited ${code}`))))
      })
    }
  }))
  const kept = rows.filter((r): r is BigRow => r !== null)
  process.stdout.write(flags.has('json') ? JSON.stringify(kept) + '\n' : bigTable(kept))
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.stack : String(error))
    process.exit(1)
  })
}
