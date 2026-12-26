/** One that only eats leaves is out: sent the keepers only, the men only, or both. Young zoos (where the first escapes come) and the three late ones. node .audit/feeds.ts [seeds] */
import { REFERENCE_PARK_NAMES, referencePark } from '../src/core/testing/referenceParks.ts'
import { parkAtRound } from '../src/core/frontback/play.ts'
import { ORDER, caseOf } from '../src/core/control/cases.ts'
import { giveOrder, startEscape, stepEscape } from '../src/core/control/escape.ts'
import { wouldFollow } from '../src/core/control/crew.ts'
import { resultOf } from '../src/core/control/result.ts'
import { loose } from '../src/core/control/state.ts'
import { ticks } from '../src/core/data/control.ts'

const YOUNG = [3, 7, 11, 16, 22].flatMap((s) => [2, 3].map((r) => parkAtRound(s, 'follower', r))), LATE = REFERENCE_PARK_NAMES.map((n) => referencePark(n).park)
for (const [name, parks] of [['young', YOUNG], ['late', LATE]] as const) {
  const sums = new Map<string, { n: number; hurt: number; clean: number; m: number; s: number; home: number; darts: number }>()
  for (const park of parks) for (const kind of ORDER) for (let seed = 1; seed <= Number(process.argv[2] ?? 4); seed++) {
    const c = caseOf(park, kind, seed)
    if (!c || !wouldFollow(startEscape(park, c))) continue
    for (const how of ['keepers', 'men', 'both'] as const) {
      const e = startEscape(park, c)
      while (!e.over) {
        if (e.tick >= ticks(3) && e.tick % ticks(9) === 0) for (const u of e.units) {
          if (u.grounded || u.mode === 'lead' || u.mode === 'load' || (how === 'keepers') !== (u.kind === 'keepers') && how !== 'both') continue
          const b = e.beasts.find(loose)
          if (b) giveOrder(e, { kind: 'send', unit: u.id, aim: { beast: b.id } })
        }
        stepEscape(e)
      }
      const r = resultOf(e), key = `${kind} ${how}`
      for (const k of [key, `ALL ${how}`]) {
        const was = sums.get(k) ?? { n: 0, hurt: 0, clean: 0, m: 0, s: 0, home: 0, darts: 0 }
        sums.set(k, { n: was.n + 1, hurt: was.hurt + r.hurt, clean: was.clean + (r.hurt + r.menHurt === 0 ? 1 : 0), m: was.m + r.billM, s: was.s + r.seconds, home: was.home + (r.animals.every((a) => a.fate === 'home') ? 1 : 0), darts: was.darts + e.beasts.reduce((n, b) => n + b.darts, 0) })
      }
    }
  }
  for (const [k, v] of [...sums].sort()) console.log(`${name.padEnd(6)}${k.padEnd(18)}${v.n} escapes: nobody hurt in ${v.clean}, hurt ${(v.hurt / v.n).toFixed(2)} each, $${(v.m / v.n).toFixed(2)}M, ${(v.s / v.n).toFixed(0)} s, walked home in ${v.home}, darts ${(v.darts / v.n).toFixed(1)}`)
}
