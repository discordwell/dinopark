/**
 * 532 and 539 (playtest far-11, 2026-12-27: "the same big tree with its stones and a double lamp stood three times along one path"; "same ferns, same rock, same black box hedge again and again on the grass"):
 * how often one who goes along a guests' walk has two of the same before him in one look.
 *
 *   node tools/play/alike.ts <seed>... [--rows] [--days=16]      ISLES: a folder with islands ways.ts has kept (SEED-16.v8), or one it keeps them in
 *
 * Every three metres of every walk of each area, looking both ways along it: what stands within LOOK metres ahead and to either side of him, large enough to be known again, and is of the same kind, the same form and,
 * within a tenth, the same size, turned within TURNED degrees of the other as he sees it. --rows: the worst places.
 */
import type { BreachLevel } from '../../src/contract/level.ts'
import type { LandStand } from '../../src/contract/land.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { legAfter, layLeg } from '../../src/core/journey/legs.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { formOf } from '../../src/core/land/forms.ts'
import { isleOf } from './ways.ts'

const LOOK = 26, HALF = (52 * Math.PI) / 180, TURNED = (40 * Math.PI) / 180
/** --before: every tree in the first of its kind's forms, as they stood until 2026-12-27. */
const args = process.argv.slice(2), rows = args.includes('--rows'), before = args.includes('--before'), days = Number(args.find((a) => a.startsWith('--days='))?.slice(7) ?? 16)
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

interface Place { readonly at: Vec2; readonly of: string; readonly n: number }
function walked(level: BreachLevel): { readonly looks: number; readonly twice: number; readonly places: readonly Place[] } {
  const land = level.land!, known = land.stands.filter((s) => s.kind === 'tree' || s.kind === 'rock')
  let looks = 0, twice = 0
  const places: Place[] = []
  for (const w of land.ways) {
    if (w.kind !== 'walk') continue
    for (let i = 0; i + 1 < w.at.length; i++) {
      const [a, b] = [w.at[i]!, w.at[i + 1]!].map(([x, z]) => ({ x, z })) as [Vec2, Vec2], l = distance(a, b)
      for (let t = 0; t < l; t += 3) for (const way of [1, -1]) {
        const at = { x: a.x + ((b.x - a.x) * t) / l, z: a.z + ((b.z - a.z) * t) / l }, yaw = Math.atan2((b.x - a.x) * way, (b.z - a.z) * way)
        const seen = known.filter((s) => { const d = distance(s.at, at); return d > 0.5 && d <= LOOK && Math.abs(wrap(Math.atan2(s.at.x - at.x, s.at.z - at.z) - yaw)) <= HALF })
        // As he sees it: which side of it is to him.
        const side = (s: LandStand): number => wrap(s.yaw - Math.atan2(at.x - s.at.x, at.z - s.at.z))
        const forms = seen.map((s) => { const form = formOf(land, s); return { s, form: before && s.kind === 'tree' ? { ...form, key: form.key.replace(/\d$/, '0') } : form } })
        const same = forms.filter((x, k) => forms.some((y, j) => j !== k && x.form.key === y.form.key && Math.abs(x.form.scale / y.form.scale - 1) < 0.1 && Math.abs(wrap(side(x.s) - side(y.s))) < TURNED))
        looks++
        if (same.length === 0) continue
        twice++
        places.push({ at, of: same[0]!.form.key, n: same.length })
      }
    }
  }
  return { looks, twice, places }
}

let [looks, twice] = [0, 0]
for (const seed of args.filter((a) => /^\d+$/.test(a)).map(Number)) {
  const isle = isleOf(seed, days), j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as Parameters<typeof legAfter>[1]), r = walked(level)
    looks += r.looks
    twice += r.twice
    console.log(`island ${seed}, ${area}: two alike in ${r.twice} of ${r.looks} looks along its walks (${((100 * r.twice) / Math.max(1, r.looks)).toFixed(0)} %)`)
    if (rows) for (const p of [...r.places].sort((x, y) => y.n - x.n).slice(0, 5)) console.log(`   ${p.n} x ${p.of} from ${p.at.x.toFixed(0)},${p.at.z.toFixed(0)}`)
  })
}
console.log(`all: ${twice} of ${looks} looks, ${((100 * twice) / Math.max(1, looks)).toFixed(1)} %`)
