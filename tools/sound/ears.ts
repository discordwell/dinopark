// Sound fifteen, step 1 (R177, R181 (2), R182 (2); 08 section 10; the research's rules 5 and 6): what a player hears, by
// ear alone, over whole nights. A scripted player plays a night through the real rules; each tick's view gives the cues
// the screen starts and the scene the engine hears (as src/game/app/hooks.ts), and the game's own engine decides what is
// heard (tools/sound/nullAudio.ts: the engine with no sound made, so every repeat dropped, hiss admitted or held sound
// started is the page's own decision), with each sound's side and nearness as src/game/sound/ears.ts gives them to the
// play tool's `op=heard`. How loud each is against the night's bed is read off the night table (docs/proof/sound/night.json:
// each sound rendered through the engine, its loudest 400 ms) moved by the engine's own gain for its distance: a model
// of the mix, not a render of it.
//
// Three answers over many nights:
//   growl  before each bite (a hurt, a man's scene, your death): did its striker growl (the rules' `tell`), how long
//          before, and for what share of that lead was a sound of its own the loudest thing heard (EARS.aboveDb over
//          everything else and the bed)
//   side   each growl's side: how far left or right on two speakers (|pan|), and for one behind, what tells it from the
//          same place ahead (only its dullness on speakers: PLACE.behindHz)
//   prowl  each second an animal awake to you (warning or hostile) was within EARS.nearMetres: was any sound of its own
//          heard over the bed in it; the longest silent stretch
// and every animal sound that had no animal behind it.
//
//   node tools/sound/ears.ts [--places compact,sprawling,exposed] [--seeds 1-3] [--who firstTimer,skilled] [--batch 1-8]
//                            [--list <n>] [--from <s>] [--to <s>] [--rows] [--strays] [--out <answers.json>]
//   node tools/sound/ears.ts --sum <answers.json>...     the answers of several runs together
//   --batch: the gate's 24 batch nights (follower, optimiser and careful at the cut, those seeds), played by each --who.
//   --list n: the n-th night's seconds, each sound heard in each with its side, near or far and loudness against the bed.
//   --strays: each animal sound with no animal behind it, with the rules' events that tick and the nearest animal.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { GameEvent } from '../../src/contract/game.ts'
import type { ScreenView, SoundCue } from '../../src/contract/view.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { EARS, PLACE, PROWL } from '../../src/core/data/sound.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { PLAYERS } from '../../src/core/frontback/players.ts'
import { seedOf } from '../../src/core/ids.ts'
import { parkAtTheCut, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import { createOpeningSounds } from '../../src/game/fp/opening/sounds.ts'
import { sideOf, type Side, whereHeard } from '../../src/game/sound/ears.ts'
import { createEngine, type Listener } from '../../src/game/sound/engine.ts'
import { animalAt } from '../../src/game/sound/heard.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { doorNight } from '../night-lead.ts'
import { playNight } from '../night-measure.ts'
import { installNullAudio, NullContext } from './nullAudio.ts'

installNullAudio()

// ---------------------------------------------------------------- what was heard

/** One sound heard: when, its name, how loud for its distance (the engine's gain), its side, how far, whose. */
export interface Ear {
  readonly t: number
  readonly key: string
  readonly gain: number
  readonly pan: number
  readonly ahead: number
  readonly metres: number
  readonly placed: boolean
  /** Which animal (`actor:<id>`, `headline`, a feeding `pack:<id>`), or null; `animal`: some animal stood where it played (a body has no key). */
  readonly who: string | null
  readonly animal: boolean
}

/** A night's facts from the rules, beside what was heard. */
export interface Night {
  readonly name: string
  readonly seconds: number
  readonly heard: readonly Ear[]
  readonly bites: readonly { readonly t: number; readonly kind: 'hurt' | 'man' | 'death'; readonly by: string }[]
  readonly growls: readonly { readonly t: number; readonly by: string; readonly inSeconds: number; readonly seen?: boolean }[]
  /** Each tick an animal awake to you stood within EARS.nearMetres: the tick's time and its key. */
  readonly prowl: readonly { readonly t: number; readonly who: string }[]
  /** Each animal sound with no animal within reach of where it played: the rules' events that tick and the nearest animal then. */
  readonly strays: readonly { readonly t: number; readonly key: string; readonly events: string; readonly nearest: number }[]
}

const keyOf = (by: number | 'headline'): string => (by === 'headline' ? 'headline' : `actor:${by}`)
const listenerOf = (view: ScreenView): Listener | null => (view.screen === 'firstPerson' ? { ...view.view.camera.at, yaw: view.view.camera.yaw } : null)

/** Plays one night from `start` by `who` and hears it through the game's engine. */
export function hearNight(name: string, start: ReturnType<typeof doorNight>, who: BreachProfile, seed: number): Night {
  const ctx = new NullContext()
  const engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, seed)
  const opening = createOpeningSounds()
  const heard: Ear[] = []
  const bites: Night['bites'][number][] = []
  const growls: Night['growls'][number][] = []
  const prowl: Night['prowl'][number][] = []
  const strays: Night['strays'][number][] = []
  let last = 0
  playNight(start, who, ({ tick, after, events }) => {
    const t = tick / TICK_HZ
    last = t
    if (after.act !== 'breach') return
    ctx.currentTime = t
    const view = viewOf(after, IDLE_UI, events)
    const cues: readonly SoundCue[] = [...(view.screen !== 'card' ? view.view.sounds : []), ...opening(view)]
    const listener = listenerOf(view)
    const scene = sceneOf(after, view)
    for (const h of engine.update(scene, listener, t)) {
      const placed = h.metres !== undefined && listener !== null
      heard.push({ t: h.at ?? t, key: h.key, gain: h.gain, pan: h.pan, ahead: h.ahead ?? 1, metres: h.metres ?? 0, placed, who: h.who ?? null, animal: h.who !== undefined })
    }
    for (const cue of cues) {
      const h = engine.cue(cue, scene, listener, t)
      if (!h) continue
      const placed = cue.at !== null && listener !== null
      const near = cue.at ? animalAt(scene, cue.at, cue.by) : null
      heard.push({ t: t + (cue.after ?? 0), key: h.as ? `${cue.sound}:${h.as}` : cue.sound, gain: h.gain, pan: h.pan, ahead: h.ahead, metres: h.metres, placed, who: near?.key ?? null, animal: near !== null })
      if (placed && near === null && (cue.sound.startsWith('animal.') || cue.sound.startsWith('pack.'))) {
        const all = [...('animals' in scene ? (scene.animals ?? []) : []), ...('fallen' in scene ? (scene.fallen ?? []) : [])]
        const nearest = Math.min(Infinity, ...all.map((a) => Math.hypot(a.at.x - cue.at!.x, a.at.z - cue.at!.z)))
        strays.push({ t, key: cue.sound, events: (events as readonly GameEvent[]).map((e) => e.kind).join(' '), nearest })
      }
    }
    for (const e of events as readonly GameEvent[]) {
      if (e.kind === 'hurt') bites.push({ t, kind: 'hurt', by: keyOf(e.by) })
      if (e.kind === 'hit') bites.push({ t, kind: e.hit.takenBy === 'player' ? 'death' : 'man', by: keyOf(e.by) })
      if (e.kind === 'tell') growls.push({ t, by: keyOf(e.by), inSeconds: e.inSeconds, ...('seen' in e && typeof e.seen === 'boolean' ? { seen: e.seen } : {}) })
    }
    const b = after.breach
    const p = b.player.at
    b.actors.forEach((a, id) => {
      if (a.mode === 'dead') return
      const at = b.attention[id]
      if (!at || at.state === 'ignoring') return
      if (Math.hypot(a.at.x - p.x, a.at.z - p.z) <= EARS.nearMetres) prowl.push({ t, who: `actor:${id}` })
    })
  })
  return { name, seconds: last, heard: heard.sort((a, b) => a.t - b.t), bites, growls, prowl, strays }
}

