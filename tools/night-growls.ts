// Usage: node tools/night-growls.ts [--places compact,sprawling,exposed,thin,rich,fenced] [--who firstTimer,skilled]
//          [--seeds 1-10] [--batch 1-8] [--rows] [--check] [--flare off|draw|hold] [--way map]
// R177 (2), R182 (1), 08 section 10.1 (rules 2, 5, 6 and 7): every bite of a night (a hit that lands on the player or on
// a man: a hurt, a man's scene, a death), and for each: did its striker growl first (the rules' `tell` event, the growl
// R177 hangs its sound on), how long before (heard outdoors: R190 (1) stands a growl's clock still while the player is in
// a refuge), was the striker in the player's view at the growl, did it walk round into the view before it bit (today's
// rule before R182), did any warning sound come from it at all, and did another animal start in during the rest after it
// (ANIMAL_UNSEEN.restSeconds). Nights: the scripted players' on the six test places
// (`--places`, `--who`, `--seeds`) and the gate's batch nights (`--batch`: follower, optimiser and careful at the cut,
// skilled, as tools/night-hitch.ts plays them). One JSON line a night with `--rows`; the table at the end. `--check` exits 1
// on a bite without its growl the full time before it, another animal starting in during the rest after a bite, or a growl
// followed by no attack of its striker (nor its death or, the big one, its turning, nor the player in a refuge) within ten seconds.
import type { BreachAct, GameEvent } from '../src/contract/game.ts'
import type { BreachState } from '../src/contract/breach.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { ANIMAL_UNSEEN } from '../src/core/data/animals.ts'
import { FLARE } from '../src/core/data/breach.ts'
import { NIGHT_PRINT } from '../src/core/data/look.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { PLAYERS } from '../src/core/frontback/players.ts'
import { lineOfSight } from '../src/core/geom/ray.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { seedOf } from '../src/core/ids.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { levelColliders } from '../src/level/geometry.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { parkAtTheCut } from '../src/core/testing/referenceParks.ts'
import { sceneOf } from '../src/game/sound/scene.ts'
import { doorNight } from './night-lead.ts'
import { playNight } from './night-measure.ts'

/** One bite, and what came before and after it. */
export interface Bite {
  readonly kind: 'hurt' | 'man' | 'death'
  readonly by: string
  /** Seconds into the night (the scripted player's ticks, lost nights included). */
  readonly t: number
  /**
   * Seconds of its striker's growl heard outdoors before the bite (`growlOn`: R190 (1)'s clock, standing still while you
   * are in a station or below); its last growl still standing, within `LOOK_BACK` of that clock; null: none.
   */
  readonly growl: number | null
  /** In the player's frame (NIGHT_PRINT's field, nothing between) as it growled; null: no growl. */
  readonly seenAtGrowl: boolean | null
  /** The seconds the rule asks from that growl (ANIMAL_UNSEEN's, by `seenAtGrowl`). */
  readonly needed: number
  /** Seconds from the first sound of it (its growl, its coming, its crouch, a hiss, a windup, a charge, a roar) to the bite; null: nothing heard. */
  readonly firstSound: number | null
  /** In the frame the whole last second, having been out of it within `LOOK_BACK` while within `NEAR_METRES`: it walked round into view. */
  readonly walkedRound: boolean
  /** In the frame as it bit. */
  readonly seenAtBite: boolean
  /** Seconds after the last bite before it, when that is within the rest; another animal started in during it. */
  readonly inRest: number | null
}

export interface NightBites {
  readonly place: string
  readonly who: string
  readonly seed: number
  readonly bites: readonly Bite[]
  /** Growls followed within LOOK_BACK by no attack of that striker (its leap, swing, charge, strike or bite), nor its death (the big one: turned), nor the player in a refuge. */
  readonly emptyGrowls: number
  /** Each empty growl: its striker and second. */
  readonly empties: readonly string[]
  readonly growls: number
  /** Round twenty-four: flares thrown (only with FLARE.on). */
  readonly flares: number
  /** Starts in during a rest: a growl, leap, windup, charge or roar from another animal within the rest after a bite. */
  readonly restBreaks: number
  /** Minutes of night from the cut, men lost, nights lost (deaths with nobody left). */
  readonly minutes: number
  readonly men: number
  readonly lost: number
  /** Minute of each fight's start (a pack, loose hunter or the big one coming awake to you; within 20 s is one fight). */
  readonly fights: readonly number[]
  readonly ending: string
}

