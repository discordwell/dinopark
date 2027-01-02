// R231 to R233 (2026-12-22): the map's night's hunters prowl (notes/design/round-11/prowl.md). The owner's: hunters roam,
// and the player spends much of his night creeping and hiding from them; before it, in a filmed run of ten minutes,
// the player never once had a reason to crouch: every pair stood at food until a shot, a horn or nearness woke it.
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type FirstPersonInput } from '../../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../../contract/game.ts'
import type { PackId, Seed } from '../../../contract/ids.ts'
import type { PairMind, ProwlEvent } from '../../../contract/prowl.ts'
import { REVOLVER } from '../../data/ownHands.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { PASSES } from '../../data/stirs.ts'
import { SITE, TICK_HZ } from '../../data/scale.ts'
import { nightOf } from '../../frontback/night.ts'
import { distance, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { atTheDoor } from '../../testing/cut.ts'
import { REFERENCE_PARK_NAMES, referencePark, type ReferenceParkName } from '../../testing/referenceParks.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { clear, eyeOf } from '../../ground/sight.ts'
import { cellCentreWorld } from '../../ids.ts'
import { feetOf, fitsAt, groundAt, spotOf, worldOf } from '../../ground/world.ts'
import { withWay } from '../mapNight.ts'
import { inTheLight } from '../wayLamps.ts'
import { oneNight } from '../../testing/oneNight.ts'
import { HUNTER, openNear, reached, wayBetween } from '../../ground/ways.ts'
import { paceOf, prowlLevelOf, slotOf } from './prowlRounds.ts'
import { stepQuiet } from './quiet.ts'
import { QUIET_SENDS } from '../../data/breach.ts'
import { tickOf } from '../../ids.ts'

const nights = new Map<string, BreachAct>()
/** A test park's prowling night with its opening behind it and the door's grace over. */
function night(name: ReferenceParkName): BreachAct {
  let act = nights.get(name)
  if (act === undefined) {
    act = oneNight(name)
    while (act.breach.opening !== null) act = step(act).act
    nights.set(name, (act = { ...act, breach: { ...act.breach, doorSince: null } }))
  }
  return act
}
function step(act: BreachAct, input: FirstPersonInput = IDLE_INPUT): { readonly act: BreachAct; readonly events: readonly GameEvent[] } {
  const r = advanceBreach(act, input)
  if (!r.ok || r.state.act !== 'breach') throw new Error('the night ended')
  return { act: r.state, events: r.events }
}
const CROUCH: FirstPersonInput = { ...IDLE_INPUT, crouch: true }
const mindOf = (a: BreachAct, pack: PackId): PairMind => a.breach.prowl!.find((m) => m.pack === pack)!
const pairOf = (a: BreachAct, pack: PackId): Actor[] => a.breach.actors.filter((x) => x.pack === pack && x.mode !== 'dead')
const put = (a: BreachAct, at: Vec2, crouch: boolean): BreachAct => ({ ...a, breach: { ...a.breach, player: { ...a.breach.player, at: { x: at.x, z: at.z }, feet: groundAt(a.level, at), stance: crouch ? 'crouch' : 'walk', stoop: crouch ? 1 : 0 } } })
const said = (events: readonly GameEvent[], pack: PackId): ProwlEvent['what'][] => events.flatMap((e) => (e.kind === 'prowl' && e.pack === pack ? [e.what] : []))

/** A pair of the park standing at a place of its round, and a dark spot `metres` in front of its first, open to it, with room to stand there. `like`: only such a pair. */
function watched(name: ReferenceParkName, metres: number, like: (first: Actor, second: Actor, act: BreachAct, spot: Vec2) => boolean = () => true): { readonly act: BreachAct; readonly pack: PackId; readonly spot: Vec2 } {
  let act = night(name)
  const packs = act.level.prowl!.rounds.filter((r) => r.habit === 'rounds').map((r) => r.pack)
  for (let i = 0; i < 90 * TICK_HZ; i++) {
    act = step(act).act
    for (const pack of packs) {
      const m = mindOf(act, pack)
      if (m.stands === undefined || (m.stands.until as number) - (act.breach.tick as number) < 5 * TICK_HZ) continue
      const [first, second] = pairOf(act, pack)
      if (first === undefined || second === undefined || distance(first.at, act.breach.player.at) < 60) continue
      const spot = { x: first.at.x - Math.sin(first.facing) * metres, z: first.at.z - Math.cos(first.facing) * metres }
      const top = { ...spot, y: groundAt(act.level, spot) + PROWLERS.eyes.you.crouch }
      // Not down in a shut pen, where it does not come.
      if (!fitsAt(worldOf(act.level), spot, groundAt(act.level, spot), 0.6, 1.72) || Math.abs(groundAt(act.level, spot) - feetOf(act.level, first)) > 1.2 || !like(first, second, act, spot)) continue
      if (inTheLight(act.level, act.park, act.breach, top, act.breach.tick) || !clear(act.level, eyeOf(act.level, first), top)) continue
      return { act, pack, spot }
    }
  }
  throw new Error('no pair to watch')
}

describe('R231: rounds', () => {
  it.each(REFERENCE_PARK_NAMES)('%s: most pairs walk a round of three or four places, some eat and some sleep, and none is at the start', (name) => {
    const { level } = night(name)
    const rounds = level.prowl!.rounds
    const walk = rounds.filter((r) => r.habit === 'rounds')
    expect(walk.length).toBeGreaterThanOrEqual(rounds.length / 3)
    expect(rounds.some((r) => r.habit === 'feeds')).toBe(true)
    expect(rounds.some((r) => r.habit === 'sleeps')).toBe(true)
    for (const r of walk) {
      expect(r.places.length).toBeGreaterThanOrEqual(3)
      // Learnt in one watch: once round in about two minutes.
      expect(r.metres / paceOf(r) + r.places.reduce((t, p) => t + p.seconds, 0)).toBeLessThan(150)
      for (const p of r.ring) expect(distance(p, level.way!.checkpoint.back!.at)).toBeGreaterThan(PROWLERS.round.doorMetres - 10)
    }
  }, 120_000)
  it('a pair left alone comes round to the same places, and stands at each', () => {
    let act = night('compact')
    const round = act.level.prowl!.rounds.find((r) => r.habit === 'rounds' && r.pen === undefined && r.metres < 130)!
    // Nobody else is about: he sits by the guard post for four minutes, and another pair found him there and the night began again (2026-12-28).
    act = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => (a.pack === null || a.pack === round.pack ? a : { ...a, mode: 'dead' as const })) } }
    const stood: number[] = []
    for (let i = 0; i < 260 * TICK_HZ; i++) {
      const was = mindOf(act, round.pack).stands?.place
      act = step(act, CROUCH).act
      // Nobody is sent to him for staying where he is (R256).
      act = { ...act, breach: { ...act.breach, quiet: { since: act.breach.tick, sent: 0 } } }
      const m = mindOf(act, round.pack)
      if (m.stands !== undefined && m.stands.place !== was) {
        stood.push(m.stands.place)
        expect(distance(pairOf(act, round.pack)[0]!.at, slotOf(round, m.along, 0))).toBeLessThan(1.5)
      }
    }
    expect(stood.length).toBeGreaterThan(round.places.length)
    stood.forEach((p, i) => expect(p).toBe((stood[0]! + i) % round.places.length))
  }, 120_000)
})

