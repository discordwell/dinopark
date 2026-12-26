/**
 * The control screen's rules (R248 to R250): an escape is the same every time from the same orders, it ends by itself in
 * its time whatever is done, nobody is put where they cannot stand or where an animal has them before a hand can move,
 * and orders matter. The balance itself is tools/play/control.ts's to measure; the bounds here are wide.
 */
import { describe, expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { parkAtRound } from '../frontback/play.ts'
import { act } from '../frontback/actions.ts'
import { newFbPark, type FbPark } from '../frontback/park.ts'
import { KEEPERS, LASTS, WILD, ticks } from '../data/control.ts'
import { ORDER, caseOf, nextCase } from './cases.ts'
import { commander, type Bent, type CommanderName } from './commanders.ts'
import { giveOrder, playEscape, startEscape, stepEscape, takes } from './escape.ts'
import { aimsAt, stopFor, wouldFollow } from './crew.ts'
import { GROUND, clear, far, footing, lengthOf, middleOf, squareAt, wayTo } from './ground.ts'
import { resultOf, type EscapeResult } from './result.ts'
import { about, loose, type CaseKind } from './state.ts'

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
  // day-5, 2026-12-26 (D197): "So the gentle way was there all along and nobody had told me."
  it('has the keepers say of one that only eats that it would follow them, and it does', () => {
    let hunts = 0
    const hurt = { keepers: [] as number[], team: [] as number[] }
    for (const { park, c } of each(['first', 'hunter'], YOUNG, [1, 2, 3])) {
      const e = startEscape(park, c), calm = e.beasts.every((b) => b.wild.nature === 'grazer')
      expect(wouldFollow(e) !== null).toBe(calm)
      if (!calm) { hunts++; continue }
      for (const kind of ['keepers', 'team'] as const) {
        const f = startEscape(park, c), unit = f.units.find((u) => u.kind === kind)!
        while (!f.over) { if (f.tick >= ticks(3) && f.tick % ticks(9) === 0 && unit.mode !== 'lead' && loose(f.beasts[0]!)) giveOrder(f, { kind: 'send', unit: unit.id, aim: { beast: 0 } }); stepEscape(f) }
        hurt[kind].push(resultOf(f).hurt)
        if (kind === 'keepers') expect([f.beasts[0]!.fate, f.beasts[0]!.darts]).toEqual(['home', 0])
      }
    }
    expect(hunts).toBeGreaterThan(0)
    expect(hurt.keepers.length).toBeGreaterThan(5)
    // tools: 70 such escapes of young zoos hurt 1.8 people each behind the keepers, 2.8 behind the men with darts.
    const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)
    expect(sum(hurt.keepers)).toBeLessThan(sum(hurt.team))
  })
  it('is the same from the same orders', () => {
    for (const { park, c } of each(['first', 'pair', 'rain', 'two'], LATE.slice(0, 2), [11])) {
      const once = playEscape(park, c, commander('good'))
      const again = playEscape(park, c, once.orders)
      expect(resultOf(again)).toEqual(resultOf(once))
      expect(again.beasts.map((b) => b.at)).toEqual(once.beasts.map((b) => b.at))
    }
  })

  // isle-3, 2026-12-22: "The keepers set out after him, turned round, came back and set out again", and he was out at the gate.
  it("sends the keepers after what runs without their turning back for a cart nobody sees: it is with them", () => {
    let back = 0, chased = 0
    for (const { park, c } of each(['runner'], PARKS, [1, 2, 3])) {
      const e = startEscape(park, c), keepers = e.units[0]!
      giveOrder(e, { kind: 'send', unit: 0, aim: { beast: 0 } })
      while (!e.over && e.tick < 900) {
        const on = keepers.mode === 'walk' || keepers.mode === 'board', from = keepers.at, goal = e.beasts[0]!.shown
        stepEscape(e)
        if (!on) continue
        chased++
        // A tick on which they went away from it by more than they would round a corner.
        if (keepers.mode === 'board' && far(keepers.at, goal) > far(from, goal) + 0.3) back++
      }
    }
    expect(chased).toBeGreaterThan(100)
    expect(back).toBe(0)
  })

  // zoo-2, steps 1236 to 1246: the lab's car stood by Karen, asleep, at a dart's reach, till she woke.
  it("has the men who are sent to an animal asleep walk up to it and rope it", () => {
    let slept = 0, came = 0
    for (const { park, c } of each(['hunter'], PARKS, [1, 2, 3])) {
      const e = startEscape(park, c), men = e.units.find((u) => u.kind === 'team')
      if (!men) continue
      while (!e.over && e.tick < 1800) {
        const b = e.beasts[0]!
        if (e.tick % 20 === 0 && b.fate === null) giveOrder(e, { kind: 'send', unit: men.id, aim: { beast: b.id } })
        if (b.mood === 'asleep' && b.fate === null) { slept++; break }
        stepEscape(e)
      }
      const b = e.beasts[0]!
      if (b.mood !== 'asleep') continue
      let near = far(men.at, b.at)
      // Nobody else fetches it: whoever would is held where he is, and the men are seen to go to it.
      const others = e.units.filter((u) => u !== men).map((u) => ({ u, at: u.at }))
      while (!e.over && b.mood === 'asleep' && b.fate === null) {
        stepEscape(e)
        for (const { u, at } of others) u.at = at
        near = Math.min(near, far(men.at, b.at))
      }
      if (near < KEEPERS.loadM) came++
    }
    expect(slept).toBeGreaterThan(3)
    expect(came).toBe(slept)
  }, 60_000)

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

  // day-4, 2026-12-26 (D129): he never learned what makes a dart hit, nor why one grew calm and went home. The screen draws the one and says the other from these.
  it('tells before a shot what it will be fired at and how that goes, and gives its reason to each that walks home by itself', () => {
    let shots = 0, homes = 0
    const hits = [0, 0, 0], of = [0, 0, 0]
    for (const { park, c } of each(['hunter', 'runner', 'large'], LATE.slice(0, 4), [1, 2])) {
      const e = startEscape(park, c), play = commander('good')
      const was = new Map(e.beasts.map((b) => [b.id, b.mood]))
      while (!e.over) {
        for (const o of play(e)) giveOrder(e, o)
        stepEscape(e)
        for (const h of e.events) if (h.kind === 'shot') { shots++; of[h.gait]! += 1; if (h.hit) hits[h.gait]! += 1 }
        for (const b of e.beasts) { if (b.mood === 'in' && was.get(b.id) !== 'in') { homes++; expect(b.homeFor, b.name).not.toBeNull() } was.set(b.id, b.mood) }
        for (const u of e.units) { const at = aimsAt(e, u); if (at) { expect(at.chance).toBeGreaterThan(0); expect(at.chance).toBeLessThanOrEqual(1) } }
      }
    }
    expect(shots).toBeGreaterThan(20)
    expect(homes).toBeGreaterThan(0)
    // One that stands is hit more often than one that runs.
    expect(hits[0]! / Math.max(1, of[0]!)).toBeGreaterThan(hits[2]! / Math.max(1, of[2]!))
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
  it('is a quiet one first, then each kind the park has the animals for, and none twice before all have come', () => {
    for (const park of PARKS) {
      const met: CaseKind[] = []
      for (let i = 0; i < 9; i++) met.push(nextCase(park, met, () => 1, i * 77 + 1)!.kind)
      expect(met[0]).toBe('first')
      const here = ORDER.filter((k) => caseOf(park, k, 1) !== null)
      expect(new Set(met.slice(0, here.length)).size).toBe(here.length)
    }
  })

  // The kinds were counted off by how many had come, so a park that got its first hunter met its runner twice (2026-12-22).
  it('is one not met yet when the park has grown since the last', () => {
    const [park] = LATE
    const mine = park!
    const few = { ...mine, pens: mine.pens.filter((p) => WILD[p.species].nature === 'grazer' || WILD[p.species].nature === 'runner') }
    const met: CaseKind[] = []
    while (met.length < 2) met.push(nextCase(few, met, () => 1, met.length)!.kind)
    for (let i = 0; i < 3; i++) met.push(nextCase(mine, met, () => 1, 50 + i)!.kind)
    expect(new Set(met).size).toBe(met.length)
  })

  // Seed 109's second pen, 2026-12-22: with the first it shuts the gate and the paths off behind a ridge, so what gets out of it can come to nobody. The escape had no people to begin with, and the page stopped.
  it('never opens a pen from which no way leads to the people', () => {
    let park: FbPark = { ...newFbPark(109), cashM: 100 }
    for (const action of [{ species: 'gallimimus', corner: 330, turn: 'south' }, { species: 'stegosaurus', corner: 457, turn: 'west' }] as const) {
      const out = act(park, { type: 'pen', fence: 'wire', ...action })
      if (out.ok) park = out.park
    }
    const shutIn = park.pens.find((p) => p.corner === 457)!
    expect(shutIn).toBeDefined()
    for (let s = 0; s < 30; s++) for (const met of [[], ['first'], ['first', 'rain']] as CaseKind[][]) {
      const c = nextCase(park, met, () => 1, s)
      if (!c) continue
      expect(c.pens).not.toContain(shutIn.id)
      expect(() => startEscape(park, c)).not.toThrow()
    }
  })

  // A hunter that had broken through a man and then lay in wait looked up a unit that is none: the page stopped (2026-12-22, one island in ten in an hour).
  it('goes on when a hunter that has run a man over lies in wait for somebody', () => {
    const [{ park, c }] = each(['hunter'], LATE, [3]) as [{ park: FbPark; c: NonNullable<ReturnType<typeof caseOf>> }]
    const e = startEscape(park, c), b = e.beasts[0]!, u = e.units[0]!
    b.mood = 'lurk'
    b.until = 1e9
    b.knows.set(-1 - u.id, { at: b.at, tick: e.tick })
    expect(() => { for (let i = 0; i < 40; i++) stepEscape(e) }).not.toThrow()
  })

  it('leaves a pen of no weight shut, and a zoo of quiet animals has more than one kind', () => {
    const [park] = LATE
    const mine = park!
    const shut = mine.pens[0]!.id
    for (let s = 0; s < 40; s++) expect(nextCase(mine, [], (id) => (id === shut ? 0 : 1), s)!.pens).not.toContain(shut)
    const quiet = { ...mine, pens: mine.pens.filter((p) => WILD[p.species].nature === 'grazer') }
    expect(nextCase(quiet, ['first'], () => 1, 3)!.kind).not.toBe('first')
  })
})
