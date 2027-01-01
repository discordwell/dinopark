/**
 * Whose fault a death was. The owner, 2026-12-27: "The game will punish you harshly if you *could* have saved somebody but didn't, because
 * you didn't want to kill your dinosaur. If somebody dies unaviodably the game is lenient, if you can't get there fast enough it's moderate".
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { FAULT } from '../data/breaks.ts'
import { ticks } from '../data/control.ts'
import type { FbPark } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import { firstWith } from '../testing/isleWith.ts'
import { commander } from './commanders.ts'
import { playEscape, startEscape, stepEscape } from './escape.ts'
import { DEATH_SAYS } from '../view/controlWords.ts'
import { deathLines } from '../view/deathLines.ts'
import { drops, faultOf, soonest } from './fault.ts'
import type { Escape } from './state.ts'

let park: FbPark, pen: number
beforeAll(() => {
  park = playRunning(3, 'optimiser', { days: 8, answers: 'closed' }).run.park
  pen = park.pens.find((p) => p.species === 'velociraptor' || p.species === 'dilophosaurus')!.id
}, 60_000)
const out = (seed = 1): Escape => startEscape(park, { kind: 'hunter', pens: [pen], rain: false, seed })

describe('whose fault a death was', () => {
  it('is his, hard, once a team has had the animal in reach of a live round for long enough: with darts, or with nothing ordered', () => {
    const e = out(), b = e.beasts[0]!, u = e.units.find((x) => x.kind === 'team')!
    e.tick = ticks(40)
    const had = ticks(drops(b.wild))
    b.sighted.set(u.id, Array.from({ length: had - 1 }, (_, i) => e.tick - i))
    expect(faultOf(e, b).fault).toBe('moderate')
    b.sighted.get(u.id)!.push(e.tick - had)
    expect(faultOf(e, b)).toMatchObject({ fault: 'hard', team: u.building })
    expect(faultOf(e, b).darts).toBeUndefined()
    u.used = true
    expect(faultOf(e, b).darts).toBe(true)
    // What was longer ago than that does not count.
    b.sighted.set(u.id, Array.from({ length: 100 }, (_, i) => e.tick - ticks(FAULT.looksBack) - 1 - i))
    expect(faultOf(e, b).fault).toBe('moderate')
  })

  it('is little only for whoever died before a well-placed station could have dropped it, whether he has one or none', () => {
    const e = out(), b = e.beasts[0]!, first = ticks(soonest(b.wild))
    e.tick = first - 1
    expect(faultOf(e, b).fault).toBe('little')
    e.tick = first
    expect(faultOf(e, b).fault).toBe('moderate')
    // With no station at all the hour is the same: building none is no excuse.
    const bare = startEscape({ ...park, buildings: park.buildings.filter((x) => x.kind !== 'station') }, e.case)
    bare.tick = first
    expect(faultOf(bare, bare.beasts[0]!).fault).toBe('moderate')
  })

  it('is seen by the rules as it happens: men beside it who fire nothing have it in reach', () => {
    const e = out(), b = e.beasts[0]!, u = e.units.find((x) => x.kind === 'team')!
    for (let i = 0; i < ticks(6); i++) { u.mode = 'stand'; u.at = { x: b.at.x + 12, y: b.at.y }; u.aim = null; stepEscape(e) }
    expect(b.sighted.get(u.id)?.length ?? 0).toBeGreaterThan(0)
  })

  it('is told of every death in a break left to itself, and some of them are nobody’s', () => {
    // The first park whose guests stand so near that pen that one is dead before any station's men could be there. By its number (3) it had one such death in 24 breaks, and none once the days laid its ways otherwise (2026-12-30).
    const faults = firstWith(8, (n) => {
      const { park: its } = playRunning(n, 'optimiser', { days: 8, answers: 'closed' }).run, hunter = its.pens.find((p) => p.species === 'velociraptor' || p.species === 'dilophosaurus')
      if (hunter === undefined) return null
      const all = Array.from({ length: 8 }, (_, seed) => playEscape(its, { kind: 'hunter', pens: [hunter.id], rain: false, seed }, commander('idle'))).flatMap((e) => { expect(e.deaths).toHaveLength(e.killed); return e.deaths.map((d) => d.fault) })
      return all.includes('little') && all.length > 8 ? all : null
    }, 120, 'a hunter whose breaks kill somebody before any guards could be there')
    // Whoever dies later in the same breaks is not nobody's.
    expect(faults).toContain('moderate')
  }, 600_000)

  it('and the bill\'s lines, as they are read, add up to the number of the dead over them ("4 DEAD" over three lines of one each, 2026-12-29)', () => {
    let several = 0
    for (let seed = 0; seed < 12; seed++) {
      const e = playEscape(park, { kind: 'hunter', pens: [pen], rain: false, seed }, commander('idle')), lines = deathLines(e.deaths, () => 'Hugo', () => 'Guards')
      expect(lines.reduce((n, l) => n + Number(/killed (a|\d+) guests?\b/.exec(l.text)![1]!.replace('a', '1')), 0)).toBe(e.killed)
      expect(new Set(lines.map((l) => l.text)).size).toBe(lines.length)
      if (lines.some((l) => l.n > 1)) several++
    }
    expect(several).toBeGreaterThan(0)
    expect(DEATH_SAYS({ pen, fault: 'moderate', metres: 200 }, 'Hugo', '', 2)).toMatch(/^Hugo killed 2 guests\. Nearest guards: \d+ squares away\.$/)
  }, 60_000)
})
