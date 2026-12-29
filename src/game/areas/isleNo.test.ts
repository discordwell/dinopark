/** What is said beside the thing in his hand where it cannot stand: true of that very square, whoever has it and whatever grows there. */
import { describe, expect, it } from 'vitest'
import { areaAct, tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { nextLand } from '../../core/areas/landPlayers.ts'
import { playIsle } from '../../core/areas/play.ts'
import { areaName, zoneOn, type Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { BLOCK } from '../../core/data/squares.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { TURNS, cellOf, type Turn } from '../../core/frontback/park.ts'
import { blockOf, blockSquares, holders } from '../../core/squares/zones.ts'
import { handZone } from './handZone.ts'
import { handNo } from './isleNo.ts'

/** Eleven zones, as the strangers' pictures 62 and 66 had them. */
const ISLE: Isle = (() => {
  let isle = playIsle(1, landingZoo(1), 'squares', 4).isle
  for (let n = 0; n < 7; n++) { isle = { ...isle, cashM: 900 }; const land = nextLand(isle, 'squares'), out = land && areaAct(isle, land.act); if (!out?.ok) break; isle = out.isle }
  return { ...isle, cashM: 900 }
})()

describe('a station in the hand', () => {
  it('says over a plot of his other zone that it is for this one, and "Not your land yet." only where nobody has it (the strangers, 2026-12-29)', () => {
    const has = holders(ISLE.areas.map(zoneOn)), said = new Set<string>()
    for (const area of ISLE.areas) blockSquares(blockOf(area.id)).forEach((plot, i) => {
      const own = zoneOn(area).squares.includes(plot), whose = has.get(plot)
      if (plot < 0 || own) return
      const x = (i % BLOCK.w) * 10 + 4, y = Math.floor(i / BLOCK.w) * 10 + 4, act: AreaAct = { do: 'site', area: area.id, action: { type: 'building', kind: 'station', corner: cellOf(x, y), turn: 'south' } as never }, t = tryAct(ISLE, act)
      if (t.ok || t.refusal.code !== 'parcel-closed') return
      const no = handNo(ISLE, act, t.refusal)
      if (whose === undefined) expect(no).toBe('Not your land yet.')
      else expect(no).toBe(`Must be inside ${areaName(ISLE, area.id).replace(/^The /, 'the ')}.`)
      said.add(whose === undefined ? 'nobody' : 'his')
    })
    expect(said).toEqual(new Set(['nobody', 'his']))
  })

  it('is for the zone he points at (handZone.ts), out of whichever tray it came: it goes down on that very square, or something of that square itself is in the way', () => {
    const has = holders(ISLE.areas.map(zoneOn))
    let down = 0
    for (const area of ISLE.areas) blockSquares(blockOf(area.id)).forEach((plot, i) => {
      const whose = has.get(plot)
      if (plot < 0 || whose === undefined || whose === area.id) return
      const s = areaSpec(area.id), x = (i % BLOCK.w) * 240 + 130, z = Math.floor(i / BLOCK.w) * 240 + 130
      expect(handZone(ISLE, { x: s.x + x, z: s.z + z }, area.id, null)).toEqual({ on: whose, out: false })
      const j = blockSquares(blockOf(whose)).indexOf(plot), at = (n: number): number => cellOf((n % BLOCK.w) * 10 + 5, Math.floor(n / BLOCK.w) * 10 + 5)
      for (const make of [(id: HeartId, corner: number, turn: Turn): AreaAct => ({ do: 'site', area: id, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } }), (id: HeartId, corner: number, turn: Turn): AreaAct => ({ do: 'resort', area: id, corner, turn })]) {
        expect(tryAct(ISLE, make(area.id, at(i), 'south')).ok, 'laid from the zone next door').toBe(false)
        const there = TURNS.map((turn) => tryAct(ISLE, make(whose, at(j), turn)))
        if (there.some((t) => t.ok)) down++
        else for (const t of there) if (!t.ok) expect(['parcel-closed', 'off-site', 'unknown', 'not-yet']).not.toContain(t.refusal.code)
      }
    })
    expect(down).toBeGreaterThan(3)
  })
})

it('a wood is refused as a wood, and not as a slope or water', () => {
  let woods = 0
  for (const area of ISLE.areas) area.site.terrain.forEach((ground, corner) => {
    if (ground !== 'forest' || woods > 40) return
    for (const turn of TURNS) {
      const act: AreaAct = { do: 'resort', area: area.id, corner, turn }, t = tryAct(ISLE, act)
      if (t.ok || !('cell' in t.refusal) || area.site.terrain[t.refusal.cell] !== 'forest' || (t.refusal.code !== 'wood' && t.refusal.code !== 'ground')) continue
      woods++
      expect(handNo(ISLE, act, t.refusal)).toBe('Trees are in the way.')
    }
  })
  expect(woods).toBeGreaterThan(0)
})
