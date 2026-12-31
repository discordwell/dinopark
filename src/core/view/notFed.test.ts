/**
 * jobs-4, 2026-12-30 (a 24 to 31): "Not fed: build a keeper yard." put a tunnel in the hand; laid to the gold square behind the pen it cost $3.3M, and the animal was as hungry as before, with the same
 * line on its card. What the line says is what the press gives, and that feeds it. Counted over many more by tools/areas/fed.ts.
 */
import { describe, expect, it } from 'vitest'
import { BUILDING_SIDE, DIG, FB_BUILDING, FB_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { TURNS, cellOf, penById, penEnds, squareCells, type FbPark } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import type { Run } from '../running/state.ts'
import { richOf } from './bestTurn.ts'
import { heldThere } from './fbView.ts'
import { layPlan, tunnelFor } from './layWay.ts'
import type { Cure } from './fedSays.ts'
import { penSays } from './runView.ts'
import { PEN_SAYS } from './runWords.ts'
import { yardToFeed } from './yardSpot.ts'

const fed = (park: FbPark, pen: number): boolean => reading(park).pens.find((p) => p.pen.id === pen)!.kept
/** The zoo with one more pen, over a staff path, for every place looked at where that one goes hungry. */
function hungry(run: Run): { readonly park: FbPark; readonly pen: number }[] {
  const rich = richOf(run.park), out: { park: FbPark; pen: number }[] = []
  for (const species of ['stegosaurus', 'dilophosaurus'] as const) for (let x = 0; x < 30; x += 2) for (let y = 0; y < 20; y += 2) for (const turn of TURNS) {
    const t = act(rich, { type: 'pen', species, corner: cellOf(x, y), turn, fence: 'wire', way: 'back' })
    if (t.ok && !fed(t.park, rich.nextId)) out.push({ park: t.park, pen: rich.nextId })
  }
  return out
}

describe('the line on the card of an animal that goes hungry', () => {
  const zoos = ([[2, 'careful', 7], [8, 'follower', 7]] as const).map(([seed, who, days]) => playRunning(seed, who, { days }).run)

  it('names what feeds it, and that does feed it', () => {
    const said: Partial<Record<Cure, number>> = {}
    for (const run of zoos) for (const { park, pen } of hungry(run)) {
      const { cure, text } = penSays({ ...run, park }, pen)!.fed
      if (!cure) continue
      said[cure] = (said[cure] ?? 0) + 1
      expect(text).toMatch({ tunnel: /Lay a tunnel, \$[\d.]+M\.$/, yard: /build a keeper yard\.$|Build another\.$/, animal: /Add an animal\.$/, move: /Move it\.$/ }[cure])
      if (cure === 'tunnel') { const { out } = tunnelFor(park, pen)!; expect(out.ok && fed(out.park, pen), text).toBe(true) }
      if (cure === 'yard') { const at = yardToFeed(park, pen)!, { preview } = heldThere(richOf(park), { kind: 'part', part: { type: 'building', kind: 'yard' } }, at.corner, at.turn); expect(preview.ok && fed(preview.after, pen), text).toBe(true) }
    }
    expect(said.tunnel).toBeGreaterThan(3)
    expect(said.yard).toBeGreaterThan(3)
  }, 120_000)

  it('names a tunnel wherever one would do, for none that does costs as much as a yard', () => {
    expect(DIG.squareM * (Math.max(...Object.values(FB_SPECIES).map((s) => s.reach)) + 1)).toBeLessThan(FB_BUILDING.yard.priceM)
  })

  it('a tunnel pointed at the gate of a hungry one goes on to its pen', () => {
    let n = 0
    for (const run of zoos) for (const { park, pen } of hungry(run)) {
      if (penSays({ ...run, park }, pen)!.fed.cure !== 'tunnel') continue
      const { out } = layPlan(park, 'tunnel', [penEnds(penById(park, pen)!).back])!
      expect(out.ok && fed(out.park, pen)).toBe(true)
      n++
    }
    expect(n).toBeGreaterThan(3)
  }, 120_000)

  it('promises nothing where there is no ground for a yard that would feed it', () => {
    const [run] = zoos, { park, pen } = hungry(run!).find(({ park: p, pen: id }) => penSays({ ...run!, park: p }, id)!.fed.cure === 'yard')!
    // Ground staked out for something else on every square a yard could stand on.
    const full: FbPark = { ...park, terrain: park.terrain.map((t, c) => (park.kind[c] === 0 && t === 'open' ? 'forest' : t)) }
    expect(squareCells(yardToFeed(park, pen)!.corner, BUILDING_SIDE)).toHaveLength(BUILDING_SIDE ** 2)
    expect(penSays({ ...run!, park: { ...full, kind: full.kind.slice() } }, pen)!.fed).toEqual({ is: false, text: PEN_SAYS.shutIn, cure: 'move' })
  }, 60_000)
})
