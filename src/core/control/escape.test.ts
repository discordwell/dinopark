/**
 * The rules of a small break (R450): the same every time from the same orders, over by itself in its time; the three numbers are true; what one
 * does matters; and clearing a place empties it, however large the ground is. The balance itself is tools/play/control.ts's to measure: the bounds here are wide.
 */
import { describe, expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { parkAtRound } from '../frontback/play.ts'
import { act } from '../frontback/actions.ts'
import { newFbPark, type FbPark } from '../frontback/park.ts'
import { CLEAR, GATES, GUNS, KEEPERS, LASTS, WILD, ticks } from '../data/control.ts'
import { ORDER, caseOf } from './cases.ts'
import { caseNow } from '../running/escapes.ts'
import { startRun } from '../running/step.ts'
import { clearsFirst } from './clearing.ts'
import { commander, type Bent, type CommanderName } from './commanders.ts'
import { inRing, isCleared, ringAt } from './crowd.ts'
import { giveOrder, playEscape, resumeEscape, startEscape, stepEscape, takes } from './escape.ts'
import { arrives, dangerOf, stopOf } from './forecast.ts'
import { gatesOf } from './gates.ts'
import { isShut } from './gateWork.ts'
import { GROUND, far, lengthOf, squareAt, wayTo } from './ground.ts'
import { resultOf, type EscapeResult } from './result.ts'
import { about, loose, type CaseKind, type Escape } from './state.ts'

const LATE = REFERENCE_PARK_NAMES.map((n) => referencePark(n).park)
/** A zoo with its first keepers, and one a round on. */
const YOUNG = [3, 16].flatMap((seed) => [2, 3].map((round) => parkAtRound(seed, 'follower', round)))
const PARKS = [...YOUNG, ...LATE]

const each = (kinds: readonly CaseKind[], parks: readonly FbPark[], seeds: readonly number[]) =>
  kinds.flatMap((kind) => parks.flatMap((park) => seeds.flatMap((seed) => { const c = caseOf(park, kind, seed); return c ? [{ park, c }] : [] })))
const played = (who: CommanderName, kinds: readonly CaseKind[], parks: readonly FbPark[], seeds: readonly number[], bent: Bent = {}): EscapeResult[] =>
  each(kinds, parks, seeds).map(({ park, c }) => resultOf(playEscape(park, c, commander(who, bent))))
const mean = (rs: readonly EscapeResult[], f: (r: EscapeResult) => number): number => rs.reduce((n, r) => n + f(r), 0) / rs.length
const killed = (r: EscapeResult): number => r.killed
/** On, till `done` or its end. */
const until = (e: Escape, done: () => boolean, most: number = LASTS.most): void => { for (let i = 0; i < ticks(most) && !e.over && !done(); i++) stepEscape(e) }

describe('a small break', () => {
  it('is the same from the same orders, and goes on from where it was left', () => {
    for (const { park, c } of each(['first', 'pair', 'rain', 'two'], LATE.slice(0, 2), [11])) {
      const once = playEscape(park, c, commander('good')), again = playEscape(park, c, once.orders)
      expect(resultOf(again)).toEqual(resultOf(once))
      expect(again.beasts.map((b) => b.at)).toEqual(once.beasts.map((b) => b.at))
      const half = resumeEscape(park, c, { orders: once.orders, tick: 90 })
      expect(half.tick).toBe(90)
      let next = half.orders.length
      while (!half.over) { while (next < once.orders.length && once.orders[next]!.tick <= half.tick) giveOrder(half, once.orders[next++]!.order); stepEscape(half) }
      expect(resultOf(half)).toEqual(resultOf(once))
    }
  })

  // jobs-3, b 47, 2026-12-29: the guards came by the road and stood at the far side while "Attacks in 0.9 s" ran out: a dead guest.
  it('has guards who came by the road go for what attacks, without an order; an order of his goes before that', () => {
    const aims = (e: Escape): readonly (number | null)[] => e.units.filter((u) => u.kind === 'team').map((u) => (u.aim && 'beast' in u.aim ? u.aim.beast : null))
    let went = 0, his = 0
    for (const { park, c } of each(['hunter', 'pair', 'large'], LATE, [3, 11])) {
      const far_ = { ...park, buildings: park.buildings.filter((b) => b.kind !== 'station' && b.kind !== 'control') }, e = startEscape(far_, { ...c, road: 12 })
      until(e, () => e.tick >= ticks(12) + 10)
      if (!e.beasts.some(loose) || !e.units.some((u) => u.kind === 'team' && Number.isFinite(arrives(e, u, e.beasts[0]!)))) continue
      went++
      expect(aims(e).every((b) => b !== null), `${c.kind}: guards who stand there`).toBe(true)
      expect(e.orders).toEqual([])
      const other = e.beasts.find((b) => loose(b) && b.id !== aims(e)[0]), team = e.units.find((u) => u.kind === 'team')!
      if (!other) continue
      his++
      expect(giveOrder(e, { kind: 'send', unit: team.id, aim: { beast: other.id } })).toBe(true)
      until(e, () => !loose(other), 8)
      expect(aims(e)[0] === other.id || !loose(other)).toBe(true)
    }
    expect(Math.min(went, his)).toBeGreaterThan(0)
    // Those at a station of the park's own wait for him.
    for (const { park, c } of each(['hunter'], LATE, [3])) { const e = startEscape(park, c); until(e, () => false, 10); expect(aims(e).every((b) => b === null)).toBe(true) }
  })

  it('is over by itself when nobody touches anything, and never runs past its time', () => {
    for (const r of played('idle', ORDER, PARKS, [5])) expect(r.seconds).toBeLessThanOrEqual(LASTS.most + LASTS.led + 1)
  })

  it('begins with time to move a hand: everybody on ground he can stand on, nobody near what hunts, nobody dead in the first eight seconds', () => {
    for (const { park, c } of each(ORDER, PARKS, [5, 6])) {
      const e = startEscape(park, c)
      for (const g of e.guests) {
        expect([GROUND.open, GROUND.road, GROUND.trees]).toContain(e.ground.kind[squareAt(g.at)])
        for (const b of e.beasts) if (b.wild.nature === 'hunter' || b.wild.nature === 'tyrant') expect(far(g.at, b.at), `${c.kind}: a guest by ${b.name}`).toBeGreaterThan(55)
      }
      for (let i = 0; i < ticks(8); i++) stepEscape(e)
      expect(e.killed, c.kind).toBe(0)
    }
  })

  it('keeps animals and people out of walls, fences and buildings', () => {
    for (const { park, c } of each(['hunter', 'pair', 'large', 'runner'], LATE, [3])) {
      const e = startEscape(park, c), orders = commander('first-timer')
      while (!e.over) {
        for (const o of orders(e)) giveOrder(e, o)
        stepEscape(e)
        // A corner may be brushed by less than a step.
        const inWall = (s: { x: number; y: number }): boolean => [-0.8, 0.8].every((dx) => [-0.8, 0.8].every((dy) => ([GROUND.building, GROUND.rock] as number[]).includes(e.ground.kind[squareAt({ x: s.x + dx, y: s.y + dy })]!)))
        for (const b of e.beasts) if (b.mood !== 'in' && b.fate === null) expect(inWall(b.at), `${b.name} ${b.mood}`).toBe(false)
        for (const g of e.guests) if (about(g)) expect(inWall(g.at), `a guest who is to ${g.mood}`).toBe(false)
      }
    }
  })
})

describe('what one does', () => {
  it('matters: far fewer die than with nobody at the desk', () => {
    for (const kind of ['hunter', 'pair', 'rain'] as const) {
      const nobody = mean(played('idle', [kind], LATE, [1, 2]), killed)
      expect(nobody, kind).toBeGreaterThan(2)
      expect(mean(played('good', [kind], LATE, [1, 2]), killed), kind).toBeLessThan(nobody * 0.3)
    }
  })

  it('is a choice: darts keep the animal and cost lives, live rounds the other way about', () => {
    const only = (arms: 'stun' | 'lethal'): EscapeResult[] => played('good', ['hunter', 'rain'], PARKS, [1, 2, 3], { arms, gates: false, clears: false })
    const darts = only('stun'), rounds = only('lethal')
    expect(mean(rounds, killed)).toBeLessThan(mean(darts, killed) * 0.85)
    expect(mean(rounds, (r) => r.seconds)).toBeLessThan(mean(darts, (r) => r.seconds) * 0.8)
    expect(darts.every((r) => r.animals.every((a) => a.fate !== 'dead'))).toBe(true)
    expect(rounds.filter((r) => r.animals[0]!.fate === 'dead').length).toBeGreaterThan(rounds.length * 0.8)
  })

  it('changes darts for live rounds in a second and a half, for one team or for all, and a dart that is in still counts', () => {
    const { park, c } = each(['hunter'], [LATE[0]!], [3])[0]!, e = startEscape(park, c), teams = e.units.filter((u) => u.kind === 'team')
    expect(teams.length).toBeGreaterThan(1)
    expect(giveOrder(e, { kind: 'arms', arms: 'lethal', unit: teams[0]!.id })).toBe(true)
    expect(teams.map((u) => u.arms)).toEqual(teams.map((_, i) => (i ? 'stun' : 'lethal')))
    expect(teams[0]!.readyAt).toBe(e.tick + ticks(GUNS.changes))
    expect(giveOrder(e, { kind: 'arms', arms: 'lethal' })).toBe(true)
    expect(giveOrder(e, { kind: 'arms', arms: 'lethal' })).toBe(false)
    expect(teams.every((u) => u.arms === 'lethal')).toBe(true)
  })

  it('lands every volley that is fired in reach, by the count each kind takes', () => {
    const fired = { stun: 0, lethal: 0 }
    for (const arms of ['stun', 'lethal'] as const) for (const { park, c } of each(['hunter', 'large'], LATE, [2])) {
      const e = startEscape(park, c), play = commander('good', { arms, gates: false, clears: false }), b = e.beasts[0]!
      while (!e.over) {
        for (const o of play(e)) giveOrder(e, o)
        const before = arms === 'stun' ? b.darts : b.rounds
        stepEscape(e)
        const shots = e.events.filter((h) => h.kind === 'shot')
        for (const h of shots) if (h.kind === 'shot') { fired[arms]++; expect(far(h.from, h.to)).toBeLessThanOrEqual(GUNS[arms].metres) }
        expect(arms === 'stun' ? b.darts : b.rounds).toBe(before + shots.length)
      }
      if (b.fate === 'dead') expect(b.rounds).toBe(b.wild.rounds)
      if (b.fate === 'carried') expect(b.darts).toBeGreaterThanOrEqual(b.wild.darts)
    }
    expect(fired.stun).toBeGreaterThan(5)
    expect(fired.lethal).toBeGreaterThan(5)
  })
})

describe('the three numbers', () => {
  it('are true: five seconds before a death the red one says about five, with nobody at the desk', () => {
    const off: number[] = []
    for (const { park, c } of each(['hunter', 'pair', 'large', 'first'], LATE, [1, 2])) {
      const e = startEscape(park, c), said = new Map<string, number>()
      while (!e.over) {
        for (const b of e.beasts) { const d = dangerOf(e, b); if (d?.guests.length) said.set(`${b.id}:${e.tick}`, d.seconds) }
        stepEscape(e)
        for (const h of e.events) if (h.kind === 'killed') { const was = said.get(`${h.beast}:${e.tick - 1 - ticks(5)}`); if (was !== undefined) off.push(Math.abs(was - 5)) }
      }
    }
    off.sort((a, b) => a - b)
    expect(off.length).toBeGreaterThan(30)
    expect(off[off.length >> 1]).toBeLessThan(1.5)
    expect(off[Math.floor(off.length * 0.8)]).toBeLessThan(3)
  })

  it('and the blue one: from the first dart on it falls asleep when it was said to', () => {
    let n = 0
    for (const { park, c } of each(['hunter', 'large'], LATE, [1, 2, 3])) {
      const e = startEscape(park, c), play = commander('good', { arms: 'stun', gates: false, clears: false }), b = e.beasts[0]!
      let said = -1
      while (!e.over) {
        for (const o of play(e)) giveOrder(e, o)
        stepEscape(e)
        if (said < 0 && b.darts === b.wild.darts - 1 && b.mood !== 'charge') said = e.tick + ticks(stopOf(e, b)!.seconds)
        if (said >= 0 && b.mood === 'asleep') { if (Math.abs(e.tick - said) < ticks(1)) n++; break }
      }
    }
    expect(n).toBeGreaterThan(4)
  })
})

describe('gates', () => {
  it('stand where a path runs between two things and the way round is long, as many as a park has, and always the same', () => {
    for (const park of LATE) {
      const gates = gatesOf(park)
      expect(gates.length).toBeGreaterThan(2)
      expect(gates.length).toBeLessThanOrEqual(GATES.most)
      for (const g of gates) expect(g.round).toBeGreaterThanOrEqual(GATES.roundM)
      expect(gatesOf({ ...park })).toEqual(gates)
    }
  })

  it('shut in two seconds, stop a small animal and guests, and hold the tyrannosaur ten seconds before it is through', () => {
    const { park, c } = each(['hunter'], [LATE[0]!], [3])[0]!, e = startEscape(park, c)
    e.gates.forEach((g, n) => {
      const [p, q] = [e.closed, e.ground]
      expect(p).toBe(q)
      expect(giveOrder(e, { kind: 'gate', gate: n, shut: true })).toBe(true)
      expect(isShut(e, n)).toBe(false)
      for (let i = 0; i <= ticks(GATES.moves); i++) stepEscape(e)
      expect(isShut(e, n)).toBe(true)
      for (const i of g.line) expect(e.closed.kind[i]).toBe(GROUND.rock)
      expect(giveOrder(e, { kind: 'gate', gate: n, shut: false })).toBe(true)
      for (let i = 0; i <= ticks(GATES.moves); i++) stepEscape(e)
      expect(isShut(e, n)).toBe(false)
    })
    let held = 0
    const { park: p, c: rex } = each(['large'], LATE, [1])[0]!
    for (const n of gatesOf(p).keys()) {
      const x = startEscape(p, rex), b = x.beasts[0]!, g = x.gates[n]!, [a, z] = g.posts, d = far(a, z), beyond = (m: number) => ({ x: g.at.x + ((z.y - a.y) / d) * m, y: g.at.y - ((z.x - a.x) / d) * m })
      giveOrder(x, { kind: 'gate', gate: n, shut: true })
      // It on the one side of it, everybody on the other.
      b.at = beyond(-30)
      for (const o of x.guests) o.at = beyond(40)
      until(x, () => b.mood === 'held', 30)
      if (b.mood !== 'held') continue
      held++
      const from = x.tick, gate = b.preyUnit
      until(x, () => b.mood !== 'held')
      expect(x.tick - from).toBeGreaterThanOrEqual(ticks(GATES.holds) - 1)
      expect(x.gatesNow[gate]!.broken).toBe(true)
      expect(giveOrder(x, { kind: 'gate', gate, shut: true })).toBe(false)
    }
    expect(held).toBeGreaterThan(0)
  })
})

describe('clearing a part of the park', () => {
  // D402, 2026-12-27 (day-7, step 5740): after Evacuate all 26 guests were "still here" to the end. They had obeyed; but only the area's way in counted, two minutes off.
  it('empties the place he points at, by the nearest house or over its edge, in twenty-five seconds, and keeps it empty', () => {
    let far_ = 0
    for (const { park, c } of each(['hunter', 'first', 'rain'], PARKS, [1, 2])) {
      const e = startEscape(park, c), at = e.crowd, before = inRing(e, at)
      expect(before).toBeGreaterThan(8)
      expect(giveOrder(e, { kind: 'clear', at })).toBe(true)
      const goes = e.guests.filter((g) => far(g.at, at) < CLEAR.metres)
      // Nothing stops them: the animal is held where it is.
      for (const b of e.beasts) { b.mood = 'wake'; b.until = 1e9 }
      for (let i = 0; i < ticks(25); i++) stepEscape(e)
      expect(inRing(e, at), `${c.kind} of ${before}`).toBeLessThanOrEqual(before * 0.15)
      far_ = Math.max(far_, ...goes.map((g) => lengthOf(g.at, wayTo(e.ground, 'foot', g.at, e.exit))))
      for (let i = 0; i < ticks(20); i++) stepEscape(e)
      expect(inRing(e, at)).toBeLessThanOrEqual(1)
    }
    // Some of them were as far from the way in as day-7's.
    expect(far_).toBeGreaterThan(350)
  })
  // Two strangers of 2026-12-29 pressed the button and waited: it had only asked for a second click, on the guests, and one of them died of it.
  it('sends away with one press those the soonest danger is about to reach; pressed whenever it can be, nobody dies of a quiet one', () => {
    const kinds: readonly CaseKind[] = ['hunter', 'first', 'rain'], all = each(kinds, PARKS, [1, 2]), after = ticks(4)
    for (const { park, c } of all) {
      const e = startEscape(park, c)
      until(e, () => e.tick >= after)
      const [b] = e.beasts.filter(loose), prey = dangerOf(e, b!)?.guests[0], crowded = ringAt(e, b!.at, b!.id).left > 0, to = clearsFirst(e)
      // Nobody is near enough to a quiet one to press it: there is nobody to be sent away.
      if (!to) { expect([b!.wild.nature, crowded]).toEqual(['grazer', false]); continue }
      const { at, beast } = to
      if (prey !== undefined || crowded) expect(beast).toBe(b!.id)
      expect(giveOrder(e, { kind: 'clear', at })).toBe(true)
      if (c.kind === 'first') { if (crowded) expect(at).toEqual(b!.at) } else if (prey !== undefined) expect(isCleared(e, e.guests[prey]!.at)).toBe(true)
      // Pressed again at once it is refused, though the screen shows the next place already; and later it moves somebody who is not on his way.
      const soon = clearsFirst(e)
      if (soon) expect(takes(e, { kind: 'clear', at: soon.at })).toBe(false)
      until(e, () => e.tick >= e.callsAt)
      const next = clearsFirst(e)?.at
      if (next) expect(inRing(e, next)).toBeGreaterThan(0)
    }
    const pressed = (kind: CaseKind): number => mean(each([kind], PARKS, [1, 2]).map(({ park, c }) => resultOf(playEscape(park, c, (e) => { const at = e.tick >= after && e.tick % 5 === 0 ? clearsFirst(e)?.at : null; return at ? [{ kind: 'clear', at }] : [] }))), killed)
    const nobody = (kind: CaseKind): number => mean(played('idle', [kind], PARKS, [1, 2]), killed)
    expect([pressed('first'), nobody('first') > 0.4]).toEqual([0, true])
    expect(pressed('hunter')).toBeLessThan(nobody('hunter'))
  })
  // "Clear the guests around Archie" stood over the button, and it cleared round Nell; a click on Archie then sent the guards away from her (d113 of the fifteen jobs, 2026-12-29).
  it('is round the animal he has just clicked, else round the one that attacks first, and only there does the screen name it', () => {
    let two = 0
    for (const { park, c } of each(['two', 'pair'], PARKS, [1, 2])) {
      const e = startEscape(park, c)
      until(e, () => e.tick >= ticks(4))
      const out = e.beasts.filter(loose), first = [...out].sort((p, q) => (dangerOf(e, p)?.seconds ?? 999) - (dangerOf(e, q)?.seconds ?? 999))[0]!
      const by = (id: number): boolean => { const b = e.beasts[id]!, who = dangerOf(e, b)?.guests[0]; return who !== undefined && b.wild.nature !== 'grazer' }
      if (by(first.id)) expect(clearsFirst(e)!.beast).toBe(first.id)
      for (const b of out) if (by(b.id)) { two++; const to = clearsFirst(e, b.id)!; expect(to.beast).toBe(b.id); expect(far(to.at, e.guests[dangerOf(e, b)!.guests[0]!]!.at)).toBeLessThan(CLEAR.metres) }
    }
    expect(two).toBeGreaterThan(3)
  })
  it('is one place at a time, and none twice', () => {
    const { park, c } = each(['hunter'], LATE, [1])[0]!, e = startEscape(park, c)
    expect(giveOrder(e, { kind: 'clear', at: e.crowd })).toBe(true)
    const other = e.guests.find((g) => far(g.at, e.crowd) > CLEAR.metres)!
    expect(takes(e, { kind: 'clear', at: other.at })).toBe(false)
    until(e, () => e.tick >= e.callsAt)
    expect(takes(e, { kind: 'clear', at: other.at })).toBe(true)
    expect(takes(e, { kind: 'clear', at: e.crowd })).toBe(false)
  })
})

describe('a quiet one', () => {
  it('bolts when it is pressed, and walks home behind the keepers with no dart where its part is cleared', () => {
    const idle = played('idle', ['first'], PARKS, [1, 2, 3])
    expect(mean(idle, killed)).toBeGreaterThan(0.4)
    let led = 0, n = 0
    for (const { park, c } of each(['first'], PARKS, [1, 2, 3])) {
      const r = resultOf(playEscape(park, c, (e) => (e.tick >= ticks(4) && e.tick % 10 === 0 && loose(e.beasts[0]!) ? [{ kind: 'clear', at: e.beasts[0]!.at }] : [])))
      n++
      if (r.killed === 0 && r.animals[0]!.led) led++
      expect(r.team).toBe(-1)
    }
    expect(led / n).toBeGreaterThan(0.8)
  })
  it('is waited for by the keepers while people stand round it', () => {
    const { park, c } = each(['first'], LATE, [1])[0]!, e = startEscape(park, c), b = e.beasts[0]!, keepers = e.units.find((u) => u.kind === 'keepers')!
    until(e, () => keepers.mode === 'stand' || b.mood !== 'quiet', 40)
    if (b.mood === 'quiet') expect(far(keepers.at, b.at)).toBeGreaterThan(KEEPERS.feedM - 6)
  })
})

// The great evening on the page, 2026-12-27: a tyrannosaur that had just woken stood under a red 0.0, and the screen's edge was red, with nobody within three hundred metres.
it('never says that it has him in a moment while it is far off', () => {
  for (const kind of ['hunter', 'pair', 'large'] as const) for (const park of PARKS) for (const seed of [1, 2]) {
    const c = caseOf(park, kind, seed)
    if (!c) continue
    const e = startEscape(park, c)
    for (let i = 0; i < 400; i++) {
      stepEscape(e)
      for (const b of e.beasts) { const d = dangerOf(e, b); if (d?.kind === 'has' && d.seconds < 1) expect(Math.hypot(e.guests[b.prey]!.at.x - b.at.x, e.guests[b.prey]!.at.y - b.at.y)).toBeLessThan(30) }
    }
  }
}, 60_000)

describe('a runner', () => {
  it('is gone if nobody stops it, and is stopped by what one does', () => {
    const idle = played('idle', ['runner'], PARKS, [1, 2])
    expect(idle.every((r) => r.killed === 0)).toBe(true)
    expect(idle.filter((r) => r.animals[0]!.fate === 'gone').length).toBeGreaterThan(idle.length * 0.8)
    const good = played('good', ['runner'], PARKS, [1, 2])
    expect(good.filter((r) => r.animals[0]!.fate === 'gone').length).toBeLessThan(good.length * 0.7)
  })
})

// Seed 109's second pen, 2026-12-22: with the first it shuts the gate and the paths off behind a ridge, so what gets out of it can come to nobody. The escape had no people to begin with, and the page stopped.
it('never opens a pen from which no way leads to the people, however restless what is in it', () => {
  let park: FbPark = { ...newFbPark(109), cashM: 100 }
  for (const action of [{ species: 'gallimimus', corner: 330, turn: 'south' }, { species: 'stegosaurus', corner: 457, turn: 'west' }] as const) {
    const out = act(park, { type: 'pen', fence: 'wire', ...action })
    if (out.ok) park = out.park
  }
  const shutIn = park.pens.find((p) => p.corner === 457)!
  expect(shutIn).toBeDefined()
  for (const met of [[], ['first']] as CaseKind[][]) {
    const run = Object.assign(startRun({ seed: 1, endsAt: null, park: { ...park, round: 1 } }), { met, lastOver: -1e6, unrest: new Map([[shutIn.id, 5]]) }), c = caseNow(run)
    expect(c?.pens ?? []).not.toContain(shutIn.id)
    if (c) expect(() => startEscape(park, c)).not.toThrow()
  }
  for (const kind of ORDER) expect(caseOf(park, kind, 1)?.pens ?? []).not.toContain(shutIn.id)
})
