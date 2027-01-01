/** What lies one square further on for a resort in the hand (D309), and where a statue would stand in for one of two (D317). day-6: "resort set one square off and 'Looks out on nothing' though the label had said Ghost at the wide zoom". */
import { describe, expect, it } from 'vitest'
import { RESORT } from '../data/areas.ts'
import { INK_COMES } from '../data/scenery.ts'
import { TURNS, xOf, yOf, type Turn } from '../frontback/park.ts'
import { SH, SW } from '../frontback/pieces.ts'
import { areaAct } from './acts.ts'
import { fitCorners } from './fits.ts'
import { squaresUnder, standing, standsInOn, statueFor } from './parties.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import type { Isle } from './state.ts'
import { firstWith, untilSeen } from '../testing/isleWith.ts'
import { windowOver } from './windowOver.ts'
import { landingZoo } from './zoo.ts'

const played = new Map<number, Isle>()
const isleOf = (n: number): Isle => { if (!played.has(n)) played.set(n, { ...playIsle(n, landingZoo(n), 'sensible', 12).isle, cashM: 900 }); return played.get(n)! }

describe('a resort in the hand', () => {
  it('has beside it what the hand says it has, once it is set down there', () => {
    let found = 0
    untilSeen(8, (n) => {
      const isle = isleOf(n)
      for (const area of isle.areas) {
        const at = new Map(TURNS.map((t) => [t, new Set(fitCorners(area, { resort: true }, t))])), fits = (c: number, t: Turn): boolean => at.get(t)!.has(c)
        for (const turn of TURNS) for (const corner of at.get(turn)!) {
          const over = windowOver(area, { corner, turn }, [turn], fits)
          if (!over || found > 30) continue
          expect(Math.max(Math.abs(xOf(over.corner) - xOf(corner)), Math.abs(yOf(over.corner) - yOf(corner)))).toBe(1)
          const here = areaAct(isle, { do: 'resort', area: area.id, corner, turn }), there = areaAct(isle, { do: 'resort', area: area.id, corner: over.corner, turn: over.turn })
          if (!here.ok || !there.ok) continue
          const seen = (i: Isle): readonly string[] => readIsle(i).areas.find((a) => a.area.id === area.id)!.resorts.at(-1)!.views.filter((v) => v !== 'voice')
          found++
          expect(seen(there.isle).length, `${area.id} ${corner} ${turn}`).toBeGreaterThan(seen(here.isle).length)
          expect(seen(there.isle).length === RESORT.viewsMost || over.views.every((v) => seen(there.isle).includes(v))).toBe(true)
        }
      }
    }, () => found > 5, 'six places of a hotel with more to see one square on')
  }, 300_000)
})

describe('a statue in the hand for one of two', () => {
  it('counts on the ground that is lit for it, and beside it not', () => {
    const { isle, area, a, b, p, ground } = firstWith(8, (n) => {
      const isle = isleOf(n), area = isle.areas.find((x) => x.site.pens.filter((q) => q.who !== undefined).length > 2), [a, b] = area?.site.pens.filter((q) => q.who !== undefined) ?? []
      if (!area || !a || !b) return null
      const p = { who: [a.who!, b.who!], how: 'rail' as const }, ground = new Set(standsInOn(isle, p, a.who!, area))
      return ground.size > 0 ? { isle, area, a, b, p, ground } : null
    }, 24, 'two animals of one zone with ground where a statue would stand in for one of them')
    expect(standing(isle, b.who!)!.area.id).toBe(area.id)
    let on = 0, off = 0
    for (let spot = 0; spot < SW * SH; spot += 3) {
      const out = areaAct(isle, { do: 'site', area: area.id, action: { type: 'decor', take: [], put: [{ kind: 'statue', spot, turn: 'south', look: 0, ink: INK_COMES.statue ?? 0, of: a.id }] } })
      if (!out.ok) continue
      // By its middle, which is where it is counted; one on the line between two squares stands on both (day-7, D359).
      const lit = squaresUnder({ kind: 'statue', spot, turn: 'south' }).some((c) => ground.has(c)), does = statueFor(out.isle, p)
      if (lit && does) on++
      if (!lit) { off++; expect(does && !statueFor(isle, p), `spot ${spot}`).toBe(false) }
    }
    expect(on).toBeGreaterThan(0)
    expect(off).toBeGreaterThan(0)
    // Nobody asked for one of somebody else.
    expect(standsInOn(isle, p, 99_999, area)).toEqual([])
  }, 300_000)
})
