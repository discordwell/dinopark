/**
 * "Staff areas in view: move the pen." and every place Rosie could go to lost $0.6M a month (e 61 to 83 of the fourth jobs, 2026-12-30): the staff path she looks at is two others', and a tunnel to each
 * takes it away.
 */
import { beforeAll, expect, it } from 'vitest'
import { tryAct } from '../areas/acts.ts'
import { playIsle } from '../areas/play.ts'
import { readIsle } from '../areas/reading.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { lent } from '../areas/site.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { TUNNELS } from '../data/frontBack.ts'
import { firstWith } from '../testing/isleWith.ts'
import { worksSays } from '../view/runView.ts'
import { reading } from './hand.ts'
import { penById } from './park.ts'
import { screenKind } from './screen.ts'
import { tunnelsHide } from './serves.ts'

let isle: Isle, zone: HeartId, pen: number
/** An animal whose guests see staff paths that no screen hides, and that more than one tunnel takes away. */
beforeAll(() => {
  ({ isle, zone, pen } = firstWith(7, (n) => {
    const { isle } = playIsle(n, landingZoo(n), 'squares', 11, { keepers: 'back' })
    for (const a of isle.areas) { const site = lent(a, isle.day); for (const p of reading(site).pens) if (p.lack === 'eye' && screenKind(site, p.pen.id) === null && (tunnelsHide(site, p.pen.id)?.ids.length ?? 0) > 1) return { isle, zone: a.id, pen: p.pen.id } }
    return null
  }))
}, 400_000)

it('names the tunnels that clear its view with their price, and they do, for that price, and leave nobody hungry', () => {
  // As his card has it: by the ground as it is lent, where a staff path over the riding trail gives back more (2026-12-31: $4.8M said of the bare site, and $4.35M paid).
  const site = lent(areaOf(isle, zone)!, isle.day), hugo = penById(site, pen)!, dug = tunnelsHide(site, hugo.id)!
  expect(reading(site).pens.find((p) => p.pen.id === hugo.id)!.lack).toBe('eye')
  expect(screenKind(site, hugo.id)).toBeNull()
  expect(dug.ids.length).toBeGreaterThan(1)
  expect(worksSays(site, hugo.id, 50)).toMatchObject({ text: `Staff areas in view: lay ${dug.ids.length} tunnels, $${dug.priceM.toFixed(1)}M.`, digs: { affordable: true } })
  expect(worksSays(site, hugo.id, 1).digs!.affordable).toBe(false)
  // What is in the purse is not asked: which island is found is another with every rule.
  let then = { ...isle, cashM: 1e3 }, paidM = 0
  for (const id of dug.ids) { const t = tryAct(then, { do: 'site', area: zone, action: { type: 'tunnel', id } }); if (!t.ok) throw new Error(t.refusal.code); then = t.isle; paidM += t.priceM }
  expect(paidM).toBeCloseTo(dug.priceM, 6)
  const pens = readIsle(then).areas.find((a) => a.area.id === zone)!.site.pens
  expect(pens.find((p) => p.pen.id === hugo.id)!.stars).toBe(3)
  expect(pens.filter((p) => !p.kept)).toHaveLength(reading(site).pens.filter((p) => !p.kept).length)
})

it('is no advice for one who sees nothing, or looks at a yard, or where no tunnels are to be had', () => {
  for (const { site } of isle.areas) for (const p of reading(site).pens) {
    const dug = tunnelsHide(site, p.pen.id)
    if (p.lack !== 'eye') expect(dug, p.pen.name).toBeNull()
    else if (p.spoiledBy.some((c) => site.buildings.some((b) => b.id === site.owner[c]))) expect(dug, p.pen.name).toBeNull()
  }
  const { site } = areaOf(isle, zone)!, hugo = penById(site, pen)!
  expect(tunnelsHide(site, hugo.id)).not.toBeNull()
  TUNNELS.offered = false
  try { expect(tunnelsHide(site, hugo.id)).toBeNull() } finally { TUNNELS.offered = true }
})