// ---------------------------------------------------------------- how loud, from the night table

interface Row {
  readonly id: string
  readonly sound: string
  readonly metres: number
  readonly reading: { readonly max: number; readonly length: number }
}
const ROWS = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../docs/proof/sound/night.json'), 'utf8')) as readonly Row[]
/** The night's bed, nothing happening: its loudest 400 ms. */
export const BED_DB = ROWS.find((r) => r.id === 'bed:night')!.reading.max
/** Sounds that last until their `:stop` (held), not their row's length. */
const HELD = new Set(['animal.coming', 'animal.growl:held', 'animal.feed', 'player.hurt:breath', 'relay.hold', 'way.out', 'animal.stun'])

/**
 * Sound fifteen's sounds read as their own rows of the table: the growl's onset is the near voice (VOICE maps it so), its
 * held growl the row of it held 9 m ahead, in biting reach the row at 6 m; the prowl's row is its own (`animal.prowl:`).
 */
const ALIAS: Readonly<Record<string, string>> = { 'animal.growl': 'animal.near:velociraptor', 'animal.growl:held': 'animal.growl:velociraptor@9m-ahead', 'animal.growl:close': 'animal.growl:velociraptor@6m' }
/** How long one sounds where its row holds many (the prowl's row is eight seconds of them): one breath and its claw. */
const LENGTH: Readonly<Record<string, number>> = { 'animal.prowl': Math.max(PROWL.breath.seconds, PROWL.claw.at + PROWL.claw.seconds) }

