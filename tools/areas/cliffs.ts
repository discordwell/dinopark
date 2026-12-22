// Whether the cliffs' question has one right answer (R275): the same land and the same money given to three players, one who
// hangs all the net he can, one who keeps it small and builds round it, one who weighs each click by its guests for the
// money. What each brings a day, and how unlike the three look. node tools/areas/cliffs.ts [seeds 1-10] [money 110] [--draw]
import { landIsle, tryAct, areaAct } from '../../src/core/areas/acts.ts'
import { skyClick, type CliffStyle } from '../../src/core/areas/cliffPlayers.ts'
import { moreToSee } from '../../src/core/areas/players.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { newArea } from '../../src/core/areas/site.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { coveredBy } from '../../src/core/areas/net.ts'
import { PEN } from '../../src/core/data/areas.ts'
import { createRng } from '../../src/core/rng.ts'
import { drawArea } from './show.ts'

const [a, b] = (process.argv[2] ?? '1-10').split('-').map(Number) as [number, number?], money = Number(process.argv[3] ?? 110), draw = process.argv.includes('--draw')
const STYLES: readonly CliffStyle[] = ['wide', 'close', 'even']
console.log('| Seed | Player | Net, squares | Pteranodons | Lookouts | Pens (dark) | Guests a day | Money a day $M | Left of the money |\n|---|---|---|---|---|---|---|---|---|')
const like: number[] = [], worst: number[] = []
for (let seed = a; seed <= (b ?? a); seed++) {
  const made = STYLES.map((style) => {
    let isle: Isle = { ...landIsle(seed, { cashM: 0, crates: [] }), cashM: money, areas: [newArea(seed, 'aviary', 0)] }
    for (let i = 0; i < 80; i++) {
      const rng = createRng(seed).fork(`${style}:${i}`), area = isle.areas[0]!
      const sky = skyClick(isle, area, rng, style), pen = moreToSee(isle, rng, 40, 0, false, 'aviary') ?? moreToSee(isle, rng, 40, 0, true, 'aviary')
      // The net's own click unless a pen brings clearly more for the money: how much more is the player's style.
      const t = sky && tryAct(isle, sky), net = t && t.ok ? t.wanted / (t.priceM + 2) : -1, see = pen && pen.tried.priceM <= isle.cashM ? pen.worth : -1
      const act = sky && (style === 'wide' || see < 0 || net >= see * (style === 'close' ? 1.1 : 0.8) || isle.areas[0]!.sky!.lookouts.length === 0) ? sky : see > 0.12 ? pen!.act : sky
      if (!act) break
      const out = areaAct(isle, act)
      if (!out.ok) break
      isle = out.isle
    }
    const r = readIsle(isle).areas[0]!, area = isle.areas[0]!
    const guests = r.pens.reduce((n, p) => n + p.guests, 0) * r.comfort + r.sky!.wanted * r.comfort
    console.log(`| ${seed} | ${style} | ${r.sky!.cells.length} | ${area.sky!.flyers.length} | ${area.sky!.lookouts.length} | ${area.site.pens.length} (${r.sky!.pens.length}) | ${guests.toFixed(0)}, ${(r.sky!.wanted * r.comfort).toFixed(0)} of them for the net | ${(guests * (r.sky!.wanted * r.sky!.feeM + r.pens.reduce((n, p) => n + p.guests, 0) * PEN.feeM) / Math.max(1, r.sky!.wanted + r.pens.reduce((n, p) => n + p.guests, 0)) - r.costsM).toFixed(1)} | ${isle.cashM.toFixed(0)} |`)
    if (draw) console.log(drawArea(area))
    // What the ground is used for: the net, a pen, or nothing.
    const under = new Set(coveredBy(area.sky!.masts)), used = area.site.kind.map((k, c) => (under.has(c) ? 9 : k))
    return { guests, used }
  })
  const g = made.map((m) => m.guests)
  worst.push(Math.min(...g) / Math.max(...g))
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as const) { let same = 0, any = 0; made[i]!.used.forEach((u, c) => { const v = made[j]!.used[c]!; if (u || v) { any++; if (u === v) same++ } }); like.push(same / any) }
}
const mean = (v: readonly number[]): number => v.reduce((n, x) => n + x, 0) / v.length
console.log(`\nThe weakest of the three brings ${(100 * mean(worst)).toFixed(0)}% of the strongest's guests (least ${(100 * Math.min(...worst)).toFixed(0)}%). Of the ground either of two players uses, ${(100 * mean(like)).toFixed(0)}% is used for the same thing by both.`)