describe('R232: what it knows', () => {
  it('one who stands in front of it is noticed first and hunted after; crouched and still at the same spot he is not', () => {
    const { act, pack, spot } = watched('compact', 12)
    let up = put(act, spot, false)
    const heard: { what: string; at: number }[] = []
    for (let i = 0; i < 9 * TICK_HZ && mindOf(up, pack).knows !== 'coming'; i++) {
      const s = step(up)
      up = s.act
      for (const what of said(s.events, pack)) heard.push({ what, at: i })
    }
    expect(heard.map((h) => h.what)).toEqual(['huh', 'bark'])
    expect((heard[1]!.at - heard[0]!.at) / TICK_HZ).toBeGreaterThanOrEqual(PROWLERS.sure.leastSeconds)
    let down = put(act, spot, true)
    for (let i = 0; i < 4 * TICK_HZ; i++) down = step(down, CROUCH).act
    expect(mindOf(down, pack).knows).toBe('unaware')
  })
  it('sure of you it barks, and bites no sooner than three seconds after, its growl between', () => {
    const { act, pack, spot } = watched('compact', 9)
    let a = put(act, spot, false)
    let bark = -1
    let growl = -1
    let bite = -1
    for (let i = 0; i < 30 * TICK_HZ && bite < 0; i++) {
      const s = step(a)
      a = s.act
      if (said(s.events, pack).includes('bark')) bark = i
      if (s.events.some((e) => e.kind === 'tell')) growl = i
      if (s.events.some((e) => e.kind === 'hurt')) bite = i
    }
    expect(bark).toBeGreaterThan(0)
    expect(growl).toBeGreaterThan(bark)
    expect(bite - growl).toBeGreaterThanOrEqual(TICK_HZ - 1)
    expect((bite - bark) / TICK_HZ).toBeGreaterThanOrEqual(3)
  })
  // Played by hand, 2026-12-23: fourteen seconds a raptor stood six metres before one who had got down, its head as still as the rest of it, till it barked.
  it('not sure of what it sees it noses about and comes nearer: neither of the two is ever still for long', () => {
    let watchedFor = 0
    for (const metres of [5, 6, 7, 8]) {
      const { act, pack, spot } = watched('compact', metres + 3)
      let a = put(act, spot, false)
      for (let i = 0; i < 5 * TICK_HZ && mindOf(a, pack).knows === 'unaware'; i++) a = step(a).act
      expect(mindOf(a, pack).knows).toBe('curious')
      const still = new Map<number, { at: Vec2; facing: number; ticks: number }>()
      for (let i = 0; i < 25 * TICK_HZ && mindOf(a, pack).knows === 'curious'; i++) {
        // What it sees of him never makes it sure.
        a = { ...a, breach: { ...a.breach, prowl: a.breach.prowl!.map((m) => (m.pack === pack ? { ...m, sure: 0.5 } : m)) } }
        a = step(a, CROUCH).act
        watchedFor++
        for (const h of pairOf(a, pack)) {
          const was = still.get(h.id)
          const same = was !== undefined && distance(was.at, h.at) < 0.15 && Math.abs(Math.atan2(Math.sin(h.facing - was.facing), Math.cos(h.facing - was.facing))) < 0.2
          still.set(h.id, same ? { ...was, ticks: was.ticks + 1 } : { at: h.at, facing: h.facing, ticks: 0 })
          expect(still.get(h.id)!.ticks / TICK_HZ, `${metres} m, after ${(i / TICK_HZ).toFixed(1)} s, ${h.prowl?.does} ${h.prowl?.stage}`).toBeLessThan(3.6)
        }
      }
    }
    expect(watchedFor).toBeGreaterThan(30 * TICK_HZ)
  }, 120_000)
  // Playtests one-1, one-2 and one-4, 2026-12-23: in reach of the player a raptor stood like a switched-off thing for one and a half to four seconds while
  // he changed guns or loaded; and once it had bitten, it stood behind him stepping on the spot.
  it('coming for you it is never still near you, and when it has bitten you it is off at a run', () => {
    // On ground with room for the two of them round you: held behind a yard's tank the second waits its turn there.
    const { act, pack, spot } = watched('compact', 9, (_a, _b, now, at) => fitsAt(worldOf(now.level), at, groundAt(now.level, at), 3.5, 1.72))
    let a = put(act, spot, false)
    const still = new Map<number, number>()
    let [longest, bitten, nearest] = [0, -1, Infinity]
    for (let i = 0; i < 40 * TICK_HZ && (bitten < 0 || i < bitten + 4 * TICK_HZ); i++) {
      const was = a
      const s = step(a)
      a = s.act
      if (s.events.some((e) => e.kind === 'hurt')) bitten = i
      if (mindOf(a, pack).knows !== 'coming') continue
      for (const x of pairOf(a, pack)) {
        const before = was.breach.actors[x.id as number]!
        const stands = distance(x.at, spot) < 9 && x.mode !== 'leap' && distance(x.at, before.at) < 0.01
        still.set(x.id as number, stands ? (still.get(x.id as number) ?? 0) + 1 : 0)
        longest = Math.max(longest, still.get(x.id as number)!)
        if (x.mode !== 'leap' && bitten < 0) nearest = Math.min(nearest, distance(x.at, spot))
      }
    }
    expect(bitten).toBeGreaterThan(0)
    expect(longest / TICK_HZ).toBeLessThan(1)
    // Before its spring it keeps a spring off, not in your own place.
    expect(nearest).toBeGreaterThan(1.5)
    // Off: each has gone from you by a run's length.
    for (const x of pairOf(a, pack)) expect(distance(x.at, spot)).toBeGreaterThan(9)
  })
  // new-1, 160 to 164: "stood and stared behind the body" of the one shot dead while two rounds missed.
  it('the one left of a pair shot apart stares a beat at most, and is no target after', () => {
    const { act, pack, spot } = watched('compact', 9, (_a, _b, now, at) => fitsAt(worldOf(now.level), at, groundAt(now.level, at), 3.5, 1.72))
    let a = put(act, spot, false)
    const [dead, mate] = pairOf(a, pack) as [Actor, Actor]
    a = { ...a, breach: { ...a.breach, actors: a.breach.actors.map((x) => (x.id === dead.id ? { ...x, mode: 'dead' as const, timer: 0 } : x.id === mate.id ? { ...x, mateFell: a.breach.tick } : x)) } }
    let [still, longest] = [0, 0]
    for (let i = 0; i < 5 * TICK_HZ; i++) {
      const was = a.breach.actors[mate.id as number]!
      a = step(a).act
      const now = a.breach.actors[mate.id as number]!
      if (now.mode === 'leap' || now.mode === 'feeding') break
      still = distance(was.at, now.at) < 0.01 ? still + 1 : 0
      longest = Math.max(longest, still)
    }
    expect(longest / TICK_HZ).toBeLessThan(1)
  })
  it('one who is gone from where it had him is looked for there; then it leaves off, in one way or another (ends.test.ts), and goes back to its round', () => {
    // At a place it can walk to: where he stands behind a pen's fence it comes as far as that and no farther, and as soon as its round begins elsewhere the first such place may be one (2027-01-02).
    const comes = (first: Actor, _second: Actor, act: BreachAct, spot: Vec2): boolean => { const way = wayBetween(act.level, HUNTER(first.kind), spotOf(act.level, first), { x: spot.x, z: spot.z, y: groundAt(act.level, spot) }); return way !== null && way.there && way.metres < 40 }
    const { act, pack, spot } = watched('compact', 14, comes)
    let a = put(act, spot, false)
    while (mindOf(a, pack).knows !== 'coming') a = step(a).act
    // Out of its sight and far off, quiet.
    a = put(a, night('compact').breach.player.at, true)
    const all: string[] = []
    const knew: PairMind['knows'][] = []
    let nearest = Infinity
    for (let i = 0; i < 90 * TICK_HZ && mindOf(a, pack).knows !== 'unaware'; i++) {
      const s = step(a, CROUCH)
      a = s.act
      all.push(...said(s.events, pack))
      if (knew.at(-1) !== mindOf(a, pack).knows) knew.push(mindOf(a, pack).knows)
      nearest = Math.min(nearest, ...pairOf(a, pack).map((x) => distance(x.at, spot)))
    }
    expect(knew.filter((k) => k !== 'ending')).toEqual(['coming', 'searching', 'givingUp', 'unaware'])
    expect(all.some((what) => what === 'sniff' || what === 'casts')).toBe(true)
    expect(nearest).toBeLessThan(5)
  })
  it('a glimpse of you while it looks for you keeps it looking: it does not call the search off', () => {
    const { act, pack, spot } = watched('compact', 8)
    let a = put(act, spot, false)
    for (let i = 0; i < 12 * TICK_HZ && mindOf(a, pack).knows !== 'coming'; i++) a = step(a).act
    const away = act.breach.player.at
    a = put(a, away, false)
    for (let i = 0; i < 12 * TICK_HZ && mindOf(a, pack).knows !== 'searching'; i++) a = step(a).act
    expect(mindOf(a, pack).knows).toBe('searching')
    // Ten times seen for a tick, in the dark at the edge of what it sees, and gone again.
    let glimpses = 0
    let had = mindOf(a, pack).hadYou
    for (let i = 0; i < 6 * TICK_HZ && glimpses < 10; i++) {
      const first = pairOf(a, pack)[0]!
      const edge = { x: first.at.x - Math.sin(first.facing) * 13, z: first.at.z - Math.cos(first.facing) * 13 }
      a = step(put(a, i % 4 === 0 ? edge : away, false)).act
      const saw = mindOf(a, pack).hadYou
      if (saw !== had) glimpses++
      had = saw
    }
    expect(glimpses).toBeGreaterThanOrEqual(8)
    for (let i = 0; i < 5 * TICK_HZ; i++) {
      a = step(put(a, away, false)).act
      expect(mindOf(a, pack).knows).toBe('searching')
    }
  })
  it('your feet walking behind it are heard, crouched they are not', () => {
    // Both with their backs to where you will be.
    const { act, pack } = watched('compact', 12, (a, b) => Math.cos(a.facing - b.facing) > 0.5)
    const [first, second] = pairOf(act, pack)
    // Behind both, a few metres off.
    const mid = { x: (first!.at.x + second!.at.x) / 2, z: (first!.at.z + second!.at.z) / 2 }
    const back = { x: mid.x + Math.sin(first!.facing) * 5, z: mid.z + Math.cos(first!.facing) * 5 }
    const about = (crouch: boolean): PairMind['knows'][] => {
      let a = put(act, back, crouch)
      const out: PairMind['knows'][] = []
      // Back and forth on the spot, a second in all.
      for (let i = 0; i < 1.2 * TICK_HZ; i++) {
        a = step(a, { ...IDLE_INPUT, crouch, moveX: Math.floor(i / 9) % 2 === 0 ? 1 : -1 }).act
        out.push(mindOf(a, pack).knows)
      }
      return out
    }
    expect(about(false).some((k) => k !== 'unaware')).toBe(true)
    expect(about(true).every((k) => k === 'unaware')).toBe(true)
  })
  it('a shot sends one pair to where it was fired, and no more than one', () => {
    const { act, pack, spot } = watched('compact', 30)
    let a = put({ ...act, breach: { ...act.breach, armed: true, rounds: 5 } }, spot, true)
    a = step(a, { ...CROUCH, fire: true }).act
    // R238: the finger lifts the revolver's hammer before it falls.
    for (let i = 0; i <= REVOLVER.pullSeconds * TICK_HZ + 1; i++) a = step(a, CROUCH).act
    const gone = a.breach.prowl!.filter((m) => m.knows === 'searching')
    expect(gone).toHaveLength(1)
    expect(distance(gone[0]!.sensed!, spot)).toBeLessThan(1)
    expect(pack).toBeDefined()
  })
})