/** A sound's loudest 400 ms at gain 1 (the row's reading, its distance's gain taken out) and how long it sounds. */
function levelOf(given: string): { readonly db: number; readonly seconds: number } | null {
  const key = ALIAS[given] ?? given
  const base = key.split(':')[0]!
  const row = ROWS.find((r) => r.id === key) ?? ROWS.find((r) => r.id.startsWith(`${key}:`) || r.id.startsWith(`${key}@`)) ?? ROWS.find((r) => r.id === base) ?? ROWS.find((r) => r.id.startsWith(`${base}:`) || r.id.startsWith(`${base}@`))
  if (!row) return null
  const metres = Math.abs(row.metres)
  const rowGain = metres > PLACE.nearMetres ? PLACE.nearMetres / metres : 1
  return { db: row.reading.max - 20 * Math.log10(rowGain), seconds: LENGTH[given] ?? Math.min(row.reading.length, 3) }
}

/** Each sound heard as a span of time at a loudness, dB as the night table reads (its gain for distance put in). */
export interface Span {
  readonly from: number
  readonly to: number
  readonly db: number
  readonly ear: Ear
}

export function spansOf(heard: readonly Ear[]): { readonly spans: Span[]; readonly unread: Set<string> } {
  const spans: Span[] = []
  const unread = new Set<string>()
  const open = new Map<string, Span[]>()
  for (const e of heard) {
    if (e.key.endsWith(':stop')) {
      // A held sound's stop ends its own (by whose, when it says) or every one of its name; a coming's ends a growl's too.
      const base = e.key.slice(0, -':stop'.length)
      for (const name of base === 'animal.coming' ? [base, 'animal.growl:held'] : [base]) {
        const was = open.get(name) ?? []
        const ending = was.filter((s) => e.who === null || s.ear.who === e.who)
        open.set(name, was.filter((s) => !ending.includes(s)))
        for (const s of ending) spans[spans.indexOf(s)] = { ...s, to: e.t }
      }
      continue
    }
    if (e.key.startsWith('bed.')) continue
    const level = levelOf(e.key)
    if (!level) {
      unread.add(e.key)
      continue
    }
    const held = HELD.has(e.key)
    const s: Span = { from: e.t, to: e.t + (held ? 30 : level.seconds), db: level.db + 20 * Math.log10(Math.max(e.gain, 1e-6)), ear: e }
    spans.push(s)
    // Your hurt breath starts as `player.hurt:breath` and stops as `player.hurt:stop` (hurt.ts).
    const base = e.key === 'player.hurt:breath' ? 'player.hurt' : e.key
    if (held) open.set(base, [...(open.get(base) ?? []), s])
  }
  return { spans, unread }
}

