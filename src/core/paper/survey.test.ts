/**
 * home/paper-map (R240): what the printed map says is where the player will find it, and it says nothing of the night. The
 * owner, 2026-12-19: "The map is of the park in a pristine state."
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import type { PaperPen, ParkPaper } from '../../contract/paper.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { withoutRides } from '../frontback/rides.ts'
import { nightOf } from '../frontback/night.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { groundOf } from '../land/ground.ts'
import { playRunning } from '../running/play.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { surveyOf, withPaper } from './survey.ts'

const nights = REFERENCE_PARK_NAMES.map((name) => {
  const { park, seed } = referencePark(name)
  const night = withOneNight(atTheDoor(nightOf(park, seed as Seed).act), { built: park })
  return { name, park, night, paper: night.level.paper! }
})

/** Whether `p` lies on a side of the closed line `ring`. */
const onLine = (ring: readonly Vec2[], p: Vec2): boolean =>
  ring.some((a, i) => {
    const b = ring[(i + 1) % ring.length]!
    return p.x >= Math.min(a.x, b.x) - 1e-6 && p.x <= Math.max(a.x, b.x) + 1e-6 && p.z >= Math.min(a.z, b.z) - 1e-6 && p.z <= Math.max(a.z, b.z) + 1e-6
  })
const pensOf = (paper: ParkPaper): readonly PaperPen[] => paper.pens.filter((p) => p.kind === 'pen')

describe.each(nights)('the survey of $name', ({ park, night, paper }) => {
  it('names every pen and open ground as the player did', () => {
    expect(paper.pens.map((p) => [p.id, p.name, p.species])).toEqual([...park.pens, ...park.grounds].map((p) => [p.id, p.name, p.species]))
  })

  it("stands every gate on its own fence, where the night's gate is", () => {
    for (const p of paper.pens) for (const g of p.gates) expect(onLine(p.outline, g.at), `${p.name} ${g.at.x},${g.at.z}`).toBe(true)
    const named = night.level.way!.named.filter((n) => n.kind === 'penGate').map((n) => n.at)
    // The night names those that still stand; the paper has every one that was built.
    expect(pensOf(paper).flatMap((p) => p.gates.map((g) => g.at))).toEqual(expect.arrayContaining(named))
  })

  it('shows every hatch the night has', () => {
    const hatches = night.level.rooms!.flatMap((r) => r.hatches)
    expect(hatches.length).toBeGreaterThan(0)
    expect(paper.pens.filter((p) => p.hatch !== null).map((p) => [p.id, p.hatch])).toEqual(expect.arrayContaining(hatches.map((h) => [h.pen, h.at])))
  })

  it('prints a bank where the ground stands over a crouched head, and nowhere else', () => {
    const land = night.level.land!
    const g = groundOf(land)
    const inside = (p: Vec2): boolean => paper.ground.banks.reduce((odd, ring) => odd !== ring.reduce((o, a, i) => {
      const b = ring[(i + 1) % ring.length]!
      return a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x ? !o : o
    }, false), false)
    let [right, all, banks] = [0, 0, 0]
    for (let j = 3; j < g.rows; j += 7) for (let i = 3; i < g.cols; i += 7) {
      const k = j * g.cols + i
      const high = g.out[k]! >= 0 && g.top[k]! >= 1.1
      all++
      if (high) banks++
      if (high === inside({ x: land.bounds.min.x + i, z: land.bounds.min.z + j })) right++
    }
    expect(banks / all).toBeGreaterThan(0.05)
    expect(right / all).toBeGreaterThan(0.96)
  })

  it('is the same whatever the night has loose, broken or waiting', () => {
    const calm = { ...night, level: { ...night.level, animals: night.level.animals.map((a) => ({ ...a, state: 'held' as const })), packs: [], relays: [] } }
    expect(withPaper(calm, park).level.paper).toEqual(paper)
  })

  it('changes nothing of the night but the map', () => {
    const bare = { ...night, level: { ...night.level, paper: undefined } }
    expect({ ...withPaper(bare, park).level, paper: undefined }).toEqual(bare.level)
  })
})

describe('a park with a gondola in it', () => {
  const zoo = playRunning(5, 'careful', { days: 9, leaves: true, lines: 'good' }).run.park
  const night = withOneNight(atTheDoor(nightOf(zoo, 5 as Seed).act), { built: withoutRides(zoo) }), { rides, ...rest } = night.level.paper!

  it('has it on its map as part of the park: its name, its colours and its posts, where they stand at night', () => {
    expect(rides!.map((r) => [r.name, r.ink])).toEqual(zoo.lines!.map((l) => [l.name, l.ink]))
    const stands = night.level.own!.lines!
    rides!.forEach((r, i) => {
      expect(r.posts.filter((p) => p.station).map((p) => p.at)).toEqual(stands[i]!.stations.map((s) => s.at))
      expect(r.posts.filter((p) => !p.station).map((p) => p.at)).toEqual(stands[i]!.masts.map((m) => m.at))
    })
  })

  it('and nothing else on the sheet is changed by it', () => {
    const { own: _own, ...park } = night.park
    expect(surveyOf({ ...night.level, own: undefined }, park, withoutRides(zoo))).toEqual(rest)
  })
})