/** A place of a park a pair can walk to and none prowls near, and not in a hut, where nobody is sent. */
function lonelyPlace(act: BreachAct): Vec2 {
  const rounds = act.level.prowl!.rounds
  const ways = rounds.flatMap((r) => (r.ring.length > 0 ? r.ring : [r.home]))
  const door = act.breach.player.at
  const seen = reached(act.level, HUNTER('velociraptor'), { ...door, y: groundAt(act.level, door) })
  let lonely: Vec2 | null = null
  for (let x = 60; x < SITE.width * 24 - 60 && lonely === null; x += 18) for (let z = 60; z < SITE.height * 24 - 60 && lonely === null; z += 18) {
    const at = openNear(act.level, 'small', { x, z, y: groundAt(act.level, { x, z }) }, 3, seen)
    if (at !== null && act.level.stations.every((s) => distance(cellCentreWorld(s.cell, act.level.cellWorldMetres), at) > 20) && ways.every((p) => distance(p, at) > 55) && rounds.some((r) => r.pen === undefined && distance(r.home, at) < 130)) lonely = at
  }
  return lonely!
}

describe('R256: one place is not safe for ever', () => {
  it('about one place for PROWLERS.linger.seconds, a calm pair comes casting to it, heard before it is there; somewhere else by then, nobody is found', () => {
    const act = night('sprawling')
    const lonely = lonelyPlace(act)
    let a = put({ ...act, breach: { ...act.breach, quiet: { since: act.breach.tick, sent: 0 } } }, lonely, true)
    let sent: PackId | null = null
    let steps = 0
    let searched = false
    for (let i = 0; i < (PROWLERS.linger.seconds + 200) * TICK_HZ && !searched; i++) {
      a = step(a, CROUCH).act
      const by = a.breach.prowl!.find((m) => m.visits?.casts === true)
      if (sent === null && by !== undefined) {
        sent = by.pack
        expect(i / TICK_HZ).toBeGreaterThanOrEqual(PROWLERS.linger.seconds - 1)
        expect(mindOf(a, sent).knows).toBe('unaware')
      }
      if (sent === null) continue
      steps += 1
      searched = mindOf(a, sent).knows === 'searching'
    }
    expect(sent).not.toBeNull()
    expect(searched).toBe(true)
    // It walked there: there was time to hear it and go.
    expect(steps / TICK_HZ).toBeGreaterThan(8)
    expect(Math.min(...pairOf(a, sent!).map((x) => distance(x.at, lonely)))).toBeLessThan(PROWLERS.linger.shortMetres + 4)
    const near = pairOf(a, sent!)[0]!.at
    const d = distance(lonely, near)
    const off = { x: lonely.x + ((lonely.x - near.x) / d) * 34, z: lonely.z + ((lonely.z - near.z) / d) * 34 }
    const at = openNear(a.level, 'person', { ...off, y: groundAt(a.level, off) }, 8)
    a = put(a, at ?? off, true)
    for (let i = 0; i < 50 * TICK_HZ && mindOf(a, sent!).knows !== 'unaware'; i++) {
      a = step(a, CROUCH).act
      expect(mindOf(a, sent!).knows).not.toBe('coming')
    }
    expect(['unaware', 'givingUp', 'ending']).toContain(mindOf(a, sent!).knows)
  })
})