/** The spans sounding at `t`. */
const at = (spans: readonly Span[], t: number): Span[] => spans.filter((s) => s.from <= t && t < s.to)

/** The bed at `t`: the night's, stepped down while the engine says so (`bed.duck`, PROWL.duckDb). */
function bedAt(heard: readonly Ear[]): (t: number) => number {
  const turns = heard.filter((e) => e.key === 'bed.duck' || e.key === 'bed.duck:stop')
  return (t) => {
    const last = turns.findLast((e) => e.t <= t)
    return last?.key === 'bed.duck' ? BED_DB + 20 * Math.log10(last.gain) : BED_DB
  }
}

/** Your own (your rifle, your feet, your breath, your hands): known to you without listening, so not what drowns a warning. */
const yours = (s: Span): boolean => !s.ear.placed

// ---------------------------------------------------------------- the three answers

const STEP = 0.05
/** How far back a bite looks for its striker's growl, seconds. */
const LOOK_BACK = 8

export interface Answers {
  readonly bites: number
  readonly growled: number
  readonly leads: number[]
  /** Per bite with a growl: the share of its lead in which a sound of the striker's own sounded, and in which it was the loudest by EARS.aboveDb. */
  readonly sounded: number[]
  readonly above: number[]
  /** The same, against the world alone: everything heard but your own sounds (your rifle, feet, breath, hands). */
  readonly aboveWorld: number[]
  /** Per bite with no growl: the share of the second before it in which the striker's own sound was the loudest by EARS.aboveDb. */
  readonly bare: number[]
  readonly sides: Side[]
  readonly pans: number[]
  readonly behindDull: number[]
  readonly prowlSeconds: number
  readonly silentSeconds: number
  readonly longestSilent: number
  readonly ownerless: Map<string, number>
  readonly unread: Set<string>
  /** Seconds of growled leads the striker's own was not the loudest by EARS.aboveDb, by what was loudest instead ('bed': nothing over the bed). */
  readonly rivals: Map<string, number>
  readonly minutes: number
}

