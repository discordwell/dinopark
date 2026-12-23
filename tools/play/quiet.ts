// R215 (round nine, the quiet): what a player hears through the map's night, and what the night did to him.
//
// A scripted player plays a night through the native tool (nightPlay.ts, the page's own session); every tick the
// screen's view is heard through the game's own sound engine with no sound made (tools/sound/nullAudio.ts), as
// tools/sound/ears.ts hears it: the engine decides which sound starts, from where and how loud, as it does on the page
// (its prowls, feeding, a pack's answer and every cue). A sound is heard when it is an animal's (`animal.*`, `pack.*`) and
// its gain for its distance is at least HEARING.leastGain (the play tool's own line for heard at all).
//
// A held sound (an animal eating, one coming, its held growl) is heard from its start to its stop. Seconds in a station or
// below neither add to a stretch with nothing heard nor break it: the night waits outside a refuge, as R215's clock does.
//
// Per night: the longest stretch with no animal heard (and the minute it began); for each five minutes the share of
// seconds with an animal heard, with a hunting animal heard (one stalking, crouched, leaping, charging, swinging, alert
// or searching, or awake to you), and with a hunting animal within 40 m (the step-mode records' own measure); hurts, men
// lost, deaths, and the rounds in hand at each blow; the pairs R215 sent.
//
//   node tools/play/quiet.ts --policy=lost|firstTimer|replay:<played.json> [--places=compact,sprawling,exposed,built]
//        [--seeds=1-10] [--minutes=25] [--jobs=6] [--json] [--quiet=<seconds>] [--night=one]
//   --places: the test parks, and `built`: the built way parks (src/core/testing/wayParks.ts) by their seeds
//   --quiet: R215's QUIET_SENDS.afterSeconds.map for the run (0: off), to measure the rule against itself off; --short=30,24:
//            its QUIET_SENDS.shortMetres
//   QUIET_TRACE=1 prints, every ten seconds of each night, what was heard, the quiet's clock and the nearest animals.
//   `replay:` plays the path of a step-mode record (tools/play/lost.ts); give it its own park and `--seeds=-`.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { QUIET_SENDS } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { builtWayPark } from '../../src/core/testing/wayParks.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import { createOpeningSounds } from '../../src/game/fp/opening/sounds.ts'
import { createEngine, type Listener } from '../../src/game/sound/engine.ts'
import { animalAt } from '../../src/game/sound/heard.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { installNullAudio, NullContext } from '../sound/nullAudio.ts'
import { policyNamed, type NightPolicy } from './batch.ts'
import { lostPolicy, replayPolicy } from './lost.ts'
import { nightAtTheDoor } from './night.ts'
import { createNightPlay, HEARING, type Summary } from './nightPlay.ts'

installNullAudio()

/** `--night=one`: the one night. */
const ONE = process.argv.includes('--night=one')

/** A hunting animal's modes, as the step-mode records' measure reads them (night-step-41's added section). */
const HUNTING = new Set(['stalk', 'crouch', 'leap', 'charge', 'swing', 'alert', 'search'])
/** The tool's choice (R215): the records' "within 40 m", and five-minute spans. */
export const QUIET_MEASURE = { nearMetres: 40, spanMinutes: 5 } as const

