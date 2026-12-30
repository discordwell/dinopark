/**
 * "Staff areas in view: move the pen." and every place Rosie could go to lost $0.6M a month (e 61 to 83 of the fourth jobs, 2026-12-30): the staff path she looks at is two others', and a tunnel to each
 * takes it away.
 */
import { beforeAll, expect, it } from 'vitest'
import { tryAct } from '../areas/acts.ts'
import { playIsle } from '../areas/play.ts'
import { readIsle } from '../areas/reading.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { TUNNELS } from '../data/frontBack.ts'
import { worksSays } from '../view/runView.ts'
import { reading } from './hand.ts'
import { screenKind } from './screen.ts'
import { tunnelsHide } from './serves.ts'

let isle: Isle
beforeAll(() => { isle = playIsle(7, landingZoo(7), 'squares', 11, { keepers: 'back' }).isle }, 240_000)

it('names the tunnels that clear Hugo’s view with their price, and they do, for that price, and leave nobody hungry', () => {
  const zone = 'hatchery1@2,6', { site } = areaOf(isle, zone)!, hugo = site.pens.find((p) => p.name === 'Hugo')!, dug = tunnelsHide(site, hugo.id)!
  expect(reading(site).pens.find((p) => p.pen.id === hugo.id)!.lack).toBe('eye')
  expect(screenKind(site, hugo.id)).toBeNull()
  expect(dug.ids.length).toBeGreaterThan(1)
  expect(worksSays(site, hugo.id, 50)).toMatchObject({ text: `Staff areas in view: lay ${dug.ids.length} tunnels, $${dug.priceM.toFixed(1)}M.`, digs: { affordable: true } })
  expect(worksSays(site, hugo.id, 1).digs!.affordable).toBe(false)
  let then = isle, paidM = 0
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
  const { site } = areaOf(isle, 'hatchery1@2,6')!, hugo = site.pens.find((p) => p.name === 'Hugo')!
  expect(tunnelsHide(site, hugo.id)).not.toBeNull()
  TUNNELS.offered = false
  try { expect(tunnelsHide(site, hugo.id)).toBeNull() } finally { TUNNELS.offered = true }
})
