/** R402, the high land's own way to its hall: that a cable hangs there, that one comes down by it into the hall by E alone, what comes under it in the dip and what it goes by, and the gate on its deck. */
import { describe, expect, it } from 'vitest'
import { withHisLine } from '../../../tools/areas/his-line.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { CableEvent, ChairNight } from '../../contract/ownPark.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { kindOf } from '../data/areas.ts'
import { UNDER } from '../data/chair.ts'
import { TICK_HZ } from '../data/scale.ts'
import { LEG_GATE } from '../data/journey.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { floorAt, groundAt, worldOf } from '../ground/world.ts'
import { firstWith, legTo, withKind, type ZoneThere } from '../testing/isleWith.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { breachView } from '../view/firstPersonView.ts'
import { intoCabin, outOfCabin } from './cabin.ts'
import { cabinNow, cableTops } from './cableways.ts'
import { handAt, isLift, type LiftLine } from './chair.ts'
import { deckGate, gateShut } from './deckGate.ts'
import { inTheRoom } from './roomPlace.ts'
import { usableOf } from './usable.ts'
import { hallMarks } from '../paper/hallMarks.ts'
import { wayMouth } from './wayPlaces.ts'

/** An island with a zoo on high ground that has its cable by night (9 of 10 have, 2026-12-28) and on which a gondola of his can hang by day. */
const { isle, id: onHigh } = [3, 4, 5, 6, 7, 8].map((n) => (): ZoneThere | null => {
  const there = withKind(playIsle(n, landingZoo(n), 'sensible', 16).isle, 'high')
  try { withHisLine(there.isle, there.id) } catch { return null }
  return legTo(there.isle, there.id).level.own?.lines?.some(isLift) === true ? there : null
}).reduce<ZoneThere | null>((found, next) => found ?? next(), null)!
function high(of: Isle): BreachAct {
  const act = legTo(of, onHigh)
  return { ...act, breach: { ...act.breach, tick: (120 * TICK_HZ) as Tick, armed: true, opening: null, phase: 'crossing', headline: { ...act.breach.headline, phase: 'away' } } }
}
const night = high(isle), line = night.level.own!.lines!.findIndex(isLift), c = night.level.own!.lines![line] as LiftLine, { lift } = c
const chair = (a: BreachAct): ChairNight => a.breach.cables![line]!.chair!
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z)), turn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))
/** Nobody about, the large one of a pen beside the dip neither: on some islands one lives there and comes under him (6 of 40, 2026-12-28), on others none. */
const noHunters = (a: BreachAct): BreachAct => ({ ...a, breach: { ...a.breach, actors: a.breach.actors.map((x) => ({ ...x, mode: 'dead' as const })) } })