const LOOK_BACK = 10
const NEAR_METRES = 20
const keyOf = (by: number | 'headline'): string => (by === 'headline' ? 'headline' : `a${by}`)

/** A standing growl: given in your view or not, its ticks heard outdoors since, and the second you last went in a refuge (null: out). */
export interface Growl {
  readonly seen: boolean
  readonly outdoors: number
  readonly inSince: number | null
}

/**
 * R190 (1): a growl's clock runs only while you are out of a refuge (a station or below) and stands still in one; in one
 * stint longer than `ANIMAL_UNSEEN.growlHoldsSeconds` and the growl is gone (its animal growls again when you come out).
 * `g` one tick on, at second `t`; null once gone. Found at R212's candidate: on batch follower 8 the scripted player stood
 * in a station's doorway, in two ticks and out one, for 18.2 s between a raptor's growl and its bite; 5.8 s of it outdoors.
 */
export function growlOn(g: Growl, t: number, refuge: boolean): Growl | null {
  if (!refuge) return { ...g, outdoors: g.outdoors + 1, inSince: null }
  const since = g.inSince ?? t
  return t - since > ANIMAL_UNSEEN.growlHoldsSeconds + 1e-6 ? null : { ...g, inSince: since }
}

/** The rules' frame (R139's `inFrame`): within half NIGHT_PRINT's field of the look and in line of sight; never from a refuge. */
function framed(b: BreachState, level: BreachAct['level'], at: Vec2): boolean {
  const p = b.player
  if (p.inside !== null || p.underground !== null || distance(at, p.at) <= 1e-9) return false
  const dx = at.x - p.at.x
  const dz = at.z - p.at.z
  const ahead = -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz
  const right = Math.cos(p.yaw) * dx - Math.sin(p.yaw) * dz
  return Math.abs(Math.atan2(right, ahead)) <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 + 1e-9 && lineOfSight(levelColliders(level), at, p.at)
}

/** Where each striker stands in a state: actors by `a<id>`, the big one as `headline`. */
function strikersIn(b: BreachState): Map<string, Vec2> {
  const out = new Map<string, Vec2>()
  for (const a of b.actors) if (a.mode !== 'dead') out.set(`a${a.id}`, a.at)
  out.set('headline', b.headline.at)
  return out
}

/** The striker an event says began, or went on with, an attack. */
function attackOf(e: GameEvent): string | null {
  if (e.kind === 'leap' || e.kind === 'windup' || e.kind === 'charge') return keyOf(e.actor as number)
  if (e.kind === 'strikeStart') return 'headline'
  return null
}

/**
 * The striker whose standing growls `e` answers as an attack of its own would (`tick`: every event of its tick). Killed,
 * an animal was stopped by the player; so was the big one turned by your shots, which kill nothing larger (05 rule 2):
 * on the bodies' compact 10 the big one's charge from 36 m outlasted its growl, it growled again 6 m from you and your
 * third hit turned it 0.16 s later, and the night was counted an empty growl. Round twenty-four (R191 (4)): a growl its
 * pack gives up as another's bite lands (strikeOff that tick) was answered by that bite.
 */
export function answers(e: GameEvent, tick: readonly GameEvent[]): string | null {
  if (e.kind === 'actorDown') return keyOf(e.actor as number)
  if (e.kind === 'strikeEnd' && e.why === 'turned') return 'headline'
  if (e.kind === 'strikeOff' && typeof e.by === 'number' && tick.some((x) => x.kind === 'hurt' || x.kind === 'hit')) return keyOf(e.by)
  return null
}

