/** day-3, 2026-12-25 (D75): his second coaster swallowed two statues, one of them with his own words on its plate; he read of it on the List a month later. */
import { describe, expect, it } from 'vitest'
import { playRunning } from '../running/play.ts'
import { settled } from '../running/rounds.ts'
import { parkShape } from '../keep/parkShape.ts'
import { TODAY } from '../keep/shape.ts'
import { cutBy } from '../view/cutSays.ts'
import { act, type Action } from './actions.ts'
import { packingOf } from './packing.ts'
import { stationSpots } from './lineAct.ts'
import { KIND, N, W, squareCells, type FbPark } from './park.ts'
import { castIs, cornerSpot, refusedAt } from './pieces.ts'
import { firstWith } from '../testing/isleWith.ts'
import { areaAct, landIsle } from '../areas/acts.ts'
import { zooLeft } from '../areas/zoo.ts'

const PLATE = 'He only wanted a ride'
const does = (park: FbPark, action: Action): FbPark => { const out = act(park, action); if (!out.ok) throw new Error(`${action.type}: ${out.refusal.code}`); return out.park }
// The builder has built over one of his own already.
const places = (park: FbPark): readonly number[] => Array.from({ length: N }, (_, c) => c).filter((c) => c % W < W - 6 && act(park, { type: 'pen', species: 'gallimimus', corner: c, turn: 'south', fence: 'wire' }).ok)
const bare = firstWith(5, (n): FbPark | null => { const { crated: _, ...park } = settled(playRunning(n, 'careful', { days: 9, leaves: true, lines: 'good', coasters: 'good' }).run), rich = { ...park, cashM: 400 }; return places(rich).length > 2 ? rich : null })
/** The zoo with a statue that has a plate on it, on ground a pen could take. */
const [pen] = bare.pens, spare = places(bare)
const corner = spare[Math.floor(spare.length / 2)]!, spot = cornerSpot(corner + 1 + W)
const zoo = ((): FbPark => {
  const set = does(bare, { type: 'decor', take: [], put: [{ kind: 'statue', spot, turn: 'south', look: 1, ink: 0, of: pen!.id }] })
  return does(set, { type: 'plate', id: set.decor!.at(-1)!.id, text: PLATE })
})()
const statue = zoo.decor!.at(-1)!, over: Action = { type: 'pen', species: 'gallimimus', corner, turn: 'south', fence: 'wire' }

describe('a statue something is built over', () => {
  it('is said by name before the click, goes into a crate as it is, and stands again for nothing', () => {
    const out = act(zoo, over)
    if (!out.ok) throw new Error(out.refusal.code)
    expect(cutBy(zoo, out.park, out.laid)!.crated).toContain(`The statue of ${pen!.name} (“${PLATE}”) goes into a crate`)
    expect(out.park.crated).toEqual([statue])
    expect(out.park.decor!.some((p) => p.id === statue.id)).toBe(false)
    expect(parkShape.read(JSON.parse(JSON.stringify(parkShape.write(out.park))), TODAY).crated).toEqual([statue])
    const free = Array.from({ length: N }, (_, c) => cornerSpot(c)).find((s) => !refusedAt(out.park, { kind: 'statue', spot: s, turn: 'east' }))!
    const again = act(out.park, { type: 'decor', take: [], put: [{ kind: 'statue', spot: free, turn: 'east', look: 0, ink: 0, crate: statue.id }] })
    if (!again.ok) throw new Error(again.refusal.code)
    expect(again.priceM).toBe(0)
    expect(again.park.decor!.at(-1)).toEqual({ ...statue, spot: free, turn: 'east' })
    expect(again.park.crated).toBeUndefined()
    // And into its crate again, not sold, where the click was a mistake.
    expect(does(again.park, { type: 'decor', put: [], take: [statue.id], crate: true })).toMatchObject({ cashM: out.park.cashM, crated: [{ id: statue.id, plate: PLATE }] })
  })

  it('stands where it stood once the ride over it is taken back', () => {
    const spots = stationSpots(bare).map((s) => s.post).filter((p) => squareCells(p.corner, 2)!.every((c) => bare.kind[c] === KIND.free)), apart = (p: number, q: number): number => Math.hypot((p % W) - (q % W), Math.floor(p / W) - Math.floor(q / W))
    const [a, b] = spots.flatMap((s) => spots.filter((t) => apart(s.corner, t.corner) > 4 && apart(s.corner, t.corner) < 8).map((t) => [s, t] as const)).find((posts) => act(bare, { type: 'line', do: 'lay', id: null, posts, ring: false }).ok)!
    const with_ = does(bare, { type: 'decor', take: [], put: [{ kind: 'statue', spot: cornerSpot(a.corner), turn: 'south', look: 1, ink: 0, of: pen!.id }] })
    const laid = does(with_, { type: 'line', do: 'lay', id: null, posts: [a, b], ring: false })
    expect(laid.crated).toHaveLength(1)
    const back = does(laid, { type: 'line', do: 'back' })
    expect(back.decor).toEqual(with_.decor)
    expect(back.crated).toBeUndefined()
    expect(back.cashM).toBeCloseTo(with_.cashM, 9)
  })

  it('goes along with its animal, plate and all', () => {
    const crated = does(zoo, over), { casts } = packingOf(crated).animals.find((a) => a.pen === pen!.id)!
    expect(castIs(pen!, casts.at(-1)!)).toMatchObject({ look: 1, plate: PLATE })
  })

  it('stands on the island with his words on it (day-4, D243: BIG KEV\'s gold one had lost them)', () => {
    const isle = landIsle(3, zooLeft(zoo, 400)), crate = isle.crates.find((c) => c.name === pen!.name)!
    const at = Array.from({ length: N }, (_, c) => c).find((c) => areaAct(isle, { do: 'uncrate', area: 'landing', crate: crate.key, corner: c, turn: 'south' }).ok)!, out = areaAct(isle, { do: 'uncrate', area: 'landing', crate: crate.key, corner: at, turn: 'south' })
    if (!out.ok) throw new Error(out.refusal.code)
    const site = out.isle.areas[0]!.site, his = site.pens.find((p) => p.name === pen!.name)!, words: (string | undefined)[] = []
    let now = site
    for (let i = 0; i < his.casts!.length; i++) {
      const free = Array.from({ length: N }, (_, c) => cornerSpot(c)).find((s) => !refusedAt(now, { kind: 'statue', spot: s, turn: 'south' }))!
      now = does(now, { type: 'decor', take: [], put: [{ kind: 'statue', spot: free, turn: 'south', look: 0, ink: 0, of: his.id }] })
      words.push(now.decor!.at(-1)!.plate)
    }
    expect(words).toContain(PLATE)
  })
})