export function answer(n: Night): Answers {
  const { spans, unread } = spansOf(n.heard)
  const bed = bedAt(n.heard)
  const leads: number[] = []
  const sounded: number[] = []
  const above: number[] = []
  const aboveWorld: number[] = []
  /** What was within EARS.aboveDb of the striker's own, or over it, in growled leads: seconds by the loudest other sound. */
  const rivals = new Map<string, number>()
  let growled = 0
  const bare: number[] = []
  /**
   * For the window [from, to): the share of it a sound of `who`'s own sounded, the share it was the loudest by EARS.aboveDb,
   * and the share it was the loudest of the world (all but your own sounds) by as much.
   */
  const window = (who: string, from: number, to: number, rivals?: Map<string, number>): [number, number, number] => {
    let [own, top, world, steps] = [0, 0, 0, 0]
    for (let t = from + 1e-6; t < to; t += STEP) {
      steps++
      const now = at(spans, t)
      const mine = now.filter((s) => s.ear.who === who).reduce((m, s) => Math.max(m, s.db), -Infinity)
      const others = now.filter((s) => s.ear.who !== who)
      const rest = others.reduce((m, s) => Math.max(m, s.db), bed(t))
      const restWorld = others.filter((s) => !yours(s)).reduce((m, s) => Math.max(m, s.db), bed(t))
      if (mine > -Infinity) own++
      if (mine >= rest + EARS.aboveDb) top++
      else if (rivals) {
        const loudest = others.reduce<Span | null>((m, s) => (m === null || s.db > m.db ? s : m), null)
        const name = loudest === null || loudest.db < bed(t) ? 'bed' : loudest.ear.key
        rivals.set(name, (rivals.get(name) ?? 0) + STEP)
      }
      if (mine >= restWorld + EARS.aboveDb) world++
    }
    return steps ? [own / steps, top / steps, world / steps] : [0, 0, 0]
  }
  for (const b of n.bites) {
    const g = n.growls.filter((x) => x.by === b.by && x.t <= b.t && x.t > b.t - LOOK_BACK).at(-1)
    // A bite with no growl: its striker's own sounds in the second before it (the least lead the rules ask, 1 s in view).
    if (!g) {
      bare.push(window(b.by, b.t - 1, b.t)[1])
      continue
    }
    growled++
    leads.push(b.t - g.t)
    const [own, top, world] = window(b.by, g.t, b.t, rivals)
    sounded.push(own)
    above.push(top)
    aboveWorld.push(world)
  }
  // Each growl's side, by the sound the engine started for it (the striker's own, within a tick of the rules' event).
  const sides: Side[] = []
  const pans: number[] = []
  const behindDull: number[] = []
  for (const g of n.growls) {
    const e = n.heard.find((h) => h.who === g.by && h.placed && Math.abs(h.t - g.t) < 1.5 / TICK_HZ && !h.key.endsWith(':stop'))
    if (!e) continue
    const side = sideOf(e.pan, e.ahead)
    sides.push(side)
    pans.push(Math.abs(e.pan))
    if (e.ahead < 0) behindDull.push(PLACE.openHz + (PLACE.behindHz - PLACE.openHz) * -e.ahead)
  }
  // Prowling: each animal's ticks near and awake, and whether a sound of its own was heard over the bed then.
  const byWho = new Map<string, number[]>()
  for (const p of n.prowl) byWho.set(p.who, [...(byWho.get(p.who) ?? []), p.t])
  let [prowlTicks, silentTicks, longestSilent] = [0, 0, 0]
  for (const [who, ts] of byWho) {
    const mine = spans.filter((s) => s.ear.who === who && s.db > bed(s.from))
    let run = 0
    let prev = -Infinity
    for (const t of ts) {
      prowlTicks++
      if (t - prev > 1.5 / TICK_HZ) run = 0
      prev = t
      if (mine.some((s) => s.from <= t && t < s.to)) run = 0
      else {
        silentTicks++
        run += 1 / TICK_HZ
        longestSilent = Math.max(longestSilent, run)
      }
    }
  }
  const ownerless = new Map<string, number>()
  for (const e of n.heard) if ((e.key.startsWith('animal.') || e.key.startsWith('pack.')) && e.placed && !e.animal && !e.key.endsWith(':stop')) ownerless.set(e.key, (ownerless.get(e.key) ?? 0) + 1)
  return { bites: n.bites.length, growled, leads, sounded, above, aboveWorld, bare, sides, pans, behindDull, prowlSeconds: prowlTicks / TICK_HZ, silentSeconds: silentTicks / TICK_HZ, longestSilent, ownerless, unread, rivals, minutes: n.seconds / 60 }
}

// ---------------------------------------------------------------- the list a player hears, second by second

export function listOf(n: Night, from = 0, to = Infinity): string[] {
  const out: string[] = []
  const { spans } = spansOf(n.heard)
  for (let s = Math.floor(from); s <= Math.min(to, n.seconds); s++) {
    const now = spans.filter((x) => x.from < s + 1 && x.to > s)
    const rules = [...n.bites.filter((b) => b.t >= s && b.t < s + 1).map((b) => `BITE ${b.kind} by ${b.by}`), ...n.growls.filter((g) => g.t >= s && g.t < s + 1).map((g) => `GROWL ${g.by} ${g.inSeconds.toFixed(1)} s${g.seen === undefined ? '' : g.seen ? ' seen' : ' unseen'}`)]
    if (!now.length && !rules.length) continue
    const parts = now
      .toSorted((a, b) => b.db - a.db)
      .map((x) => `${x.ear.key} ${whereHeard(x.ear)}${x.ear.placed ? ` ${Math.round(x.ear.metres)} m` : ''} ${(x.db - BED_DB).toFixed(0)} dB${x.ear.who ? ` (${x.ear.who})` : ''}`)
    out.push(`${String(s).padStart(4)} s  ${[...rules, ...parts].join(' | ')}`)
  }
  return out
}

// ---------------------------------------------------------------- the nights

const args = process.argv.slice(2)
const flag = (name: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const range = (s: string): number[] => {
  const [a, b] = s.split('-').map(Number) as [number, number?]
  return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i)
}

