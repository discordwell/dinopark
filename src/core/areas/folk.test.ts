/** People with something of their own to do on the island (13 "People"): three on all of it, and what he built for one is his from the zoo on, and in a kept game. */
import { beforeAll, describe, expect, it } from 'vitest'
import { FOLK_WANTS } from '../data/folk.ts'
import { SCENERY } from '../data/scenery.ts'
import type { FbPark } from '../frontback/park.ts'
import { hasCome, refusedAt } from '../frontback/pieces.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { areaAct } from './acts.ts'
import { askedOn, folkOnIsle, withAsked } from './folk.ts'
import { withoutZone } from './landActs.ts'
import { playIsle } from './play.ts'
import { startIsle } from './run.ts'
import type { Area, Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

let isle: Isle
beforeAll(() => { isle = { ...playIsle(5, landingZoo(5), 'squares', 8, { breeds: 'none' }).isle, cashM: 100 } }, 120_000)
/** The island with a telescope in one of its areas. */
function withTelescope(on: Isle, area: Area): Isle {
  const spot = Array.from({ length: 80 * 120 }, (_, s) => s).find((s) => refusedAt(area.site, { kind: 'telescope', spot: s, turn: 'south' }) === null)!
  const out = areaAct(on, { do: 'site', area: area.id, action: { type: 'decor', take: [], put: [{ kind: 'telescope', spot, turn: 'south', look: 0, ink: 4 }] } })
  if (!out.ok) throw new Error('refused')
  return out.isle
}

describe('on the island', () => {
  it('three are about at the most on all of it, each in an area of his', () => {
    for (let day = 0; day < 30; day++) {
      const out = folkOnIsle({ ...isle, day })
      expect(out.length).toBeLessThanOrEqual(3)
      expect(out.length).toBeGreaterThan(0)
      for (const o of out) {
        // Nor on the sand of a riding loop.
        const a = isle.areas.find((x) => x.id === o.on)!, cell = Math.floor(o.at.z / 24) * 30 + Math.floor(o.at.x / 24)
        expect(a.ride?.includes(cell) ?? false).toBe(false)
      }
    }
  })
  it('what he builds for one is paid once, is in the tray of every area from then on, and stays there when that land is sold', () => {
    const area = isle.areas.at(-1)!, has = withTelescope(isle, area), other = has.areas[0]!
    expect(has.cashM).toBeCloseTo(isle.cashM - SCENERY.telescope.priceM, 6)
    expect(askedOn(isle)).toEqual([])
    const tray = (i: Isle, site: FbPark): boolean => hasCome(withAsked(i, site), 'telescope')
    expect(tray(isle, other.site)).toBe(false)
    expect(tray(has, other.site)).toBe(true)
    expect(tray(withoutZone(has, area.id), other.site)).toBe(true)
    for (let day = 0; day < 40; day++) for (const o of folkOnIsle({ ...has, day })) if (FOLK_WANTS[o.who] === 'telescope') expect([o.on, o.piece?.kind]).toEqual([area.id, 'telescope'])
  })
  it('it stands there again in a game that was kept', () => {
    const area = isle.areas.at(-1)!, has = withTelescope(isle, area)
    const back = openIsle(encodeIsle({ run: startIsle(withoutZone(has, 'nowhere' as never)) }, 0))!.run.isle
    expect(back.areas.at(-1)!.site.decor!.at(-1)).toEqual(has.areas.at(-1)!.site.decor!.at(-1))
    expect(back.asked).toEqual(['telescope'])
    expect(askedOn(back)).toEqual(['telescope'])
  })
  it('comes along from the zoo', () => {
    const landed = playIsle(5, { ...landingZoo(5), asked: ['bandstand'] }, 'squares', 0, { breeds: 'none' }).isle
    expect(askedOn(landed)).toEqual(['bandstand'])
  })
})
