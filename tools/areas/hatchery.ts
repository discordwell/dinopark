// Three good keepers with the same land and the same money: what each makes of a hatchery, and how alike the three are.
// node tools/areas/hatchery.ts [seeds 1-10] [days 18] [$M 140]
//   alike: of the squares either has built on beyond the heart, the share both have, for the same kind of thing.
import type { SpeciesId } from '../../src/contract/park.ts'
import { HATCHERY } from '../../src/core/data/areas.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { nextPen } from '../../src/core/areas/breeder.ts'
import { broods } from '../../src/core/areas/broods.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf, type Area, type Isle } from '../../src/core/areas/state.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import { KIND, N, TURNS, cellOf } from '../../src/core/frontback/park.ts'
import { createRng } from '../../src/core/rng.ts'
import { drawArea } from './show.ts'

const [a, b] = (process.argv[2] ?? '1-10').split('-').map(Number) as [number, number?]
const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), days = Number(process.argv[3] ?? 18), purseM = Number(process.argv[4] ?? 140)
export const STYLES: Readonly<Record<string, readonly SpeciesId[]>> = {
  gentle: ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus'],
  teeth: ['velociraptor', 'dilophosaurus', 'tyrannosaurus'],
  both: Object.keys(FB_SPECIES) as SpeciesId[],
}
/** What a guest brings a day: a bed and one thing to see. */
const GUEST_M = 0.36
interface Made { readonly area: Area; readonly guests: number; readonly soldM: number; readonly lays: number; readonly spentM: number }
function keep(seed: number, style: string, again = ''): Made {
  let isle: Isle = { ...landIsle(seed, { cashM: 0, crates: [] }), cashM: purseM }
  isle = { ...isle, areas: [...isle.areas, newArea(seed, 'hatchery', 0)] }
  let soldM = 0, left = purseM
  const brood = () => areaOf(isle, 'hatchery')!, read = () => readIsle(isle).areas.find((x) => x.area.id === 'hatchery')!
  const go = (act: AreaAct): boolean => { const out = areaAct({ ...isle, cashM: 1e4 }, act); if (!out.ok || out.priceM > left) return false; left -= out.priceM; isle = { ...out.isle, cashM: 0 }; return true }
  for (let d = 0; d < days * HATCHERY.hours.length; d++) {
    for (let k = 0; k < 2; k++) {
      const rng = createRng(seed).fork(`${style}${again}:${d}:${k}`)
      const grown = brood().brood!.young.find((y) => y.days >= HATCHERY.growDays)
      if (grown) { const was = left; go({ do: 'young', area: 'hatchery', key: grown.key, to: 'sell' }); soldM += left - was }
      const laying = read().brood!.pairs.filter((p) => p.lays).length
      const next = laying < HATCHERY.nests ? nextPen({ ...isle, cashM: left }, brood(), rng, 60, 0, STYLES[style]!) : null
      if (next) go(next.act)
      else if (read().rating < 3) {
        // Guests stay away from hunters behind wire with no station by.
        for (let i = 0; i < 60; i++) if (go({ do: 'site', area: 'hatchery', action: { type: 'building', kind: 'station', corner: cellOf(rng.int(28), rng.int(18)), turn: TURNS[rng.int(4)]! } })) break
      } else if (read().site.pens.some((p) => !p.kept)) {
        // A yard where the most are fed.
        let top: { act: AreaAct; n: number } | null = null
        for (let i = 0; i < 80; i++) {
          const act: AreaAct = { do: 'site', area: 'hatchery', action: { type: 'building', kind: 'yard', corner: cellOf(rng.int(28), rng.int(18)), turn: TURNS[rng.int(4)]! } }
          const t = tryAct({ ...isle, cashM: 1e4 }, act)
          if (t.ok && t.wanted > (top?.n ?? 1)) top = { act, n: t.wanted }
        }
        if (top) go(top.act)
      }
    }
    isle = { ...broods(isle).isle, cashM: 0 }
  }
  const r = read()
  return { area: brood(), guests: r.wanted / r.road, soldM, lays: r.brood!.pairs.filter((p) => p.lays).length, spentM: purseM - left + soldM  }
}
/** Of the squares either stands on that the heart does not, the share both have for the same kind of thing. */
function alike(seed: number, x: Area, y: Area): number {
  const bare = newArea(seed, 'hatchery', 0).site
  let both = 0, any = 0
  for (let c = 0; c < N; c++) {
    if (bare.kind[c] !== KIND.free) continue
    const p = x.site.kind[c]!, q = y.site.kind[c]!
    if (p === KIND.free && q === KIND.free) continue
    any++
    if (p === q) both++
  }
  return both / any
}
const median = (v: readonly number[]): number => [...v].sort((p, q) => p - q)[v.length >> 1]!
const rows = seeds.map((seed) => ({ seed, by: Object.fromEntries(Object.keys(STYLES).map((s) => [s, keep(seed, s)])) as Record<string, Made> }))
console.log(`| Keeper | Pairs laying | Guests a day | Young sold, $M in ${days} days | Spent, $M | Worth a day, $M |\n|---|---|---|---|---|---|`)
for (const s of Object.keys(STYLES)) { const m = (f: (x: Made) => number) => { const v = rows.map((r) => f(r.by[s]!)); return `${median(v).toFixed(0)} (${Math.min(...v).toFixed(0)} to ${Math.max(...v).toFixed(0)})` }; console.log(`| ${s} | ${m((x) => x.lays)} | ${m((x) => x.guests)} | ${m((x) => x.soldM)} | ${m((x) => x.spentM)} | ${m((x) => x.guests * GUEST_M + x.soldM / days)} |`) }
for (const [p, q] of [['gentle', 'teeth'], ['gentle', 'both'], ['teeth', 'both']] as const) console.log(`${p} and ${q}: alike ${(100 * median(rows.map((r) => alike(r.seed, r.by[p]!.area, r.by[q]!.area)))).toFixed(0)}%`)
console.log(`gentle and gentle, another hand: alike ${(100 * median(rows.map((r) => alike(r.seed, r.by.gentle!.area, keep(r.seed, 'gentle', ' again').area)))).toFixed(0)}%`)
if (process.argv.includes('--show')) for (const r of rows.slice(0, 2)) for (const s of Object.keys(STYLES)) console.log(`\n${s}, seed ${r.seed}: ${r.by[s]!.area.site.pens.map((p) => `${p.name[0]!.toLowerCase()} ${p.species}`).join(', ')}\n${drawArea(r.by[s]!.area)}`)
