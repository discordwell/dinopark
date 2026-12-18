import { describe, expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { ANIMAL_NAMES, FB_SPECIES, LAY, NAME_MAX, ROUNDS, SECTIONS } from '../data/frontBack.ts'
import { REGULATION } from '../data/regulation.ts'
import { ROSTER } from '../data/risk.ts'
import { act, type Action } from './actions.ts'
import { N, cellOf, newFbPark, type FbPark } from './park.ts'
import { playGame } from './play.ts'
import { advice, advise } from './players.ts'
import { cutOf } from './cut.ts'
import { LACKS, NEED_KINDS, REFUSAL_CODES, gateSigns, hand, handMoving, palette, partId, topBar } from './view.ts'

const flat = (): Terrain[] => Array.from({ length: N }, () => 'open' as Terrain)
const park = (round = 0): FbPark => ({ ...newFbPark(1, flat()), round, cashM: 500 })
const ok = (p: FbPark, a: Action): FbPark => {
  const out = act(p, a)
  if (!out.ok) throw new Error(`refused ${JSON.stringify(out.refusal)}`)
  return out.park
}

describe('the gate sign', () => {
  it('shows the animal, its default name, its stars and the one thing it lacks', () => {
    const p = ok(park(1), { type: 'pen', species: 'gallimimus', corner: cellOf(2, 3), turn: 'south', fence: 'wire' })
    const [sign] = gateSigns(p)
    expect(sign).toMatchObject({ species: 'gallimimus', stars: 1, lack: 'bowl' })
    expect(ANIMAL_NAMES).toContain(sign!.name)
  })

  it('names every pen differently by default, and takes a new name up to the sign\'s eight characters', () => {
    let p = park(0)
    for (const x of [1, 5, 9]) p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(x, 12), turn: 'south', fence: 'wire' })
    const names = gateSigns(p).map((s) => s.name)
    expect(new Set(names).size).toBe(names.length)
    const id = gateSigns(p)[0]!.pen
    expect(gateSigns(ok(p, { type: 'rename', id, name: 'Bluebell' }))[0]!.name).toBe('Bluebell')
    const long = act(p, { type: 'rename', id, name: 'Bartholomew' })
    expect(long.ok ? null : long.refusal).toEqual({ code: 'name' })
  })

  it('has default names that fit the sign and say nothing of the night', () => {
    const night = new Set(ROSTER)
    for (const name of ANIMAL_NAMES) {
      expect(name.length).toBeLessThanOrEqual(NAME_MAX)
      expect(night.has(name)).toBe(false)
    }
  })
})

describe('the hand', () => {
  it('shows the path it lays, its price, the stars and the change in guests before the click', () => {
    const p = park(0)
    const h = hand(p, { type: 'pen', species: 'stegosaurus', fence: 'wire' }, cellOf(4, 11), 'south')
    expect(h.ok).toBe(true)
    if (!h.ok) return
    expect(h.priceM).toBeCloseTo(FB_SPECIES.stegosaurus.priceM + h.laid.path.length * LAY.path.open)
    expect(h.stars).toBe(1)
    expect(h.guestsDelta).toBe(Math.round(FB_SPECIES.stegosaurus.crowd * 0.4))
  })

  it('names the reason as a value when the click cannot go there', () => {
    const p = park(0)
    const h = hand(p, { type: 'pen', species: 'gallimimus', fence: 'wire' }, cellOf(3, 16), 'south')
    expect(h.ok).toBe(false)
    if (!h.ok) expect(REFUSAL_CODES).toContain(h.refusal.code)
  })

  it('shows what a move would cost and do', () => {
    const p = ok(park(0), { type: 'pen', species: 'gallimimus', corner: cellOf(4, 10), turn: 'south', fence: 'wire' })
    const h = handMoving(p, gateSigns(p)[0]!.pen, cellOf(9, 10), 'south')
    expect(h.ok).toBe(true)
    if (!h.ok) return
    expect(h.priceM).toBeCloseTo(1 + h.laid.path.length * LAY.path.open)
    expect(h.guestsDelta).toBe(0)
  })

  it('lists every part with a stable id, locked until its round', () => {
    const entries = palette(park(0))
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length)
    expect(entries.find((e) => e.id === 'pen.tyrannosaurus.wire')).toMatchObject({ ready: false, round: 4 })
    expect(entries.find((e) => e.id === 'pen.gallimimus.wire')).toMatchObject({ ready: true })
    expect(partId({ type: 'building', kind: 'yard' })).toBe('building.yard')
  })
})