export interface QuietRow {
  readonly place: string
  readonly seed: number
  readonly policy: string
  readonly minutes: number
  readonly ended: string | null
  /** The longest stretch with no animal heard, minutes, and the minute it began; seconds in a station or below are not counted. */
  readonly silent: { readonly minutes: number; readonly from: number }
  /** Stretches with no animal heard longer than three minutes. */
  readonly silencesOver3: number
  /** Per five minutes: shares of seconds with an animal heard, a hunting animal heard, a hunting animal within 40 m. */
  readonly spans: readonly { readonly from: number; readonly heard: number; readonly huntingHeard: number; readonly huntingNear: number }[]
  /** Each blow: the minute, what it was, the rounds in hand (both guns) as it landed, whether its striker was of a pair R215 sent, and whether it growled first the time its growl promised (R182; `tell`'s `inSeconds`). */
  readonly blows: readonly { readonly minute: number; readonly what: string; readonly inHand: number; readonly sentBy: boolean; readonly growled: boolean }[]
  readonly hurts: number
  readonly menLost: number
  readonly deaths: number
  readonly jobsDone: number
  readonly metres: number
  /** R215: the pairs the quiet sent this night. */
  readonly sent: number
  /** Each sending: its minute, how near the pair came to the place it was sent to, and to the player, metres. */
  readonly sendings: readonly { readonly minute: number; readonly toPlace: number; readonly toYou: number }[]
  /** Minutes in a station or below. */
  readonly sheltered: number
}

/** A night's start: a test park at the door under the map's night, or a built way park (`built`, by its seed). */
export function quietStart(place: string, seed: number | undefined): { readonly act: BreachAct; readonly seed: number } | null {
  if (place !== 'built') return nightAtTheDoor(place, seed, { way: 'map', ...(ONE ? { night: 'one' as const } : {}) })
  const park = seed === undefined ? null : builtWayPark(seed)
  if (park === null || seed === undefined) return null
  const door = atTheDoor(park.today)
  return { act: ONE ? withOneNight(door) : withWay(door, 'map'), seed }
}