export function nightBites(start: BreachAct, place: string, who: BreachProfile, seed: number): NightBites {
  const level = start.level
  const bites: Bite[] = []
  const growls = new Map<string, Growl>()
  const sounds = new Map<string, number[]>()
  const attacks = new Map<string, number>()
  const frames = new Map<string, { t: number; in: boolean; near: boolean }[]>()
  const pending: { key: string; t: number }[] = []
  const empties: string[] = []
  let growlCount = 0
  let flares = 0
  let restBreaks = 0
  let lastBite: { t: number; by: string } | null = null
  let men = 0
  let lost = 0
  const fights: number[] = []
  const awake = new Set<string>()
  const lastAwake = new Map<string, number>()
  const heard = (key: string, t: number): void => {
    const xs = sounds.get(key) ?? []
    xs.push(t)
    while (xs.length > 0 && t - xs[0]! > LOOK_BACK) xs.shift()
    sounds.set(key, xs)
  }
  const startsIn = (key: string, t: number): void => {
    if (lastBite !== null && key !== lastBite.by && t - lastBite.t < ANIMAL_UNSEEN.restSeconds - 1e-6 && t > lastBite.t) restBreaks++
  }
  const { final, ticks } = playNight(start, who, (k) => {
    if (k.before.act !== 'breach') return
    const b = k.before.breach
    const t = k.tick / TICK_HZ
    // R190 (1): each standing growl's clock, a tick on (the animals have you where this tick's step left you).
    const you = k.after.act === 'breach' ? k.after.breach.player : b.player
    for (const [key, g] of growls) {
      const on = growlOn(g, t, you.inside !== null || you.underground !== null)
      if (on === null) growls.delete(key)
      else growls.set(key, on)
    }
    const at = strikersIn(b)
    // In a refuge, every growl before is answered: the player broke it off.
    if (b.player.inside !== null || b.player.underground !== null) for (const p of pending) attacks.set(p.key, Math.max(attacks.get(p.key) ?? -1, t))
    if (b.opening === null) {
      for (const [key, where] of at) {
        const xs = frames.get(key) ?? []
        xs.push({ t, in: framed(b, level, where), near: distance(where, b.player.at) <= NEAR_METRES })
        while (xs.length > 0 && t - xs[0]!.t > LOOK_BACK) xs.shift()
        frames.set(key, xs)
      }
      // What the ear hears of each animal now (the sound lane's scene): coming at you, crouched, stirred against you.
      if (k.after.act === 'breach') {
        const scene = sceneOf(k.after, null)
        const animals = scene.kind === 'night' || scene.kind === 'room' ? scene.animals : []
        for (const a of animals) {
          if (a.key === undefined) continue
          const key = a.key === 'headline' ? 'headline' : a.key.startsWith('actor:') ? `a${a.key.slice(6)}` : null
          if (key !== null && (a.coming !== undefined || a.crouching === true)) heard(key, t)
        }
      }
      // A fight: something comes awake to you (warning or hostile), or the big one strikes; within 20 s of the last is the same fight.
      const now = new Set<string>()
      for (const a of b.actors) if (a.mode !== 'dead' && (b.attention[a.id]?.state ?? 'ignoring') !== 'ignoring') now.add(a.pack === null ? `a${a.id}` : `p${a.pack}`)
      if (b.headline.phase === 'striking') now.add('headline')
      for (const g of now) {
        if (!awake.has(g) && t - (lastAwake.get(g) ?? -1e9) > 30) {
          const m = t / 60
          if (fights.length === 0 || (m - fights.at(-1)!) * 60 > 20) fights.push(m)
        }
        lastAwake.set(g, t)
      }
      awake.clear()
      for (const g of now) awake.add(g)
    }
    for (const e of k.events) {
      if (e.kind === 'flareThrown') flares++
      if (e.kind === 'tell') {
        const key = keyOf(e.by as number | 'headline')
        const seen = 'seen' in e && typeof e.seen === 'boolean' ? e.seen : framed(b, level, e.at)
        growls.set(key, { seen, outdoors: 0, inSince: null })
        growlCount++
        pending.push({ key, t })
        heard(key, t)
        startsIn(key, t)
      }
      if (e.kind === 'attention' && e.state !== 'ignoring') heard(keyOf(e.actor as number), t)
      const answered = answers(e, k.events)
      if (answered !== null) attacks.set(answered, t)
      // Round twenty-four (FLARE): a flare thrown answers every growl standing then, as the player's refuge does.
      if (e.kind === 'flareThrown') for (const p of pending) attacks.set(p.key, Math.max(attacks.get(p.key) ?? -1, t))
      const attack = attackOf(e)
      if (attack !== null) {
        attacks.set(attack, t)
        heard(attack, t)
        startsIn(attack, t)
      }
      const bite = e.kind === 'hurt' ? { kind: 'hurt' as const, by: keyOf(e.by as number | 'headline') } : e.kind === 'hit' && e.hit.by !== undefined ? { kind: e.hit.takenBy === 'player' ? ('death' as const) : ('man' as const), by: keyOf(e.hit.by as number | 'headline') } : null
      if (bite === null) continue
      if (bite.kind === 'man') men++
      if (bite.kind === 'death') lost++
      attacks.set(bite.by, t)
      const g = growls.get(bite.by)
      const growl = g !== undefined && g.outdoors / TICK_HZ <= LOOK_BACK ? Math.round((g.outdoors / TICK_HZ) * 100) / 100 : null
      const seenAtGrowl = growl === null ? null : g!.seen
      const xs = sounds.get(bite.by) ?? []
      const first = xs.find((s) => t - s <= LOOK_BACK)
      const fr = frames.get(bite.by) ?? []
      const lastSecond = fr.filter((f) => t - f.t <= 1 + 1e-9)
      const before = fr.filter((f) => t - f.t > 1 + 1e-9)
      const inRest = lastBite !== null && lastBite.by !== bite.by && t - lastBite.t < ANIMAL_UNSEEN.restSeconds - 1e-6 ? Math.round((t - lastBite.t) * 100) / 100 : null
      bites.push({
        kind: bite.kind,
        by: bite.by,
        t: Math.round(t * 10) / 10,
        growl,
        seenAtGrowl,
        needed: seenAtGrowl === true ? ANIMAL_UNSEEN.growlSeenSeconds : ANIMAL_UNSEEN.growlUnseenSeconds,
        firstSound: first === undefined ? null : Math.round((t - first) * 100) / 100,
        walkedRound: lastSecond.length >= TICK_HZ && lastSecond.every((f) => f.in) && before.some((f) => !f.in && f.near),
        seenAtBite: lastSecond.at(-1)?.in ?? false,
        inRest,
      })
      // A hit on a man is the same attack as the hurt it follows on: the rest runs from the first bite of a tick.
      if (lastBite === null || lastBite.t !== t) lastBite = { t, by: bite.by }
    }
    // A growl with no attack of its striker within LOOK_BACK is empty.
    while (pending.length > 0 && t - pending[0]!.t > LOOK_BACK) {
      const p = pending.shift()!
      const a = attacks.get(p.key)
      if (a === undefined || a < p.t) empties.push(`${p.key}@${Math.round(p.t * 10) / 10}`)
    }
  })
  // Round twenty-four: a growl whose LOOK_BACK the night's end cut short (an escape seconds after it) is not judged.
  for (const p of pending) {
    if (ticks / TICK_HZ - p.t <= LOOK_BACK) continue
    const a = attacks.get(p.key)
    if (a === undefined || a < p.t) empties.push(`${p.key}@${Math.round(p.t * 10) / 10}`)
  }
  return { place, who, seed, bites, emptyGrowls: empties.length, empties, growls: growlCount, flares, restBreaks, minutes: Math.round(ticks / TICK_HZ / 6) / 10, men, lost, fights: fights.map((m) => Math.round(m * 10) / 10), ending: final.act === 'ending' ? final.card.ending : final.act }
}

