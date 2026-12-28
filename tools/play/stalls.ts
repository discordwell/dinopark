// Who lies in the stall under each stables and by the nest under each breeding zone (R279): one of his own large animals, asleep, or straw.
//   node tools/play/stalls.ts [--seeds=1-12] [--days=14,18,22] [--players=squares,breeder,sensible]
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { kindOf } from '../../src/core/data/areas.ts'
import { SPECIES } from '../../src/core/data/species.ts'

const flag = (n: string, or: string): string => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const [from, to] = flag('seeds', '1-12').split('-').map(Number) as [number, number?]
for (const player of flag('players', 'squares,breeder,sensible').split(',') as IslePlayer[]) {
  const sums = new Map<string, Map<string, number>>()
  for (let seed = from; seed <= (to ?? from); seed++) for (const days of flag('days', '14,18,22').split(',').map(Number)) {
    const { isle } = playIsle(seed, landingZoo(seed), player, days, { breeds: player === 'breeder' ? 'goal' : 'none' })
    for (const a of isle.areas) {
      const kind = kindOf(a.id)
      if (kind !== 'stables' && kind !== 'hatchery') continue
      const cut = cutArea(isle, a.id), large = a.site.pens.filter((p) => SPECIES[p.species].breach.role.kind === 'large').length
      if (!cut) continue
      const { level } = withOneNight(atTheDoor(cut.act)), stall = level.rooms![0]!.hatches.find((x) => x.stall !== undefined)
      const says = stall === undefined ? 'no stall' : stall.hold !== 'kept' ? stall.hold : stall.whose?.out === true ? 'straw: it is out' : large === 0 ? 'straw: he has none here' : `straw, with ${large} here`
      const of = sums.get(kind) ?? new Map<string, number>()
      of.set(says, (of.get(says) ?? 0) + 1)
      sums.set(kind, of)
    }
  }
  for (const [kind, of] of sums) console.log(`${player}, ${kind}: ${[...of].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`).join(', ')}`)
}