// far-3, 2026-12-24 (1199 to 1216): "same steps, same place, neither found me nor left. Very tense at first, then it felt stuck." It stood on the edge of the yard he crept in.
it('one that looks for him from an edge it cannot come down by looks over, and goes on to look elsewhere', () => {
  const act = night('compact'), { level } = act
  const pack = level.prowl!.rounds.find((r) => r.pen === undefined)!.pack, first = pairOf(act, pack)[0]!
  const on = (x: number, z: number) => ({ x, z, y: groundAt(level, { x, z }) }), away = on(level.way!.checkpoint.back!.at.x, level.way!.checkpoint.back!.at.z)
  /** Its way to him ends where it stands. */
  const endsHere = (up: Spot, q: Spot): boolean => {
    const way = wayBetween(level, HUNTER(first.kind), up, openNear(level, 'small', q, 3) ?? q, PROWLERS.looksFor), end = way?.at.at(-1) ?? up
    return distance(end, up) < 1.5 && distance(end, q) > 3
  }
  const seen = reached(level, HUNTER(first.kind), spotOf(level, first))
  let edges = 0
  for (let x = 40; x < 680 && edges < 3; x += 7) for (let z = 40; z < 440 && edges < 3; z += 7) {
    // One it comes to from where it is: between a kiosk, a bench and a fence there are pockets it never gets into.
    const up = openNear(level, 'small', on(x, z), 1, seen)
    const down = [0, 1, 2, 3].map((k) => on(x + 7 * Math.cos((k * Math.PI) / 2), z + 7 * Math.sin((k * Math.PI) / 2)))
      .find((q) => up !== null && up.y - q.y > 1 && up.y - q.y < 3.5 && endsHere(up, q))
    if (up === null || down === undefined || act.breach.actors.some((a) => a.pack !== null && a.pack !== pack && distance(a.at, up) < 45)) continue
    edges++
    let a: BreachAct = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((q) => (q.id === first.id ? { ...q, at: { x: up.x, z: up.z }, feet: up.y } : q)),
      prowl: act.breach.prowl!.map((m): PairMind => (m.pack === pack ? { pack, along: m.along, knows: 'searching', since: act.breach.tick, sure: 0.2, sensed: down, senser: first.id, until: tickOf(act.breach.tick + 14 * TICK_HZ) } : m)) } }
    let far = 0
    for (let i = 0; i < 25 * TICK_HZ && mindOf(a, pack).knows === 'searching'; i++) {
      // A glimpse of him now and again, and never more than that.
      const m = mindOf(a, pack), here = i % 40 < 8 ? down : away
      a = put({ ...a, breach: { ...a.breach, prowl: a.breach.prowl!.map((q) => (q === m ? { ...m, sure: Math.min(m.sure, 0.3) } : q)) } }, here, true)
      a = step(a, CROUCH).act
      far = Math.max(far, distance(a.breach.actors[first.id]!.at, up))
    }
    expect(far, `from ${up.x},${up.z}`).toBeGreaterThan(4)
  }
  expect(edges).toBeGreaterThan(1)
}, 120_000)