if (import.meta.main && args[0] === '--sum') {
  // Nights heard by several runs at once (`--out`), answered together.
  summarize(args.slice(1).flatMap((file) => (JSON.parse(readFileSync(file, 'utf8')) as (Omit<Answers, 'ownerless' | 'unread' | 'rivals'> & { ownerless: [string, number][]; unread: string[]; rivals?: [string, number][] })[]).map((a) => ({ ...a, ownerless: new Map(a.ownerless), unread: new Set(a.unread), rivals: new Map(a.rivals ?? []) }))))
} else if (import.meta.main) {
  const who = (flag('--who') ?? 'firstTimer,skilled').split(',') as BreachProfile[]
  const nights: { name: string; start: () => ReturnType<typeof doorNight>; who: BreachProfile; seed: number }[] = []
  const batch = flag('--batch')
  if (batch) for (const p of who) for (const player of PLAYERS) for (const seed of range(batch)) nights.push({ name: `batch ${player} ${seed} ${p}`, start: () => nightOf(parkAtTheCut(seed, player), seedOf(seed)).act as ReturnType<typeof doorNight>, who: p, seed })
  if (!batch || flag('--places')) {
    const places = (flag('--places') ?? 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
    for (const p of who) for (const place of places) for (const seed of range(flag('--seeds') ?? '1-3')) nights.push({ name: `${place} ${seed} ${p}`, start: () => doorNight(place, seed), who: p, seed })
  }
  const list = flag('--list')
  const f = (x: number, d = 2): string => (Number.isFinite(x) ? x.toFixed(d) : '-')
  const median = (xs: readonly number[]): number => (xs.length ? xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)]! : NaN)
  const share = (xs: readonly number[], ok: (x: number) => boolean): string => `${xs.filter(ok).length}/${xs.length}`
  const all: Answers[] = []
  for (const [i, n] of nights.entries()) {
    if (list !== undefined && i !== Number(list)) continue
    const night = hearNight(n.name, n.start(), n.who, n.seed)
    if (list !== undefined) {
      console.log(`# ${n.name}: ${f(night.seconds, 0)} s; dB against the night's bed (${f(BED_DB, 1)} LUFS, its loudest 400 ms)`)
      for (const line of listOf(night, Number(flag('--from') ?? 0), Number(flag('--to') ?? Infinity))) console.log(line)
    }
    if (args.includes('--strays')) for (const s of night.strays) console.log(`stray ${n.name} ${f(s.t, 1)} s ${s.key}: nearest animal ${f(s.nearest, 1)} m; events ${s.events}`)
    const a = answer(night)
    all.push(a)
    if (args.includes('--rows') || list !== undefined) {
      console.log(`${n.name.padEnd(28)} ${f(night.seconds / 60, 1)} min | bites ${a.bites}, growled ${a.growled}, lead median ${f(median(a.leads))} s, own sound the whole lead ${share(a.sounded, (x) => x > 0.999)}, loudest by ${EARS.aboveDb} dB the whole lead ${share(a.above, (x) => x > 0.999)} | growls ${a.sides.length}, behind ${a.sides.filter((s) => s === 'behind').length} | prowl ${f(a.prowlSeconds, 0)} s, silent ${f(a.silentSeconds, 0)} s, longest ${f(a.longestSilent, 1)} s`)
    }
  }
  const out = flag('--out')
  if (out) writeFileSync(out, JSON.stringify(all.map((a) => ({ ...a, ownerless: [...a.ownerless], unread: [...a.unread], rivals: [...a.rivals] }))))
  summarize(all)
}

