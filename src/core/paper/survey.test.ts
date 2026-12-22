/**
 * home/paper-map (R240): what the printed map says is where the player will find it, and it says nothing of the night. The
 * owner, 2026-12-19: "The map is of the park in a pristine state."
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import type { PaperPen, ParkPaper } from '../../contract/paper.ts'
import { withWay } from '../breach/mapNight.ts'
import { withRoom } from '../breach/room.ts'
import { nightOf } from '../frontback/night.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { withPaper } from './survey.ts'

const nights = REFERENCE_PARK_NAMES.map((name) => {
  const { park, seed } = referencePark(name)
  const night = withWay(atTheDoor(nightOf(park, seed as Seed).act), 'map')
  return { name, park, night, paper: withPaper(night, 'a', park).level.paper! }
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
    expect(pensOf(paper).map((p) => p.gates[0]!.at)).toEqual(named)
  })

  it('shows a hatch only where the night has one', () => {
    expect(paper.pens.filter((p) => p.hatch !== null)).toEqual([])
    const roomed = withRoom(night)
    const hatches = withPaper(roomed, 'a', park).level.paper!.pens.filter((p) => p.hatch !== null)
    expect(hatches.map((p) => p.hatch)).toEqual(expect.arrayContaining(roomed.level.room!.hatches.map((h) => h.at)))
    expect(hatches).toHaveLength(roomed.level.room!.hatches.length)
  })

  it('is the same whatever the night has loose, broken or waiting', () => {
    const calm = { ...night, level: { ...night.level, animals: night.level.animals.map((a) => ({ ...a, state: 'held' as const })), packs: [], relays: [] } }
    expect(withPaper(calm, 'a', park).level.paper).toEqual(paper)
  })

  it('changes nothing of the night but the map', () => {
    const { paper: _paper, ...level } = withPaper(night, 'a', park).level
    expect(level).toEqual(night.level)
    expect(withPaper(night, undefined, park)).toBe(night)
  })
})