/** In its cabin at the first station, as he steps in. */
function aboard(a: BreachAct): BreachAct {
  const p = cabinNow(c, a.breach.cables![line]!, 0)
  return { ...a, breach: { ...a.breach, player: { ...a.breach.player, at: { x: p.x, z: p.z }, yaw: p.facing + Math.PI, pitch: 0, feet: p.y, inside: null, underground: null, up: { on: 'cabin', line, cabin: 0, at: { x: p.x, z: p.z, y: p.y }, facing: p.facing } } } }
}
/** At the bottom of the dip, hanging these many seconds already, a pair of the night's by it that has gone along under it, and nobody else about. */
function hanging(a: BreachAct, more: Partial<ChairNight> = {}): BreachAct {
  const on = aboard(a), b = on.breach, n = { ...b.cables![line]!, run: lift.dips, chair: { ...b.cables![line]!.chair!, does: 'hangs' as const, wound: 0, since: (b.tick - 3 * TICK_HZ) as Tick, ...more } }, p = cabinNow(c, n, 0)
  const pack = b.prowl!.find((m) => b.actors.some((x) => x.pack === m.pack && x.mode !== 'dead') && night.level.prowl!.rounds.find((r) => r.pack === m.pack)?.pen === undefined)!.pack
  const by = { x: Math.cos(p.facing), z: -Math.sin(p.facing) }
  let k = 0
  const actors = b.actors.map((x) => { if (x.pack !== pack) return { ...x, mode: 'dead' as const }; const at = add(p, scale(by, (k++ % 2 === 0 ? 1 : -1) * 5)); return { ...x, at, feet: groundAt(a.level, at) } })
  const prowl = b.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'following' as const, since: b.tick, follows: { line, at: { x: p.x, z: p.z, y: p.y }, side: by, rank: 0 } } : m))
  return { ...on, breach: { ...b, actors, prowl, cables: b.cables!.map((m, i) => (i === line ? n : m)), player: { ...on.breach.player, at: { x: p.x, z: p.z }, feet: p.y, up: { on: 'cabin', line, cabin: 0, at: { x: p.x, z: p.z, y: p.y }, facing: p.facing } } } }
}
interface Went { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly did: readonly { readonly what: CableEvent['what']; readonly at: number }[] }
function goes(from: BreachAct, seconds: number, how: (a: BreachAct) => Partial<FirstPersonInput> | null): Went {
  let act = from
  const events: GameEvent[] = [], did: { what: CableEvent['what']; at: number }[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const input = how(act)
    if (input === null) break
    const r = advanceBreach(act, { ...IDLE_INPUT, ...input })
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
    act = r.state
    events.push(...r.events)
    for (const e of r.events) if (e.kind === 'cable') did.push({ what: e.what, at: t / TICK_HZ })
  }
  return { act, events, did }
}
/** His hands at a part of it: he turns to it, and has E down once it is what his hand is at. */
function at(a: BreachAct, part: 'brake' | 'crank', low = false): Partial<FirstPersonInput> {
  const p = a.breach.player, u = usableOf(a.level, a.breach), up = p.up as { readonly at: { readonly x: number; readonly z: number; readonly y: number }; readonly facing: number }
  return { crouch: low, yawDelta: turn(p.yaw, yawTo(p.at, handAt({ ...up.at, facing: up.facing }, part))), use: u?.kind === 'chair' && u.part === part }
}