// Found playing it (2026-12-22): four minutes across a park with nothing heard; the pair the quiet sent went to where you had stood.
describe('R215: the quiet sends a pair', () => {
  it('to where your walk is taking you, unaware of you; to you where you stand', () => {
    const act = night('sprawling')
    const at = lonelyPlace(act)
    const tick = (act.breach.tick as number) + 4000
    const V = PROWLERS.visits
    const sentTo = (from: Vec2): Vec2 | undefined => {
      const a = put(act, at, false)
      const b = stepQuiet(act.level, { ...a.breach, tick: tickOf(tick), wokeAt: undefined, quiet: { since: tickOf(tick - V.afterSeconds * TICK_HZ), sent: 0, walked: { at: from, since: tickOf(tick - V.overSeconds * TICK_HZ) } } } as BreachAct['breach'])
      const m = b.prowl!.find((x) => x.visits !== undefined)
      expect(m?.knows).toBe('unaware')
      return m?.visits?.at
    }
    const still = sentTo(at)!
    const east = sentTo({ x: at.x - 24, z: at.z })!, west = sentTo({ x: at.x + 24, z: at.z })!
    expect(distance(still, at)).toBeLessThan(QUIET_SENDS.shortMetres[0]! + 5)
    // Its place is where its way first comes within hearing of where he will be, some twenty metres on at least; so it is a different one each way he walks.
    // Its way is a line between places, so that it comes within hearing some metres sooner or later than on the metre.
    expect(distance(east, { x: at.x + 20, z: at.z })).toBeLessThan(PASSES.shortMetres + 4)
    expect(distance(west, { x: at.x - 20, z: at.z })).toBeLessThan(PASSES.shortMetres + 4)
    expect(east.x - west.x).toBeGreaterThan(8)
  })
})

