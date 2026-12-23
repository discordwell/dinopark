// For whatever is in hand, on every area of scripted islands: is there a best place, or one thing to move, and how long does the looking take (R330)?
//   node tools/areas/places.ts [seeds 1-6] [days 14] [--list]
//   A row a seed; --list names each thing with neither.
import type { SpeciesId } from '../../src/contract/park.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import { areaAct } from '../../src/core/areas/acts.ts'
import { findPlace, type Found, type InHand } from '../../src/core/areas/places.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), [a, b] = (args[0] ?? '1-6').split('-').map(Number) as [number, number?], days = Number(args[1] ?? 14)
const handOf = (s: SpeciesId): InHand => ({ part: { pen: s }, ignore: -1, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'pen', species: s, corner, turn, fence: 'wire' } }) })
const house = (kind: 'yard' | 'station'): InHand => ({ part: { building: true }, ignore: -1, kind, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'building', kind, corner, turn } }) })
const RESORT: InHand = { part: { resort: true }, ignore: -1, act: (area, corner, turn) => ({ do: 'resort', area, corner, turn }) }
const pct = (n: number, of: number): string => `${Math.round((100 * n) / Math.max(1, of))}%`
console.log('seed\tareas\tthings\ta place\tone thing\tneither\tof those: moved, a yard, crated\tms in the middle, at most, one step at most\tproposals that do not hold')
for (let seed = a; seed <= (b ?? a); seed++) {
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { breeds: 'goal' }), took: number[] = []
  let place = 0, one = 0, none = 0, longest = 0, wrong = 0
  const by = { move: 0, yard: 0, crate: 0 }
  for (const area of isle.areas) for (const [name, hand] of [...(Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => [s, handOf(s)] as const), ['yard', house('yard')] as const, ['station', house('station')] as const, ['resort', RESORT] as const]) {
    const from = performance.now(), steps = findPlace(isle, area.id, hand)
    let found: Found
    for (let last = from; ;) { const s = steps.next(), now = performance.now(); longest = Math.max(longest, now - last); last = now; if (s.done) { found = s.value; break } }
    took.push(performance.now() - from)
    const pen = 'pen' in hand.part
    if (found.best && (!pen || found.best.way.fed > 0)) place++
    else if (found.makes) {
      one++
      by[found.makes.what]++
      // Done as it is said, on a rich island: the first click, then the thing in hand where it says.
      const first = areaAct({ ...isle, cashM: 1e6 }, found.makes.act), then = first.ok ? areaAct({ ...first.isle, cashM: 1e6 }, hand.act(area.id, found.makes.then.corner, found.makes.then.turn)) : first
      const fed = then.ok && pen ? readIsle(then.isle).areas.find((x) => x.area.id === area.id)!.site.pens.at(-1)!.kept : then.ok
      if (!fed) wrong++
    } else { none++; if (process.argv.includes('--list')) console.log(`  ${seed} ${area.id} ${name}: ${found.best ? 'fits, and nobody feeds it' : 'fits nowhere'}, ${area.site.pens.length} pens; ${found.elsewhere ? `it has a place in ${found.elsewhere.area}${found.elsewhere.ours ? '' : ', for sale'}` : 'nowhere else either'}`) }
  }
  took.sort((x, y) => x - y)
  const n = place + one + none
  console.log([seed, isle.areas.length, n, `${place} ${pct(place, n)}`, `${one} ${pct(one, n)}`, `${none} ${pct(none, n)}`, `${by.move}, ${by.yard}, ${by.crate}`, `${took[took.length >> 1]!.toFixed(0)}, ${took.at(-1)!.toFixed(0)}, ${longest.toFixed(0)}`, wrong].join('\t'))
}