describe("the high land's cable (R402)", () => {
  it('is hung from near the gate to the shaft of the hall, with a board that shows it', () => {
    const { shaft } = lift, room = night.level.rooms![0]!
    expect(wayMouth(night.level)?.way).toBe('cable')
    expect(distance(c.stations[lift.station]!.stair.foot, night.level.way!.town.gate.at)).toBeLessThan(170)
    expect(distance({ x: cabinNow(c, { run: lift.ends, cabin: 0 }, 0).x, z: cabinNow(c, { run: lift.ends, cabin: 0 }, 0).z }, shaft.at), 'it comes to hang over the shaft').toBeLessThan(0.3)
    expect(inTheRoom(room, shaft.at)).toBe(true)
    expect(night.level.waySigns!.length).toBeGreaterThan(0)
  })

  // Seen on the page, 2026-12-27: on a rise a board hung in the air over it, the ground's height put to it twice; so did the other areas' boards.
  it('has its boards on the ground, the first in sight of where he comes in', () => {
    const { gate } = night.level.way!.town, inside = add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)), first = night.level.waySigns![0]!, risen = { x: first.at.x, z: first.at.z }
    expect(clear(night.level, { ...inside, y: groundAt(night.level, inside) + 1.62 }, { ...risen, y: groundAt(night.level, risen) + 1.4 })).toBe(true)
    for (const s of night.level.waySigns!) {
      const by = { ...night, breach: { ...night.breach, opening: null, player: { ...night.breach.player, at: add(s.at, { x: 3, z: 0 }), feet: groundAt(night.level, add(s.at, { x: 3, z: 0 })), inside: null, underground: null } } }
      const drawn = breachView(by, []).entities.filter((e) => e.asset === 'keeper.way.sign' && distance(e.at, s.at) < 0.1)
      expect(drawn.map((e) => e.at.y)).toEqual([expect.closeTo(groundAt(night.level, s.at), 2)])
    }
    // One laid on a rise of more than a hand, or the above says nothing.
    expect(Math.max(...night.level.waySigns!.map((s) => Math.abs(groundAt(night.level, s.at))))).toBeGreaterThan(0.1)
  })

  it('goes as high over a house as it stands, and over none that is not there tonight', () => {
    const m = night.level.cellWorldMetres, corner = 407, park = { ...night.park, bunker: corner as typeof night.park.bunker }, grid = (kind: 'open' | 'bunker') => night.level.grid.map((g, i) => (i === corner ? kind : g))
    expect(cableTops(park, m, grid('bunker')).length - cableTops(park, m, grid('open')).length).toBe(1)
    // The bottom of its dip is in reach of what looks up from under it, and no nearer: 4.9 m as it is laid (CHAIR.dipM), by the highest of the ground along it, which rolls by less than a metre.
    const p = cabinNow(c, { run: lift.dips, cabin: 0 }, 0), over = p.y - groundAt(night.level, p)
    expect(over).toBeGreaterThan(4)
    expect(over).toBeLessThan(5.9)
  })

  it('is his own line where he hung one on the high land, whole and by its name', () => {
    const with_ = withHisLine(isle, onHigh), day = areaOf(with_, onHigh)!.site.lines!.at(-1)!, his = high(with_), own = his.level.own!.lines!, l = own.find(isLift)!
    expect(own.filter(isLift)).toHaveLength(1)
    // Every post he set, and from his last on to the shaft.
    expect(l.line.posts.length).toBeGreaterThan(day.posts.filter((p) => p.what !== 'mouth').length)
    expect(l.line.posts.at(-1)!.what).toBe('shaft')
    expect(l.line.name).toBe('The Bluebell Line')
    expect(l.line.ink.cabins).toBe('blue')
  }, 60_000)

  // 630 (playtest day-6): the line he hung at the hatchery stood on the high land by its name.
  it('wears the cabins and inks of a line he hung elsewhere, and not its name', () => {
    const with_ = withHisLine(isle, isle.areas.find((a) => a.id !== onHigh)!.id), l = high(with_).level.own!.lines!.find(isLift)!
    expect(l.line.ink.cabins).toBe('blue')
    expect(l.line.name).toBe('')
  }, 60_000)

  // 628 (playtest day-6, 2026-12-27: "I walk straight through the walls of the cabin while it stands in the station").
  it('has sides one walks against, and one side that is open, with a sill he steps over', () => {
    const a = noHunters(night), p = cabinNow(c, a.breach.cables![line]!, 0), deck = c.stations[lift.station]!.deck, half = { x: 1.05, z: 1.45 }
    const off = (q: Vec2): Vec2 => intoCabin(p, q), walks = (from: Vec2, to: Vec2, inside: boolean): { readonly path: Vec2[]; readonly feet: number[] } => {
      let act = inside ? aboard(a) : { ...a, breach: { ...a.breach, player: { ...a.breach.player, feet: deck, inside: null, underground: null } } }
      act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: from, yaw: yawTo(from, to), pitch: 0 } } }
      const path: Vec2[] = [off(from)], feet: number[] = []
      for (let i = 0; i < 40; i++) { act = goes(act, 1 / TICK_HZ, () => ({ moveZ: 1 })).act; path.push(off(act.breach.player.at)); feet.push(act.breach.player.feet ?? 0) }
      return { path, feet }
    }
    let through = 0
    for (let k = 0; k < 24; k++) for (const inside of [false, true]) {
      const w = (k / 24) * 2 * Math.PI + 0.03, far = outOfCabin(p, { x: Math.cos(w) * 2.6, z: Math.sin(w) * 3 }), { path, feet } = inside ? walks(p, far, true) : walks(far, p, false)
      path.slice(1).forEach((q, i) => {
        const o = path[i]!
        // (Where the test set him down in the wheel's post he is out of that first.)
        if (i < 2) return
        // No step farther than his own, and over an edge of it only between the posts of its door.
        expect(distance(o, q)).toBeLessThan(0.16)
        const over = Math.abs(o.x) < half.x && Math.abs(o.z) < half.z ? !(Math.abs(q.x) < half.x && Math.abs(q.z) < half.z) : Math.abs(q.x) < half.x && Math.abs(q.z) < half.z
        if (!over) return
        through++
        expect(q.x).toBeGreaterThan(0)
        expect(Math.abs(q.z)).toBeLessThan(0.8 - 0.3)
        expect(feet[i]!).toBeGreaterThan(deck + 0.1)
      })
    }
    expect(through).toBeGreaterThan(4)
  }, 60_000)

  // 629 (the same: 45 seconds at the crank, whose turn it was not).
  it('has one thing for his hand while it stands, wherever he looks: its brake; the crank not till it hangs', () => {
    for (let k = 0; k < 8; k++) {
      const a = noHunters(aboard(night)), b = { ...a.breach, player: { ...a.breach.player, yaw: a.breach.player.yaw + (k / 8) * 2 * Math.PI, pitch: -0.4 } }
      expect(usableOf(a.level, b)).toMatchObject({ kind: 'chair', part: 'brake' })
      // And E held there lets it go, and has brought him round to it.
      const went = goes({ ...a, breach: b }, 1.4, () => ({ use: true })), up = went.act.breach.player.up as { readonly at: { readonly x: number; readonly z: number; readonly y: number }; readonly facing: number }
      expect(chair(went.act).does).toBe('goes')
      expect(distance(went.act.breach.player.at, outOfCabin({ ...up.at, facing: up.facing }, { x: 0.06, z: 0.62 }))).toBeLessThan(0.1)
    }
    // Hurt, with a dressing in his coat and nothing after him, it is his own arm he sees to when he looks away from the brake; without one it is the brake, as for a whole man.
    const a = noHunters(aboard(night)), hurt = { ...a.breach, tick: (a.breach.tick + 60 * TICK_HZ) as Tick, hurt: { at: a.breach.tick, by: 'fall' as const } }
    const away = (roll: boolean): string | undefined => { const { roll: _r, ...hands } = hurt.hands!; return usableOf(a.level, { ...hurt, hands: { ...hands, ...(roll ? { roll: true as const } : {}) }, player: { ...hurt.player, yaw: hurt.player.yaw + Math.PI } })?.kind }
    expect([away(true), away(false)]).toEqual(['arm', 'chair'])
  }, 60_000)

  it('takes him into the hall by E alone, and sets him down beside the basin', () => {
    const went = goes(noHunters(aboard(night)), 220, (a) => (a.breach.rooms!.lift === true ? null : chair(a).does === 'stands' ? at(a, 'brake') : chair(a).does === 'hangs' ? at(a, 'crank') : {})), p = went.act.breach.player
    expect(p.up).toBeUndefined()
    expect(p.underground).not.toBeNull()
    expect(inTheRoom(night.level.rooms![0]!, p.at)).toBe(true)
    expect(went.events.filter((e) => e.kind === 'roomEntered')).toHaveLength(1)
    expect(went.events.some((e) => e.kind === 'hurt' || e.kind === 'fell')).toBe(false)
    expect(went.did.map((d) => d.what)).toEqual(expect.arrayContaining(['lets', 'sky', 'hangs', 'tooth', 'lowers', 'lands']))
  }, 60_000)

  // 691 (2026-12-28): three high lands of 24 bought on squares hung none, though his map marks it: their pens lie all the way from the gate to the hall, and there was no ground for two towers in a line.
  it('hangs by one tower where there is ground for no more, and takes him down all the same', () => {
    // The first island whose high land of three squares hangs by one: which that is changes with the rules of the day (6 until 2026-12-29; then 23 alone of 24).
    const { act, n } = firstWith(23, (seed) => {
      const { isle } = playIsle(seed, landingZoo(seed), 'squares', 20, { desk: 'good' })
      let there: ZoneThere
      try { there = withKind({ ...isle, areas: isle.areas.filter((a) => kindOf(a.id) !== 'high') }, 'high', 2, [3]) } catch { return null }
      const laid = legTo(there.isle, there.id), lines = laid.level.own?.lines ?? [], k = lines.findIndex(isLift)
      return k >= 0 && lines[k]!.line.posts.map((p) => p.what).join() === 'station,high,shaft' ? { act: laid, n: k } : null
    })
    const l = act.level.own!.lines![n] as LiftLine, his = (a: BreachAct): ChairNight => a.breach.cables![n]!.chair!
    const p = cabinNow(l, act.breach.cables![n]!, 0), up = { on: 'cabin' as const, line: n, cabin: 0, at: { x: p.x, z: p.z, y: p.y }, facing: p.facing }
    const begins: BreachAct = noHunters({ ...act, breach: { ...act.breach, tick: (120 * TICK_HZ) as Tick, armed: true, opening: null, phase: 'crossing', headline: { ...act.breach.headline, phase: 'away' }, player: { ...act.breach.player, at: { x: p.x, z: p.z }, yaw: p.facing + Math.PI, pitch: 0, feet: p.y, inside: null, underground: null, up } } })
    const went = goes(begins, 220, (a) => (a.breach.rooms!.lift === true ? null : his(a).does === 'stands' ? at(a, 'brake') : his(a).does === 'hangs' ? at(a, 'crank') : {}))
    expect(went.did.map((d) => d.what)).toEqual(expect.arrayContaining(['lets', 'hangs', 'lowers', 'lands']))
    expect(inTheRoom(act.level.rooms![0]!, went.act.breach.player.at)).toBe(true)
  }, 600_000)

  // On this island the pen by the dip has a stegosaurus (2026-12-28): the ride by E alone with everything alive as it is laid.
  it('takes him there with everything alive too: nothing strikes at him that has not growled three seconds before, and he is hurt once at the most', () => {
    // Each strikes with what it has: until then a stegosaurus had a triceratops' horned beak.
    const with_: Readonly<Partial<Record<string, number>>> = { velociraptor: 0, dilophosaurus: 1, triceratops: 2, stegosaurus: 3, tyrannosaurus: 4, diplodocus: 5 }
    const went = goes(aboard(night), 220, (a) => {
      if (chair(a).under?.struck === a.breach.tick) expect(breachView(a, []).entities.find((e) => e.asset === 'line.claws')?.variant).toBe(with_[chair(a).under!.kind])
      return a.breach.rooms!.lift === true ? null : chair(a).does === 'stands' ? at(a, 'brake') : chair(a).does === 'hangs' ? at(a, 'crank') : {}
    })
    expect(inTheRoom(night.level.rooms![0]!, went.act.breach.player.at)).toBe(true)
    for (const [i, blow] of went.did.entries()) if (blow.what === 'draws') expect(blow.at - went.did.slice(0, i).findLast((d) => d.what === 'warns')!.at, 'seconds from its growl to its rearing').toBeGreaterThan(UNDER.warned - 0.01)
    expect(went.did.filter((d) => d.what === 'knock').length).toBeLessThanOrEqual(went.did.filter((d) => d.what === 'draws').length)
    expect(went.events.filter((e) => e.kind === 'hurt').length).toBeLessThanOrEqual(1)
    expect(went.events.some((e) => e.kind === 'fell')).toBe(false)
  }, 60_000)

  it('stands on the brake when he presses it, and goes on when he presses again', () => {
    const off = goes(noHunters(aboard(night)), 12, (a) => (chair(a).does === 'stands' ? at(a, 'brake') : {})).act
    expect(off.breach.cables![line]!.speed).toBeGreaterThan(1)
    const press = (a: BreachAct): BreachAct => goes(goes(a, 0.1, () => ({ ...at(a, 'brake'), use: false })).act, 0.05, (x) => at(x, 'brake')).act, held = goes(press(off), 4, () => ({})).act
    expect([chair(held).does, held.breach.cables![line]!.speed]).toEqual(['held', 0])
    expect(chair(press(held)).does).toBe('goes')
  }, 60_000)

  it('dark, low and still he has it standing under him for about half a minute, and it goes and does him nothing', () => {
    const went = goes(hanging(night, { lit: false }), 60, (a) => (chair(a).under?.does === 'gone' ? null : { crouch: true })), looks = went.did.find((d) => d.what === 'looks')!, leaves = went.did.find((d) => d.what === 'leaves')!
    expect(leaves.at - looks.at).toBeGreaterThan(20)
    expect(leaves.at - looks.at).toBeLessThan(40)
    expect(went.did.some((d) => d.what === 'warns' || d.what === 'knock')).toBe(false)
    expect(went.act.breach.hurt).toBeUndefined()
    // Wound low and slowly from then on, nothing comes back to it.
    const on = goes(went.act, 30, (a) => (chair(a).does === 'goes' ? null : at(a, 'crank', true)))
    expect(chair(on.act).does).toBe('goes')
    expect(on.did.some((d) => d.what === 'warns' || d.what === 'knock')).toBe(false)
  }, 60_000)

  it('tells him without a word how much it knows of him: its eyes are up at him and go out before it goes, and its breath grows longer', () => {
    const eyes: number[] = [], breaths: number[] = [], leans: number[] = []
    let t = 0
    const said = new Set<string>()
    goes(hanging(night, { lit: false }), 60, (a) => {
      const u = chair(a).under
      if (u?.does === 'gone') return null
      t += 1 / TICK_HZ
      if (u?.does === 'looks') {
        const v = breachView(a, [])
        if (v.glints.some((g) => g.key === `actor:${u.actor}`)) eyes.push(t)
        for (const m of v.moments ?? []) if (!said.has(m.key)) { said.add(m.key); if (m.key.startsWith('lift:breath')) breaths.push(t); if (m.key.startsWith('lift:leans')) leans.push(t) }
      }
      return { crouch: true }
    })
    expect(eyes.length / TICK_HZ, 'seconds of its eyes on him').toBeGreaterThan(8)
    expect(t - eyes.at(-1)!, 'seconds between its eyes going out and its going').toBeGreaterThan(5)
    expect(breaths.length).toBeGreaterThan(5)
    expect(breaths.at(-1)! - breaths.at(-2)!).toBeGreaterThan(breaths[1]! - breaths[0]! + 0.5)
    expect(leans).toHaveLength(2)
  }, 60_000)

  it('winding loud on his feet he is warned three seconds and more before its claws are on the edge, and is hurt once', () => {
    const went = goes(hanging(night), 12, (a) => (chair(a).does === 'goes' ? null : at(a, 'crank'))), when = (what: CableEvent['what']): number => went.did.find((d) => d.what === what)?.at ?? NaN
    expect(when('knock') - when('warns')).toBeGreaterThanOrEqual(UNDER.warned)
    expect(when('draws')).toBeLessThan(when('knock'))
    // The sky shows it to him before that: it had done so only to one who sat dark and still (tools/look/lift-frames.ts, 2026-12-27).
    expect(when('sky')).toBeLessThan(when('draws'))
    expect(went.act.breach.hurt).toBeDefined()
    // And he sees what has hold of the cabin: beside his hands, not over the side at his hip (2026-12-27: it was under his view).
    const seen: number[] = []
    goes(hanging(night), 12, (a) => {
      const grip = breachView(a, []).entities.find((e) => e.asset === 'line.claws'), p = a.breach.player
      if (grip !== undefined) seen.push(Math.abs(turn(p.yaw, yawTo(p.at, grip.at))))
      // As the blow puts the cabin out of the dip its claws are on the edge still.
      return seen.length > 20 || (chair(a).does === 'goes' && grip === undefined) ? null : at(a, 'crank')
    })
    expect(seen.length / TICK_HZ, 'seconds of its claws on the edge').toBeGreaterThan(0.4)
    expect(Math.max(...seen), 'radians from the middle of his look').toBeLessThan(0.7)
    // Hurt already he is no worse for another, and nobody dies of it.
    const again = goes({ ...hanging(night), breach: { ...hanging(night).breach, hurt: went.act.breach.hurt! } }, 12, (a) => (chair(a).does === 'goes' ? null : at(a, 'crank')))
    expect(again.did.some((d) => d.what === 'knock')).toBe(true)
    expect(again.act.breach.hurt).toEqual(went.act.breach.hurt)
    expect(again.act.breach.hits).toEqual(night.breach.hits)
  }, 60_000)

  it('low when it rears he has it over him, and no wound', () => {
    const went = goes(hanging(night), 16, (a) => (chair(a).does === 'goes' ? null : { crouch: chair(a).under?.does === 'strikes' }))
    expect(went.did.some((d) => d.what === 'knock')).toBe(true)
    expect(went.act.breach.hurt).toBeUndefined()
  }, 60_000)

  it("his hand is at the brake, and at the lamp only when he looks at the lamp", () => {
    const a = aboard(night), pose = cabinNow(c, a.breach.cables![line]!, 0), hand = (to: Vec2, pitch: number): string | undefined => { const u = usableOf(a.level, { ...a.breach, player: { ...a.breach.player, yaw: yawTo(a.breach.player.at, to), pitch } }); return u?.kind === 'chair' ? u.part : undefined }
    const ahead = add(pose, { x: Math.sin(pose.facing), z: Math.cos(pose.facing) }), lamp = handAt(pose, 'lamp')
    expect([hand(ahead, 0), hand(lamp, -0.5), hand(lamp, 0)]).toEqual(['brake', 'brake', 'lamp'])
  })

  it('the gate on its deck, shut by hand, holds what comes up behind him, and him too', () => {
    const g = deckGate(night.level)!, inward = scale(g.out, -1), on = add(g.at, scale(inward, 1.1)), b = night.breach
    const stood: BreachAct = { ...night, breach: { ...b, player: { ...b.player, at: on, feet: g.at.y, yaw: yawTo(on, g.at), pitch: 0, inside: null, underground: null } } }
    const shut = goes(noHunters(stood), 0.1, () => ({ use: true })).act
    expect(gateShut(g, shut.breach)).toBe(true)
    const pushes = goes(goes(shut, 0.2, () => ({})).act, 2, () => ({ moveZ: 1 })).act.breach.player
    expect((pushes.at.x - g.at.x) * inward.x + (pushes.at.z - g.at.z) * inward.z, 'he is on the deck still').toBeGreaterThan(0.2)
    // One of a pair on the stair, that comes at him: how long it is up on the deck with him. How a pair goes about it is its own (animals/temper.ts), so it is one that does come up where the gate stands open.
    const below = add(g.at, scale(g.out, 2.4)), up = (from: BreachAct, who: number): number => {
      const { pack } = b.actors[who]!
      let ticks = 0
      goes({ ...from, breach: { ...from.breach, actors: b.actors.map((x, i) => (i === who ? { ...x, at: below, feet: floorAt(worldOf(night.level), below, g.at.y) } : x.pack === null ? x : { ...x, mode: 'dead' as const })), prowl: from.breach.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'coming' as const, sure: 1, senser: b.actors[who]!.id, sensed: { ...on, y: g.at.y } } : m)) } }, 6, (a) => { const x = a.breach.actors[who]!; if ((x.feet ?? 0) > g.at.y - 0.6 && (x.at.x - g.at.x) * g.out.x + (x.at.z - g.at.z) * g.out.z < 0.3) ticks++; return { moveZ: -1 } })
      return ticks
    }
    const who = b.actors.findIndex((x, i) => x.pack !== null && x.kind !== 'compy' && x.mode !== 'dead' && up(stood, i) > 0)
    expect(who, 'one that comes up where the gate stands open').toBeGreaterThanOrEqual(0)
    expect(up(shut, who), 'ticks it is on the deck with the gate shut').toBe(0)
  }, 60_000)

  it('a night left in the cabin over the land goes on there, and one kept before the cable went to the hall opens with it', () => {
    let left = night
    goes(aboard(night), 40, (a) => { left = a; return chair(a).does === 'goes' && a.breach.cables![line]!.run > lift.starts + 30 ? null : chair(a).does === 'stands' ? at(a, 'brake') : {} })
    const back = openNight(encodeNight(left, 0), night)!
    expect(back.breach.cables![line]).toEqual(left.breach.cables![line])
    expect(back.breach.player.up).toEqual(left.breach.player.up)
    const on = goes(back, 90, (a) => (chair(a).does === 'hangs' ? null : {}))
    expect(chair(on.act).does).toBe('hangs')
    // His own line hung there already, and nothing of a chair was in it.
    const before = { ...night, breach: { ...night.breach, cables: night.breach.cables!.map(({ chair: _none, ...n }) => n) } }, opened = openNight(encodeNight(before, 0), night)!
    expect(chair(opened).does).toBe('stands')
    expect(() => breachView(opened, [])).not.toThrow()
  }, 60_000)

  it('from the first high tower he sees farther than from the ground, and by lightning the whole area', () => {
    const seen: number[] = []
    goes(noHunters(aboard(night)), 60, (a) => { if (chair(a).does === 'hangs') return null; if (chair(a).does === 'goes') seen.push(breachView(a, []).over ?? 0); return chair(a).does === 'stands' ? at(a, 'brake') : {} })
    expect(Math.max(...seen)).toBeGreaterThan(4)
    expect(seen.filter((x) => x > 1.5).length / TICK_HZ, 'seconds up in the clear').toBeGreaterThan(4)
    expect(seen.filter((x) => x > 4).length / TICK_HZ, 'seconds of lightning').toBeGreaterThanOrEqual(0.9)
  }, 60_000)
})