describe('the switch', () => {
  it('without it no field of the prowl exists, and with it the state is plain data that plays on the same', () => {
    const found = referencePark('compact')
    const plain = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
    expect(plain.level.prowl).toBeUndefined()
    expect(plain.breach.prowl).toBeUndefined()
    expect(plain.level.heights).toBeUndefined()
    expect(plain.level.geometry.colliders.every((c) => c.band === undefined)).toBe(true)
    const act = watched('compact', 12)
    let a = put(act.act, act.spot, false)
    for (let i = 0; i < 3 * TICK_HZ; i++) a = step(a).act
    const back = JSON.parse(JSON.stringify(a)) as BreachAct
    expect(back.breach).toEqual(a.breach)
    // Two that were read back: the ways the large one had begun to look for on the old ground are remembered beside the state, and it may set out for another place without them (main has it so, 2026-12-30).
    let b = back
    a = { ...a, level: (JSON.parse(JSON.stringify(a)) as BreachAct).level }
    for (let i = 0; i < 6 * TICK_HZ; i++) {
      a = step(a).act
      b = step(b).act
    }
    expect(b.breach).toEqual(a.breach)
  })
})

describe('a round that came with ground laid by hand', () => {
  // 2026-12-28, island 42: a pen stood across the round through his stables, the laying threw, and no night could go in there.
  it('is walked by nobody where his ground bars it, and every pair has a round all the same', () => {
    const { level, park } = night('compact'), [first, ...others] = level.houses!.rounds!
    const barred = { ...level, houses: { ...level.houses!, rounds: [{ ...first!, stops: first!.stops.map((s, i) => (i === 1 ? { ...s, at: { ...s.at, x: s.at.x + 5000 } } : s)) }, ...others] } }
    const pairs = (l: typeof level): number[] => prowlLevelOf(l, park).prowl.rounds.map((r) => r.pack as number).sort((a, b) => a - b)
    expect(pairs(barred)).toEqual(pairs(level))
  })
})