/** The three answers over the nights `all`. */
function summarize(all: readonly Answers[]): void {
  const f = (x: number, d = 2): string => (Number.isFinite(x) ? x.toFixed(d) : '-')
  const median = (xs: readonly number[]): number => (xs.length ? xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)]! : NaN)
  const share = (xs: readonly number[], ok: (x: number) => boolean): string => `${xs.filter(ok).length}/${xs.length}`
  const cat = <T>(pick: (a: Answers) => readonly T[]): T[] => all.flatMap((a) => [...pick(a)])
  const sum = (pick: (a: Answers) => number): number => all.reduce((n, a) => n + pick(a), 0)
  const leads = cat((a) => a.leads)
  const sounded = cat((a) => a.sounded)
  const above = cat((a) => a.above)
  const sides = cat((a) => a.sides)
  const pans = cat((a) => a.pans)
  const dull = cat((a) => a.behindDull)
  console.log(`\n${all.length} nights, ${f(all.reduce((n, a) => n + a.minutes, 0), 0)} minutes`)
  console.log(`growl: ${sum((a) => a.bites)} bites, ${sum((a) => a.growled)} with their striker's growl in the ${LOOK_BACK} s before; lead median ${f(median(leads))} s (least ${f(Math.min(...leads))}, most ${f(Math.max(...leads))})`)
  console.log(`       a sound of the striker's own the whole lead: ${share(sounded, (x) => x > 0.999)}; for half of it or more ${share(sounded, (x) => x >= 0.5)}; share of all lead time ${f(sounded.reduce((a, b) => a + b, 0) / Math.max(1, sounded.length))}`)
  console.log(`       the striker's the loudest thing by ${EARS.aboveDb} dB the whole lead: ${share(above, (x) => x > 0.999)}; half of it or more ${share(above, (x) => x >= 0.5)}; share of all lead time ${f(above.reduce((a, b) => a + b, 0) / Math.max(1, above.length))}`)
  const aboveWorld = cat((a) => a.aboveWorld ?? [])
  console.log(`       ... over the world alone (all but your own rifle, feet, breath and hands): the whole lead ${share(aboveWorld, (x) => x > 0.999)}; half of it or more ${share(aboveWorld, (x) => x >= 0.5)}; share of all lead time ${f(aboveWorld.reduce((a, b) => a + b, 0) / Math.max(1, aboveWorld.length))}`)
  const bare = cat((a) => a.bare)
  console.log(`       the ${bare.length} bites with no growl: the striker's own sound the loudest by ${EARS.aboveDb} dB the whole second before ${share(bare, (x) => x > 0.999)}; half of it or more ${share(bare, (x) => x >= 0.5)}; never ${share(bare, (x) => x === 0)}`)
  const count = (s: Side): number => sides.filter((x) => x === s).length
  console.log(`side:  ${sides.length} growls heard: ahead ${count('ahead')}, left ${count('left')}, right ${count('right')}, behind ${count('behind')}; |pan| median ${f(median(pans))}, under 0.38 (within 22 degrees of the middle, front or back) ${share(pans, (x) => x < 0.38)}`)
  console.log(`       behind on two speakers: told from the same place ahead only by its dullness, low-pass median ${f(median(dull), 0)} Hz against ${PLACE.openHz} Hz ahead`)
  console.log(`prowl: ${f(sum((a) => a.prowlSeconds), 0)} animal-seconds awake to you within ${EARS.nearMetres} m; no sound of its own over the bed in ${f(sum((a) => a.silentSeconds), 0)} of them (${f((100 * sum((a) => a.silentSeconds)) / Math.max(1e-9, sum((a) => a.prowlSeconds)), 0)}%); longest silent stretch ${f(Math.max(0, ...all.map((a) => a.longestSilent)), 1)} s`)
  const rivals = new Map<string, number>()
  for (const a of all) for (const [k, v] of a.rivals) rivals.set(k, (rivals.get(k) ?? 0) + v)
  console.log(`growl leads where the striker was not the loudest by ${EARS.aboveDb} dB, the loudest other sound, seconds: ${[...rivals].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([k, v]) => `${k} ${f(v, 1)}`).join(', ') || 'none'}`)
  const ownerless = new Map<string, number>()
  for (const a of all) for (const [k, v] of a.ownerless) ownerless.set(k, (ownerless.get(k) ?? 0) + v)
  console.log(`no animal behind it (an animal's sound with no animal within ${4} m of where it played): ${[...ownerless].map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`)
  const unread = new Set(all.flatMap((a) => [...a.unread]))
  if (unread.size) console.log(`not in the night table (no loudness read): ${[...unread].join(', ')}`)
}