/** Plays one night by `policy` and hears it. */
export function quietNight(policy: NightPolicy, place: string, seedArg: number | undefined, minutes: number): QuietRow | null {
  const door = quietStart(place, seedArg)
  if (door === null) return null
  const { act: start, seed } = door
  const ctx = new NullContext()
  const engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, seed)
  // The view's keyed sounds (a warned animal's hiss, a footfall), each played once, as the page plays them.
  const moments = createOpeningSounds()
  const heard = new Set<number>()
  const huntingHeard = new Set<number>()
  const near = new Set<number>()
  const sheltered = new Set<number>()
  const blows: { minute: number; what: string; inHand: number; sentBy: boolean; growled: boolean }[] = []
  /** Each striker's last growl (the rules' `tell`): its tick and the least its bite waits. */
  const told = new Map<string, { tick: number; inSeconds: number }>()
  let metres = 0
  let last: { x: number; z: number } | null = null
  let lastSecond = 0
  let sent = 0
  const sentIds = new Set<number>()
  const sendings: { minute: number; ids: number[]; to: { x: number; z: number }; nearest: number; nearestYou: number }[] = []
  let wasMode: readonly string[] = []
  /** The lasting sounds going now, by name (HELD in tools/sound/ears.ts). */
  const open = new Map<string, number>([['animal.feed', 0], ['animal.coming', 0], ['animal.growl:held', 0], ['animal.stun', 0]])
  const onTick = (state: GameState, events: readonly GameEvent[], tick: number): void => {
    if (state.act !== 'breach') return
    const t = tick / TICK_HZ
    const second = Math.floor(t)
    lastSecond = Math.floor((tick - 1) / TICK_HZ)
    ctx.currentTime = t
    const b = state.breach
    const p = b.player.at
    if (b.player.inside !== null || b.player.underground !== null) sheltered.add(second)
    if (last !== null) metres += Math.hypot(p.x - last.x, p.z - last.z)
    last = p
    // R215's pairs: those that went to searching on the tick the quiet's count rose.
    if ((b.quiet?.sent ?? 0) > sent) {
      const ids = b.actors.flatMap((a, id) => (a.mode === 'search' && wasMode[id] !== 'search' ? [id] : []))
      for (const id of ids) sentIds.add(id)
      const to = ids.length === 0 ? undefined : b.actors[ids[0]!]!.searchAt
      if (to !== undefined) sendings.push({ minute: Math.round((t / 60) * 100) / 100, ids, to, nearest: Infinity, nearestYou: Infinity })
    }
    const now = sendings.at(-1)
    if (now !== undefined) {
      for (const id of now.ids) {
        const a = b.actors[id]!
        if (a.mode === 'dead' || a.mode === 'feeding') continue
        now.nearest = Math.min(now.nearest, Math.hypot(a.at.x - now.to.x, a.at.z - now.to.z))
        now.nearestYou = Math.min(now.nearestYou, Math.hypot(a.at.x - p.x, a.at.z - p.z))
      }
    }
    sent = b.quiet?.sent ?? 0
    wasMode = b.actors.map((a) => a.mode)
    const hunting = (who: string | null): boolean => {
      if (who === 'headline') return b.headline.phase === 'called' || b.headline.phase === 'striking'
      const id = who?.startsWith('actor:') ? Number(who.slice(6)) : NaN
      const a = Number.isNaN(id) ? undefined : b.actors[id]
      return a !== undefined && a.mode !== 'dead' && (HUNTING.has(a.mode) || (b.attention[id]?.state ?? 'ignoring') !== 'ignoring')
    }
    if (b.actors.some((a) => a.mode !== 'dead' && HUNTING.has(a.mode) && Math.hypot(a.at.x - p.x, a.at.z - p.z) < QUIET_MEASURE.nearMetres)) near.add(second)
    const view = viewOf(state, IDLE_UI, events)
    const listener: Listener | null = view.screen === 'firstPerson' ? { ...view.view.camera.at, yaw: view.view.camera.yaw } : null
    const scene = sceneOf(state, view)
    const hear = (key: string, gain: number, at: number, who: string | null): void => {
      if (!(key.startsWith('animal.') || key.startsWith('pack.'))) return
      // A lasting sound (an animal eating, one coming, its held growl) is heard from its start to its stop.
      if (key.endsWith(':stop')) {
        const base = key.slice(0, -':stop'.length)
        for (const name of base === 'animal.coming' ? [base, 'animal.growl:held'] : [base]) if (open.has(name)) open.set(name, Math.max(0, open.get(name)! - 1))
        return
      }
      if (open.has(key)) open.set(key, open.get(key)! + 1)
      if (gain < HEARING.leastGain) return
      heard.add(Math.floor(at))
      if (hunting(who)) huntingHeard.add(Math.floor(at))
    }
    for (const h of engine.update(scene, listener, t)) hear(h.key, h.gain, h.at ?? t, h.who ?? null)
    const cues: readonly SoundCue[] = [...(view.screen !== 'card' ? view.view.sounds : []), ...moments(view)]
    for (const cue of cues) {
      const h = engine.cue(cue, scene, listener, t)
      if (h) hear(cue.sound, h.gain, t + (cue.after ?? 0), cue.at ? (animalAt(scene, cue.at, cue.by)?.key ?? null) : null)
    }
    if ([...open.values()].some((n) => n > 0)) heard.add(second)
    // QUIET_TRACE=1: every ten seconds, what was heard, the quiet's clock, the nearest animals and what is awake to you.
    if (process.env.QUIET_TRACE && tick % (10 * TICK_HZ) === 0) {
      const live = b.actors.map((a, id) => ({ a, id, d: Math.hypot(a.at.x - p.x, a.at.z - p.z), att: b.attention[id]?.state ?? 'ignoring' })).filter((x) => x.a.mode !== 'dead').sort((x, y) => x.d - y.d)
      const name = (x: (typeof live)[number]): string => `${x.id}:${x.a.kind.slice(0, 4)}:${x.a.mode}:${Math.round(x.d)}m`
      let recent = 0
      for (let k = second - 9; k <= second; k++) if (heard.has(k)) recent++
      const age = b.quiet === undefined ? '-' : Math.round(((b.tick as number) - (b.quiet.since as number)) / TICK_HZ)
      process.stderr.write(`m${(t / 60).toFixed(2)} heard10s=${recent} quietAge=${age}s sent=${b.quiet?.sent ?? 0} nearest=${live.slice(0, 3).map(name).join(',')} awake=[${live.filter((x) => x.a.mode === 'search' || x.att !== 'ignoring').map(name).join(',')}] big=${b.headline.phase} inside=${b.player.inside}\n`)
    }
    if ((open.get('animal.coming') ?? 0) > 0 || (open.get('animal.growl:held') ?? 0) > 0) huntingHeard.add(second)
    for (const e of events as readonly { kind: string; by?: unknown; inSeconds?: number; hit?: { takenBy: unknown; died: boolean } }[]) {
      if (e.kind === 'tell') told.set(String(e.by), { tick, inSeconds: e.inSeconds ?? 0 })
      const inHand = b.rounds + (b.mapNight?.holstered?.rounds ?? 0)
      // R215: the striker is of a pair the quiet sent. R182: its growl came the time it promised before the bite.
      const sentBy = typeof e.by === 'number' && sentIds.has(e.by)
      const growl = told.get(String(e.by))
      const growled = growl !== undefined && tick - growl.tick >= Math.round(growl.inSeconds * TICK_HZ) - 1
      if (e.kind === 'hurt') blows.push({ minute: t / 60, what: 'hurt', inHand, sentBy, growled })
      if (e.kind === 'guardSaves') blows.push({ minute: t / 60, what: 'a man took it', inHand, sentBy, growled })
      if (e.kind === 'hit' && e.hit?.takenBy === 'player' && e.hit.died) blows.push({ minute: t / 60, what: 'died', inHand, sentBy, growled })
    }
  }
  const night = createNightPlay({ start, park: place, seed, reactionMs: policy.reactionMs ?? 250, out: null, onTick })
  policy.play(night, Math.round(minutes * 60 * TICK_HZ))
  const s: Summary = night.end()
  // The longest run of seconds with no animal heard, over the whole night.
  let best = { minutes: 0, from: 0 }
  let over3 = 0
  let run = 0
  let runFrom = 0
  for (let k = 0; k <= lastSecond + 1; k++) {
    // A second in a refuge (a station, below) neither adds to a silence nor breaks it: the night waits outside.
    if (k <= lastSecond && sheltered.has(k) && !heard.has(k)) continue
    if (k <= lastSecond && !heard.has(k)) {
      run++
      continue
    }
    if (run > best.minutes * 60) best = { minutes: run / 60, from: runFrom / 60 }
    if (run > 180) over3++
    run = 0
    runFrom = k + 1
  }
  const spanSeconds = QUIET_MEASURE.spanMinutes * 60
  const spans = Array.from({ length: Math.ceil((lastSecond + 1) / spanSeconds) }, (_, i) => {
    const from = i * spanSeconds
    const to = Math.min(lastSecond + 1, from + spanSeconds)
    const share = (set: Set<number>): number => {
      let n = 0
      for (let k = from; k < to; k++) if (set.has(k)) n++
      return Math.round((n / Math.max(1, to - from)) * 100) / 100
    }
    return { from: from / 60, heard: share(heard), huntingHeard: share(huntingHeard), huntingNear: share(near) }
  })
  const round2 = (n: number): number => Math.round(n * 100) / 100
  return {
    place,
    seed,
    policy: policy.name,
    minutes: s.minutes,
    ended: s.ended,
    silent: { minutes: round2(best.minutes), from: round2(best.from) },
    silencesOver3: over3,
    spans,
    blows: blows.map((b) => ({ ...b, minute: round2(b.minute) })),
    hurts: s.hurts.length,
    menLost: s.menLost.length,
    deaths: s.deaths,
    jobsDone: s.jobsDone,
    metres: Math.round(metres),
    sent,
    sendings: sendings.map((s) => ({ minute: s.minute, toPlace: Math.round(s.nearest), toYou: Math.round(s.nearestYou) })),
    sheltered: round2(sheltered.size / 60),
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

/** The table: each place's nights together. */
export function quietTable(rows: readonly QuietRow[]): string {
  const out: string[] = ['place | nights | ended | minutes | longest silent (mean; max) | nights with a silence over 3 min | heard share by 5 min | hunting heard by 5 min | hunting within 40 m by 5 min | blows | men | deaths | blows with no round | sent']
  for (const place of [...new Set(rows.map((r) => r.place))]) {
    const mine = rows.filter((r) => r.place === place)
    const mean = (f: (r: QuietRow) => number): number => mine.reduce((t, r) => t + f(r), 0) / mine.length
    const spans = (k: 'heard' | 'huntingHeard' | 'huntingNear'): string => {
      const most = Math.max(...mine.map((r) => r.spans.length))
      return Array.from({ length: most }, (_, i) => {
        const have = mine.filter((r) => r.spans[i] !== undefined)
        return (have.reduce((t, r) => t + r.spans[i]![k], 0) / have.length).toFixed(2)
      }).join(' ')
    }
    out.push([place, mine.length, mine.filter((r) => r.ended !== null).length, mean((r) => r.minutes).toFixed(1), `${mean((r) => r.silent.minutes).toFixed(2)}; ${Math.max(...mine.map((r) => r.silent.minutes)).toFixed(2)}`, mine.filter((r) => r.silencesOver3 > 0).length, spans('heard'), spans('huntingHeard'), spans('huntingNear'), mine.reduce((t, r) => t + r.hurts, 0), mine.reduce((t, r) => t + r.menLost, 0), mine.reduce((t, r) => t + r.deaths, 0), mine.reduce((t, r) => t + r.blows.filter((b) => b.inHand === 0).length, 0), mine.reduce((t, r) => t + r.sent, 0)].join(' | '))
  }
  return out.join('\n') + '\n'
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const flags = new Map(args.map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
  const policy = flags.get('policy') ?? 'lost'
  const minutes = Number(flags.get('minutes') ?? (policy === 'firstTimer' ? 45 : 25))
  if (flags.has('quiet')) QUIET_SENDS.afterSeconds.map = Number(flags.get('quiet'))
  if (flags.has('short')) QUIET_SENDS.shortMetres = flags.get('short')!.split(',').map(Number)
  const one = flags.get('one')
  if (one !== undefined) {
    const [place, given] = one.split(':')
    const seed = given === '-' ? undefined : Number(given)
    process.stdout.write(JSON.stringify(quietNight(await policyOf(policy, seed ?? 0), place!, seed, minutes)))
    return
  }
  const places = (flags.get('places') ?? 'compact,sprawling,exposed').split(',')
  const nights = places.flatMap((place) => seedsOf(flags.get('seeds') ?? '1-10').map((seed) => ({ place, seed })))
  const jobs = Math.max(1, Math.min(Number(flags.get('jobs') ?? 6), availableParallelism()))
  const rows: (QuietRow | null)[] = new Array(nights.length)
  let next = 0
  const pass = args.filter((a) => !a.startsWith('--jobs') && !a.startsWith('--json'))
  await Promise.all(Array.from({ length: Math.min(jobs, nights.length) }, async () => {
    while (next < nights.length) {
      const i = next++
      const { place, seed } = nights[i]!
      rows[i] = await new Promise<QuietRow | null>((done, fail) => {
        const child = spawn(process.execPath, [new URL(import.meta.url).pathname, ...pass, `--one=${place}:${seed ?? '-'}`], { stdio: ['ignore', 'pipe', 'inherit'] })
        let out = ''
        child.stdout.on('data', (d: Buffer) => (out += d.toString()))
        child.on('error', fail)
        child.on('close', (code) => (code === 0 ? done(JSON.parse(out) as QuietRow | null) : fail(new Error(`${place} ${seed} exited ${code}`))))
      })
    }
  }))
  const kept = rows.filter((r): r is QuietRow => r !== null)
  process.stdout.write(flags.has('json') ? JSON.stringify(kept, null, 1) + '\n' : quietTable(kept))
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.stack : String(error))
    process.exit(1)
  })
}
