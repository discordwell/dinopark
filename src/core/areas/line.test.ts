/** The gondola over an area (R288, R310): the zoo's own line on the island's ground, with the cabins that came over in the crate. */
import { beforeAll, describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import type { Action } from '../frontback/actions.ts'
import { postAt, spanOf } from '../frontback/line.ts'
import { lineFault, postCells, stationSpots } from '../frontback/lineAct.ts'
import { TURNS, cellOf, squareCells, type LinePost } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { goodLine } from '../running/lineBuilders.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { cutArea, nightPark } from './night.ts'
import { readIsle } from './reading.ts'
import { startIsle, tickIsle, walkOf } from './run.ts'
import { lent } from './site.ts'
import { areaOf, type Isle } from './state.ts'

const CRATE = { name: 'The Domino', named: true as const, ink: { cabins: 'mint', towers: 'gold', lamps: 'red' } as const, tune: 'calypso' as const, cabin: 'chair' as const, cabins: 5, best: 4.2 }
const done = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`); return { ...out.isle, cashM: 900 } }
/** The first place where it can stand and is fed and seen. */
function pen(isle: Isle, species: SpeciesId): Isle {
  for (let y = 4; y < 18; y++) for (let x = 8; x < 27; x++) for (const turn of TURNS) {
    const act: AreaAct = { do: 'site', area: 'landing', action: { type: 'pen', species, corner: cellOf(x, y), turn, fence: 'wire' } }, t = tryAct(isle, act)
    if (t.ok && t.after.areas[0]!.site.pens.at(-1)!.stars === 3) return done(isle, act)
  }
  throw new Error(`no place for ${species}`)
}
/** A resort where the cable between two stations hangs, on ground that takes one. */
function standsUnder(isle: Isle, a: LinePost, b: LinePost): AreaAct | null {
  const p = postAt(a), q = postAt(b), x = Math.floor((p.x + q.x) / 2) - 1, y = Math.floor((p.y + q.y) / 2) - 1
  for (const turn of TURNS) {
    const act: AreaAct = { do: 'resort', area: 'landing', corner: cellOf(x, y), turn }
    const cells = squareCells(cellOf(x, y), 3) ?? []
    if ([a, b].every((s) => !postCells(s).some((c) => cells.includes(c))) && areaAct(isle, act).ok) return act
  }
  return null
}
const site = (action: Action): AreaAct => ({ do: 'site', area: 'landing', action })

describe('a gondola over an area', () => {
  let isle: Isle, line: Extract<Action, { type: 'line'; do: 'lay' }>, hung: Isle
  beforeAll(() => {
    isle = { ...landIsle(1, { cashM: 900, crates: [], gondola: CRATE }), cashM: 900 }
    for (const s of ['stegosaurus', 'gallimimus', 'triceratops', 'dilophosaurus'] as const) isle = pen(isle, s)
    line = goodLine(lent(isle.areas[0]!), createRng(5), 40) as typeof line
    const { set: _open, ...laid } = line
    hung = done(isle, site(laid as Action))
  })

  it('hangs the cabins from the crate, which is empty once it is open', () => {
    const [l] = areaOf(hung, 'landing')!.site.lines!
    expect(l).toMatchObject({ name: 'The Domino', cabin: 'chair', ink: CRATE.ink, tune: 'calypso' })
    expect(l!.open).toBeFalsy()
    expect(hung.gondola).toEqual(CRATE)
    const open = done(hung, site({ type: 'line', do: 'set', id: l!.id, set: { open: true } }))
    expect(open.gondola).toBeUndefined()
    // Nothing the site was lent with is kept with it.
    expect(areaOf(open, 'landing')!.site).not.toHaveProperty('about')
  })

  it('is ridden and paid for as the day runs, and draws people as an animal does', () => {
    const open = done(hung, site({ type: 'line', do: 'set', id: hung.areas[0]!.site.lines![0]!.id, set: { open: true } }))
    const [before, after] = [hung, open].map((i) => readIsle(i).areas[0]!)
    expect(after!.lines[0]!.guests).toBeGreaterThan(1)
    expect(after!.wanted).toBeGreaterThan(before!.wanted + 1)
    const r = startIsle({ ...open, guests: 20 })
    let rode = 0
    for (let i = 0; i < DAY_TICKS * 1.5; i++) { tickIsle(r); rode = Math.max(rode, walkOf(r, 'landing')!.parties.filter((p) => p.doing === 'ride').length) }
    expect(rode).toBeGreaterThan(0)
    expect(walkOf(r, 'landing')!.past.at(-1)?.pens.get(open.areas[0]!.site.lines![0]!.id)?.earnedM ?? 0).toBeGreaterThan(0)
  })

  it('hangs over no night: its stations and pylons are open ground there, as in the zoo', () => {
    const { site: built } = areaOf(hung, 'landing')!, stood = [...built.owner].flatMap((o, c) => (o === built.lines![0]!.id ? [c] : []))
    expect(stood.length).toBeGreaterThan(0)
    const dark = nightPark(areaOf(hung, 'landing')!)
    expect(dark.lines).toBeUndefined()
    // What the night stands of its own may stand there.
    expect(stood.filter((c) => dark.owner[c] === built.lines![0]!.id || dark.kind[c] === built.kind[c])).toEqual([])
    expect(cutArea(hung, 'landing')).not.toBeNull()
  })

  it('passes over no hotel and no runway, and no resort goes up under it', () => {
    const { tall } = lent(isle.areas[0]!).about!
    for (const c of squareCells(cellOf(4, 5), 3)!) expect(tall.has(c)).toBe(true)
    expect(tall.has(cellOf(0, 8))).toBe(true)
    // Lines over open ground, and a resort where each one's cable hangs: whose path does not take the ground, the cable does.
    const bare = { ...landIsle(1, { cashM: 900, crates: [] }), cashM: 900 }, ground = lent(bare.areas[0]!), codes = new Set<string>()
    const spots = stationSpots(ground).filter((s) => s.wayM < 2)
    for (let i = 0; i < spots.length && !codes.has('under-line'); i += 7) for (let k = i + 1; k < spots.length && !codes.has('under-line'); k += 5) {
      const [a, b] = [spots[i]!.post, spots[k]!.post], house = spanOf(a, b) > 5 && !lineFault(ground, [a, b], false) ? standsUnder(bare, a, b) : null
      const lined = house && areaAct(bare, site({ type: 'line', do: 'lay', id: null, posts: [a, b], ring: false }))
      const out = lined?.ok ? areaAct({ ...lined.isle, cashM: 900 }, house!) : null
      if (out) codes.add(out.ok ? 'stands' : out.refusal.code)
    }
    expect(codes).toContain('under-line')
    expect(codes).not.toContain('stands')
  })
})