// 2027-01-01 (the night played by hand, A 866, s2492: the map had "Keepers' room" at the station whose cabin had gone down with him, 145 m from the room: 588 s, and 2,353 after them).
describe('his mark for the hall once the cable is used up', () => {
  const { level } = night, room = level.rooms![0]!, station = c.stations[lift.station]!.at
  const as = (does: ChairNight['does'], upBy?: number, aboard_ = false): BreachAct => {
    const a = noHunters(aboard_ ? aboard(night) : night), b = a.breach
    return { ...a, breach: { ...b, cables: b.cables!.map((n, i) => (i === line ? { ...n, chair: { ...n.chair!, does } } : n)), rooms: { ...b.rooms!, ...(upBy === undefined ? {} : { upBy: { 0: upBy } }) } } }
  }
  it('stands at the station while its cabin hangs there and while he rides in it', () => {
    for (const a of [as('stands'), as('goes', undefined, true)]) expect(hallMarks(level, room, a.breach)).toMatchObject({ stair: station, way: 'cable' })
    expect(hallMarks(level, room, as('stands').breach).spent).toBeUndefined()
  })
  it('once it has gone down the station is struck out, and the mark stands at the door he came up by, which opens to him from outside', () => {
    expect(hallMarks(level, room, as('gone').breach)).toMatchObject({ spent: { at: station, way: 'cable' } })
    room.ways.forEach((w, n) => {
      const a = as('gone', n), marks = hallMarks(level, room, a.breach)
      expect(marks).toMatchObject({ stair: w.door.at, spent: { at: station } })
      const { up: _u, ...you } = a.breach.player, at: BreachAct = { ...a, breach: { ...a.breach, player: { ...you, at: w.door.before, feet: groundAt(level, w.door.before), yaw: yawTo(w.door.before, marks.stair), underground: null, inside: null } } }
      expect(usableOf(level, at.breach), `door ${n}`).toMatchObject({ kind: 'way' })
      const rings = breachView({ ...at, breach: { ...at.breach, mapNight: { ...at.breach.mapNight!, rings: [{ kind: 'job', job: level.relays[0]!.id, cell: level.relays[0]!.cell, crossed: false, since: at.breach.tick }] } } }, []).hud.map!.way!.rings
      expect(rings[0]).toMatchObject({ x: w.door.at.x / level.cellWorldMetres, y: w.door.at.z / level.cellWorldMetres, hall: { spent: { way: 'cable' } } })
    })
  })
})