describe('the top bar', () => {
  it('reads who wants how many guests by which day, and the number so far', () => {
    const p = ok(park(0), { type: 'pen', species: 'gallimimus', corner: cellOf(4, 12), turn: 'south', fence: 'wire' })
    expect(topBar(p)).toMatchObject({
      round: 0, partyId: 'founders', demand: ROUNDS[0]!.guests, guests: 48, counted: 48, day: 0, deadline: ROUNDS[0]!.days, breaches: [],
    })
  })

  it('counts nothing while the Act is breached, and names the sections', () => {
    const p = ok(park(3), { type: 'pen', species: 'gallimimus', corner: cellOf(4, 12), turn: 'south', fence: 'wire' })
    const bar = topBar(p)
    expect(bar.counted).toBe(0)
    expect(bar.breaches).toContain('s7')
    expect(SECTIONS.s7.text).toBe(REGULATION.sentence)
  })
})

describe('every value the screen draws has a name to look up', () => {
  it('the advisor and the signs only ever produce listed values', () => {
    for (const seed of [1, 2, 3]) {
      playGame(seed, 'follower', (p) => {
        expect(NEED_KINDS).toContain(advise(p).kind)
        for (const s of gateSigns(p)) if (s.lack) expect(LACKS).toContain(s.lack)
      })
    }
  })
})

describe('the park at the cut', () => {
  it('gives the generator every path, lane, spot, yard, station and door as plain data', () => {
    const g = playGame(2, 'optimiser')
    const cut = cutOf(g.park)
    expect(JSON.parse(JSON.stringify(cut))).toEqual(cut)
    expect(cut.path[0]).toBe(cut.visitorCenterDoor)
    expect(cut.lane).toContain(cut.labDoor)
    const path = new Set(cut.path), lane = new Set(cut.lane)
    for (const p of cut.pens) {
      if (p.stars >= 1) expect(path.has(p.front)).toBe(true)
      if (p.kept) expect(lane.has(p.back)).toBe(true)
    }
    expect(cut.buildings.some((b) => b.kind === 'station')).toBe(true)
  })

  it('gives each pen what it has and lacks: seen, kept, hungry', () => {
    for (const seed of [2, 3]) {
      const cut = cutOf(playGame(seed, 'follower').park)
      for (const p of cut.pens) {
        expect(p.stars >= 1, `${seed} ${p.name}`).toBe(p.seen)
        expect(p.stars >= 2, `${seed} ${p.name}`).toBe(p.kept)
        if (p.kept) expect(p.hungry).toBe(false)
      }
    }
    // A pen no lane reaches is hungry, seen or not.
    const p = ok(park(1), { type: 'pen', species: 'gallimimus', corner: cellOf(2, 3), turn: 'south', fence: 'wire' })
    expect(cutOf(p).pens[0]).toMatchObject({ seen: true, kept: false, hungry: true })
  })

  it('puts the player in the lab until a control room stands, then in the first control room', () => {
    let p = park(3)
    expect(cutOf(p).buildings.filter((b) => b.occupied).map((b) => b.kind)).toEqual(['lab'])
    p = ok(p, { type: 'building', kind: 'control', corner: cellOf(4, 10), turn: 'south' })
    p = ok(p, { type: 'building', kind: 'control', corner: cellOf(10, 10), turn: 'south' })
    const occupied = cutOf(p).buildings.filter((b) => b.occupied)
    expect(occupied.map((b) => [b.kind, b.cells[0]])).toEqual([['control', cellOf(4, 10)]])
  })

  it('carries the run\'s breakouts with their answers, and the bridges', () => {
    const g = playGame(1, 'follower')
    const cut = cutOf(g.park)
    const sounded = g.days.flatMap((d) => d.breakouts.map((b) => ({ ...b, day: d.day })))
    expect(sounded.length).toBeGreaterThan(0)
    expect(cut.breakouts.map(({ round: _r, ...b }) => b)).toEqual(sounded)
    expect(cut.demand).toBe(ROUNDS[cut.round]!.guests)
    const ways = new Set([...cut.path, ...cut.lane])
    for (const c of cut.bridges) expect(ways.has(c) && cut.terrain[c] === 'water').toBe(true)
  })
})

describe('the advisor', () => {
  it('never names an animal the cash cannot place, path and all (found by playing: the follower idled on it)', () => {
    // The cheapest animal, the gallimimus, is $6M before its path: at $5.9M nothing can be placed.
    const p: FbPark = { ...park(0), cashM: 5.9 }
    expect(advise(p)).toEqual({ kind: 'save', species: expect.any(String) })
    const rich: FbPark = { ...park(0), cashM: 6.6 }
    expect(advise(rich)).toEqual({ kind: 'animal', species: 'gallimimus' })
    // And whatever it names, the click it holds for it goes through within the cash.
    for (const seed of [1, 3]) {
      playGame(seed, 'follower', (before) => {
        const a = advice(before)
        if (a.need.kind !== 'animal') return
        const out = act(before, a.click!)
        expect(out.ok && out.priceM <= before.cashM + 1e-9).toBe(true)
      })
    }
  })
})
