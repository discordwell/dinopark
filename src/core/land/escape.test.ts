/** What the escape knocked over (place/escape.ts). Outside look at 336, row 11: an ice cart lay on its side at the edge of a keepers' road, half of it over the drop: "one box hangs tilted over a bank". */
import { expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import type { LandThing } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { firstWith } from '../testing/isleWith.ts'

interface Down { readonly level: BreachLevel; readonly t: LandThing }
/** The stands knocked over in an island's zones. */
const knocked = (seed: number): readonly Down[] => {
  const isle = playIsle(seed, landingZoo(seed), 'squares', 20, { desk: 'good' }).isle, j = startJourney(isle)
  return j.areas.flatMap((area, n) => { const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }); return (level.land?.things ?? []).filter((t) => t.asset === 'prop.ices' && t.roll !== undefined).map((t) => ({ level, t })) })
}
// One hung over the river's bank on island 5, and one over the edge of the land on 14 (2027-01-01).
it.each([5, 14])('a stand knocked over has ground under it on every side it reaches, from island %i on', (from) => {
  const down = firstWith(from, (seed): readonly Down[] | null => { const all = knocked(seed); return all.length > 0 ? all : null }, 24, 'a stand that was knocked over')
  for (const { level, t } of down) {
    const reach = assetSpec(t.asset).size[1] * 0.8, foot = groundAt(level, t.at)
    for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8; expect(foot - groundAt(level, { x: t.at.x + Math.cos(a) * reach, z: t.at.z + Math.sin(a) * reach }), `${t.id}, ${k * 22.5} degrees round it`).toBeLessThan(1.6) }
  }
}, 300_000)
