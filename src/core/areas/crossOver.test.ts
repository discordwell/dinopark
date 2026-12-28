/** R449, "Side by side": zones that touch share an arch, and guests walk over by it, see what they came for there, and go home the way they came; each is counted and pays once. */
import { describe, expect, it } from 'vitest'
import { areaSpec, type HeartId } from '../data/areas.ts'
import { SQUARE_CELLS, squareAt } from '../data/squares.ts'
import { KIND, TURNS, W, isPath, xOf, yOf } from '../frontback/park.ts'
import { cameOver } from '../running/cameOver.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import type { Party } from '../running/state.ts'
import { blockOf } from '../squares/zones.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { boundFor } from './crossOver.ts'
import { crossingsOn } from './crossings.ts'
import { isBare } from './landActs.ts'
import { MANY_ISLES } from '../testing/manyOfAKind.ts'
import { startIsle, tickIsle, walkOf } from './run.ts'
import { LENT_M } from './site.ts'
import { areaOf, zonesOn, type Isle } from './state.ts'
import { touch } from '../squares/zones.ts'

const does = (isle: Isle, a: AreaAct): Isle => { const out = areaAct(isle, a); if (!out.ok) throw new Error(`${JSON.stringify(a)}: ${JSON.stringify(out.refusal)}`); return out.isle }
const bare = { ...landIsle(4, { cashM: 0, crates: [] }), cashM: LENT_M }

/** A pen for so many in a zone, where most would come for it. */
function pens(isle: Isle, id: HeartId, n: number): Isle {
  let now = isle
  for (const species of (['gallimimus', 'dilophosaurus', 'velociraptor', 'stegosaurus'] as const).slice(0, n)) {
    let best: { readonly act: AreaAct; readonly wanted: number } | null = null
    for (let c = 0; c < W * 20; c += 3) for (const turn of TURNS) {
      const act: AreaAct = { do: 'site', area: id, action: { type: 'pen', species, corner: c, turn, fence: 'electric' } }, t = tryAct(now, act)
      if (t.ok && (best === null || t.wanted > best.wanted)) best = { act, wanted: t.wanted }
    }
    if (best) now = does(now, best.act)
  }
  return now
}

describe('zones that touch', () => {
  it('are joined by a walk and an arch as they are bought, and by one only', () => {
    for (const isle of MANY_ISLES) {
      const zones = zonesOn(isle), all = crossingsOn(isle)
      for (const [i, a] of zones.entries()) for (const b of zones.slice(i + 1)) {
        const arches = all.filter((c) => (c.a.id === a.id && c.b.id === b.id) || (c.a.id === b.id && c.b.id === a.id))
        expect(arches.length, `${a.id} and ${b.id}, island ${isle.seed}`).toBe(touch(a.squares, b.squares) ? 1 : 0)
      }
      expect(all.length).toBeGreaterThan(0)
      // Side by side on the island: the cells of the two sites lie next to each other.
      for (const c of all) { const [p, q] = [c.a, c.b].map(({ id, cell }) => ({ x: blockOf(id).x * SQUARE_CELLS + xOf(cell), y: blockOf(id).y * SQUARE_CELLS + yOf(cell) })) as [{ x: number; y: number }, { x: number; y: number }]; expect(Math.abs(p.x - q.x) + Math.abs(p.y - q.y)).toBe(1) }
    }
  })

  it('can be sold back square by square, the walk between them with its square', () => {
    const two = does(does(bare, { do: 'zone', use: 'zoo', squares: [squareAt(3, 2), squareAt(4, 2), squareAt(5, 2)] }), { do: 'zone', use: 'zoo', squares: [squareAt(6, 2), squareAt(7, 2), squareAt(8, 2)] })
    const a = two.areas[1]!, b = two.areas[2]!, arch = crossingsOn(two).find((c) => c.a.id === a.id && c.b.id === b.id)!
    expect(arch).toBeDefined()
    for (const [id, end] of [[a.id, squareAt(5, 2)], [b.id, squareAt(6, 2)]] as const) {
      const area = areaOf(two, id)!
      if (!isBare(area, [end])) continue
      const less = does(two, { do: 'lessLand', area: id, squares: [end] }), site = areaOf(less, id)!.site
      expect(crossingsOn(less).some((c) => (c.a.id === a.id && c.b.id === b.id))).toBe(false)
      expect(site.kind.filter((k) => k === KIND.path).length).toBeLessThan(area.site.kind.filter((k) => k === KIND.path).length)
    }
  })
})

describe('three months of two zoos side by side', () => {
  let isle = does(does(bare, { do: 'zone', use: 'zoo', squares: [squareAt(3, 2), squareAt(4, 2)] }), { do: 'zone', use: 'zoo', squares: [squareAt(5, 2), squareAt(6, 2)] })
  const [first, second] = [isle.areas[1]!.id, isle.areas[2]!.id]
  isle = pens(pens(isle, first, 2), second, 3)
  const r = startIsle({ ...isle, guests: 40, cashM: 100 })

  it('has some go over by the arch, in one piece, and come home by it; each is counted once', () => {
    const arch = crossingsOn(isle).find((c) => c.a.id === first && c.b.id === second)!, went = new Set<Party>(), came = new Map<Party, Party>(), home = new Set<Party>()
    let most = 0
    for (let i = 0; i < 3 * MONTH_TICKS - 40; i++) {
      tickIsle(r)
      const [a, b] = [walkOf(r, first)!, walkOf(r, second)!]
      for (const p of a.parties) { if (boundFor(r.walks, p) === second) went.add(p); const was = cameOver(p); if (was && came.has(was.as)) home.add(p) }
      for (const p of b.parties) { const was = cameOver(p); if (was && went.has(was.as) && !came.has(p)) { came.set(p, was.as); expect(p.home).toBe(arch.b.cell); expect(p.size).toBe(was.as.size); expect(was.dx).toBe(areaSpec(first).x - areaSpec(second).x) } }
      most = Math.max(most, b.today.guests)
      expect(a.today.guests).toBeGreaterThanOrEqual(0)
    }
    expect(went.size).toBeGreaterThan(1)
    expect(came.size).toBeGreaterThan(1)
    expect(came.size).toBeLessThanOrEqual(went.size)
    expect(home.size).toBeGreaterThan(0)
    expect(isPath(areaOf(r.isle, first)!.site.kind[arch.a.cell]!)).toBe(true)
    // Nobody comes for more than there are guests on the island.
    expect(most).toBeLessThanOrEqual(r.isle.guests + 3)
  }, 60_000)
})