/** A bite the rules of 08 section 10.1 refuse: no growl the full time before it, or in the rest after another's. */
export const unfair = (x: Bite): boolean => x.growl === null || x.growl < x.needed - 0.02 || x.inRest !== null

/** The table's line for a set of nights. */
export function line(label: string, nights: readonly NightBites[]): string {
  const bites = nights.flatMap((n) => n.bites)
  const n = bites.length
  const leads = bites.map((x) => x.firstSound).filter((x): x is number => x !== null).sort((a, b) => a - b)
  const med = (xs: number[]): string => (xs.length ? String(xs[Math.floor(xs.length / 2)]) : '-')
  const growlLeads = bites.map((x) => x.growl).filter((x): x is number => x !== null).sort((a, b) => a - b)
  return [
    label.padEnd(22),
    `nights ${String(nights.length).padStart(3)}`,
    `bites ${String(n).padStart(3)}`,
    `no sound ${String(bites.filter((x) => x.firstSound === null).length).padStart(3)}`,
    `no growl ${String(bites.filter((x) => x.growl === null).length).padStart(3)}`,
    `short ${String(bites.filter((x) => x.growl !== null && x.growl < x.needed - 0.02).length).padStart(3)}`,
    `walked round ${String(bites.filter((x) => x.walkedRound).length).padStart(3)}`,
    `unseen at bite ${String(bites.filter((x) => !x.seenAtBite).length).padStart(3)}`,
    `in rest ${String(bites.filter((x) => x.inRest !== null).length).padStart(2)}`,
    `rest breaks ${String(nights.reduce((s, x) => s + x.restBreaks, 0)).padStart(2)}`,
    `growls ${nights.reduce((s, x) => s + x.growls, 0)} empty ${nights.reduce((s, x) => s + x.emptyGrowls, 0)}`,
    `sound->bite med ${med(leads)} min ${leads[0] ?? '-'}`,
    `growl->bite med ${med(growlLeads)} min ${growlLeads[0] ?? '-'}`,
    `men ${(nights.reduce((s, x) => s + x.men, 0) / Math.max(1, nights.length)).toFixed(2)}/night`,
    `lost ${nights.reduce((s, x) => s + x.lost, 0)}`,
  ].join('  ')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const flag = (name: string, or: string | null): string | null => {
    const i = args.indexOf(name)
    return i >= 0 ? (args[i + 1] ?? or) : or
  }
  const places = (flag('--places', 'compact,sprawling,exposed,thin,rich,fenced') as string).split(',').filter((x) => x !== '' && x !== 'none') as ReferenceParkName[]
  const whos = (flag('--who', 'firstTimer,skilled') as string).split(',') as BreachProfile[]
  const [s0, s1] = (flag('--seeds', '1-10') as string).split('-').map(Number) as [number, number]
  const batch = flag('--batch', null)
  const rows = args.includes('--rows')
  // Round twenty-four: `--flare draw|hold` turns FLARE on with that effect for this run (the scripted players throw one at a growl).
  const flare = flag('--flare', 'off')
  if (flare === 'draw' || flare === 'hold') {
    FLARE.on = true
    FLARE.effect = flare
  }
  const all: NightBites[] = []
  const out = (n: NightBites): void => {
    all.push(n)
    if (rows) console.log(JSON.stringify(n))
  }
  // R177 ("in both nights"): `--way map` plays the test places' nights as the map's night (the test door's &way=map).
  const way = flag('--way', null) === 'map' ? 'map' : undefined
  for (const who of whos) for (const place of places) for (let seed = s0; seed <= (s1 ?? s0); seed++) out(nightBites(withWay(doorNight(place, seed), way), place, who, seed))
  if (batch !== null) {
    const [b0, b1] = batch.split('-').map(Number) as [number, number]
    for (const player of PLAYERS) for (let seed = b0; seed <= (b1 ?? b0); seed++) out(nightBites(nightOf(parkAtTheCut(seed, player), seedOf(seed)).act, `batch:${player}`, 'skilled', seed))
  }
  const groups = new Map<string, NightBites[]>()
  for (const n of all) {
    const key = n.place.startsWith('batch:') ? 'batch' : `${n.place}/${n.who}`
    groups.set(key, [...(groups.get(key) ?? []), n])
  }
  for (const [key, ns] of groups) console.log(line(key, ns))
  console.log(line('all', all))
  const bad = all.flatMap((n) => n.bites.filter(unfair).map((x) => `${n.place}/${n.who}/${n.seed} ${x.kind} by ${x.by} at ${x.t} s: growl ${x.growl ?? 'none'} of ${x.needed} s${x.inRest !== null ? `, ${x.inRest} s into the rest` : ''}`))
  const breaks = all.reduce((s, n) => s + n.restBreaks, 0)
  const empty = all.flatMap((n) => n.empties.map((e) => `${n.place}/${n.who}/${n.seed} growl with nothing after it: ${e}`))
  if (args.includes('--check')) {
    for (const b of [...bad, ...empty]) console.error(b)
    console.error(bad.length === 0 && breaks === 0 && empty.length === 0 ? 'check: every bite growled the full time before it, none in a rest, no growl without its attack' : `check: ${bad.length} bites unfair, ${breaks} starts in a rest, ${empty.length} empty growls`)
    if (bad.length > 0 || breaks > 0 || empty.length > 0) process.exitCode = 1
  }
}
