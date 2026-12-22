/**
 * The control screen's rules (R248 to R250): an escape is the same every time from the same orders, it ends by itself in
 * its time whatever is done, nobody is put where they cannot stand or where an animal has them before a hand can move,
 * and orders matter. The balance itself is tools/play/control.ts's to measure; the bounds here are wide.
 */
import { describe, expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { parkAtRound } from '../frontback/play.ts'
import type { FbPark } from '../frontback/park.ts'
import { LASTS } from '../data/control.ts'
import { ORDER, caseFrom, caseOf, nextCase } from './cases.ts'
import { commander, type Bent, type CommanderName } from './commanders.ts'
import { giveOrder, playEscape, startEscape, stepEscape, takes } from './escape.ts'
import { stopFor } from './crew.ts'
import { GROUND, clear, far, footing, lengthOf, middleOf, squareAt, wayTo } from './ground.ts'
import { resultOf, type EscapeResult } from './result.ts'
import { about, type CaseKind } from './state.ts'

const LATE = REFERENCE_PARK_NAMES.map((n) => referencePark(n).park)
/** A zoo with its first keepers, and one a round on. */
const YOUNG = [3, 16].flatMap((seed) => [2, 3].map((round) => parkAtRound(seed, 'follower', round)))
const PARKS = [...YOUNG, ...LATE]

const each = (kinds: readonly CaseKind[], parks: readonly FbPark[], seeds: readonly number[]) =>
  kinds.flatMap((kind) => parks.flatMap((park) => seeds.flatMap((seed) => { const c = caseOf(park, kind, seed); return c ? [{ park, c }] : [] })))
const played = (who: CommanderName, kinds: readonly CaseKind[], parks: readonly FbPark[], seeds: readonly number[], bent: Bent = {}): EscapeResult[] =>
  each(kinds, parks, seeds).map(({ park, c }) => resultOf(playEscape(park, c, commander(who, bent))))
const mean = (rs: readonly EscapeResult[], f: (r: EscapeResult) => number): number => rs.reduce((n, r) => n + f(r), 0) / rs.length

describe('a small escape', () => {
  it('is the same from the same orders', () => {
    for (const { park, c } of each(['first', 'pair', 'rain', 'two'], LATE.slice(0, 2), [11])) {
      const once = playEscape(park, c, commander('good'))
      const again = playEscape(park, c, once.orders)
      expect(resultOf(again)).toEqual(resultOf(once))
      expect(again.beasts.map((b) => b.at)).toEqual(once.beasts.map((b) => b.at))
    }
  })

  it('is over by itself when nobody touches anything, and never runs past its time', () => {
    for (const r of played('idle', ORDER, PARKS, [5])) expect(r.seconds).toBeLessThanOrEqual(LASTS.most + 2)
  })

  it('begins with time to move a hand: no guest near what hunts, everyone on ground they can stand on', () => {
    for (const { park, c } of each(ORDER, PARKS, [5, 6])) {
      const e = startEscape(park, c)
      for (const g of e.guests) {
        expect([GROUND.open, GROUND.road, GROUND.trees]).toContain(e.ground.kind[squareAt(g.at)])
        for (const b of e.beasts) if (b.wild.nature === 'hunter' || b.wild.nature === 'tyrant') expect(far(g.at, b.at), `${c.kind}: a guest by ${b.name}`).toBeGreaterThan(55)
      }
      // Six seconds in, with nobody at the screen, nobody has been hurt.
      for (let i = 0; i < 60; i++) stepEscape(e)
      expect(e.guestsHurt).toBe(0)
    }
  })

  it('keeps animals and people out of walls, fences and buildings', () => {
    for (const { park, c } of each(['hunter', 'pair', 'large', 'runner'], LATE, [3])) {
      const e = startEscape(park, c)
      const orders = commander('first-timer')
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

  it('never leaves a hunter standing about while there are people (a hiding place kept as where it was going held it for a minute)', () => {
    for (const { park, c } of each(['hunter', 'pair'], LATE, [7919])) {
      const e = startEscape(park, c)
      const orders = commander('good')
      const from = new Map(e.beasts.map((b) => [b.id, { at: b.at, tick: 0 }]))
      while (!e.over) {
        for (const o of orders(e)) giveOrder(e, o)
        stepEscape(e)
        for (const b of e.beasts) {
          const was = from.get(b.id)!
          const waits = b.fate !== null || ['asleep', 'follow', 'in', 'wake', 'show'].includes(b.mood) || !e.guests.some(about)
          if (waits || far(was.at, b.at) > 4) from.set(b.id, { at: b.at, tick: e.tick })
          else expect(e.tick - was.tick, `${b.name} ${b.mood}`).toBeLessThan(120)
        }
      }
    }
  })

  it('answers whoever is at the screen: far fewer are hurt than when nobody is', () => {
    for (const kind of ['hunter', 'pair', 'rain'] as const) {
      const nobody = played('idle', [kind], LATE, [1, 2]), first = played('first-timer', [kind], LATE, [1, 2])
      expect(mean(first, (r) => r.hurt), kind).toBeLessThan(mean(nobody, (r) => r.hurt) * 0.6)
    }
  })

  it('makes rounds quicker and dearer than darts', () => {
    const darts = played('first-timer', ['hunter'], LATE, [1, 2, 3]), rounds = played('first-timer', ['hunter'], LATE, [1, 2, 3], { arms: 'lethal' })
    expect(mean(rounds, (r) => r.seconds)).toBeLessThan(mean(darts, (r) => r.seconds) * 0.75)
    expect(mean(rounds, (r) => r.billM)).toBeGreaterThan(mean(darts, (r) => r.billM) + 1)
    expect(rounds.some((r) => r.animals[0]!.fate === 'dead')).toBe(true)
  })

  it('drives a team to the near side of what it is sent to (exposed: a wood by the crowd was reached round half the park)', () => {
    const { park, c } = each(['two'], [LATE[2]!], [LATE[2]!.mapSeed * 31 + 10 + LATE[2]!.breakouts.length])[0]!
    const e = startEscape(park, c)
    for (const u of e.units.filter((x) => x.kind === 'team')) for (let y = 150; y < 420; y += 30) for (let x = 60; x < 480; x += 30) {
      const spot = { x, y }
      if (e.ground.kind[squareAt(spot)] !== GROUND.trees) continue
      const stop = stopFor(e.ground, u.at, spot)
      const seconds = (s: { x: number; y: number }): number => lengthOf(u.at, wayTo(e.ground, 'truck', u.at, s)) / 24 + lengthOf(s, wayTo(e.ground, 'foot', s, spot)) / 5.2
      expect(seconds(stop)).toBeLessThanOrEqual(seconds(footing(e.ground, 'truck', spot)) + 0.5)
    }
  })

  it('lets men lying in a wood shoot out of it (they lay in one, the animal in the open before them, and never fired)', () => {
    let tried = 0, fired = 0
    for (const { park, c } of each(['hunter'], LATE, [3])) {
      const ground = startEscape(park, c).ground
      let here = 0
      for (let k = 0; k < ground.kind.length && here < 6; k++) {
        const men = middleOf(k), open = { x: men.x + 26, y: men.y }
        // Trees thicker than a look goes through, all of them the men's own wood; then open ground, in a dart's reach.
        const line = [6, 12, 18, 24].map((m) => ground.kind[squareAt({ x: men.x + m, y: men.y })])
        if (ground.kind[k] !== GROUND.trees || line[0] !== GROUND.trees || line[1] !== GROUND.trees || line.slice(2).some((g) => g !== GROUND.open) || clear(ground, men, open)) continue
        here++
        const e = startEscape(park, c)
        const u = e.units.find((o) => o.kind === 'team')!, b = e.beasts[0]!
        Object.assign(u, { at: men, mode: 'stand', covered: true, readyAt: 0 })
        tried++
        for (let i = 0; i < 12; i++) {
          b.at = open
          stepEscape(e)
          if (e.events.some((h) => h.kind === 'shot')) { fired++; break }
        }
      }
    }
    expect(tried).toBeGreaterThan(3)
    expect(fired).toBe(tried)
  })

  it('never kills a large animal', () => {
    for (const r of played('first-timer', ['first', 'large'], PARKS, [1, 2], { arms: 'lethal' })) for (const a of r.animals) expect(a.fate).not.toBe('dead')
  })

  it('keeps the helicopter on its pad in the rain', () => {
    const { park, c } = each(['rain'], LATE, [1])[0]!
    const e = startEscape(park, c)
    const heli = e.units.find((u) => u.kind === 'helicopter')!
    expect(takes(e, { kind: 'send', unit: heli.id, aim: { beast: 0 } })).toBe(false)
  })
})

describe('which escape comes next', () => {
  it('is the asked pen\'s own when a day\'s dice named one, and its result is that pen\'s (the running zoo waits for it)', () => {
    for (const park of PARKS) for (const pen of park.pens) for (const past of [0, 1, 2, 3, 4]) {
      const p = { ...park, breakouts: Array.from({ length: past }, () => ({ day: 1, round: 1, pen: pen.id, team: -1, rounds: 'stun' as const, steps: 0, billM: 0 })) }
      const c = caseFrom(p, pen.id)
      expect(c.pens[0]).toBe(pen.id)
      expect(resultOf(startEscape(p, c)).pen).toBe(pen.id)
    }
  })


  it('is a quiet one first, then each kind the park has the animals for, and none twice before all have come', () => {
    for (const park of PARKS) {
      const kinds: CaseKind[] = []
      let p: FbPark = { ...park, breakouts: [] }
      for (let i = 0; i < 7; i++) {
        const c = nextCase(p)!
        kinds.push(c.kind)
        p = { ...p, breakouts: [...p.breakouts, { day: p.day, round: p.round, pen: c.pens[0]!, team: -1, rounds: 'stun', steps: 0, billM: 0 }] }
      }
      expect(kinds[0]).toBe('first')
      const kindsHere = ORDER.filter((k) => caseOf(park, k, 1) !== null)
      expect(new Set(kinds.slice(0, kindsHere.length)).size).toBe(kindsHere.length)
    }
  })
})
