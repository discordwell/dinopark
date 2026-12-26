// node .audit/things.ts <seed>...: what stands drawn on the areas of each night, by its asset, and the props of the hearts' houses: how many of each
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../src/core/journey/legs.ts'
import { breachScenery } from '../src/core/view/firstPersonView.ts'
import { planOf } from '../src/level/built.ts'
const n = new Map<string, number>(), add = (k: string): void => void n.set(k, (n.get(k) ?? 0) + 1)
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j
    for (const act of [layLeg(isle, at), layLeg(isle, legAfter(isle, { ...at, done: j.areas.slice(0, k + 1) }, 'road'))]) {
      const where = act.level.road === undefined ? 'area' : 'road'
      const s = breachScenery(act.level, act.park)
      for (const e of [...s.entities, ...(s.life?.laid ?? [])]) add(`${where} ${e.asset}#${e.variant ?? 0} ${e.key.replace(/\d+/g, 'N').split(':').slice(0, 3).join(':')}`)
      for (const h of act.level.houses?.houses ?? []) for (const p of planOf(h).parts) if (p.k === 'prop' || p.k === 'dress') add(`${where} house ${p.k} ${p.what}`)
    }
  })
}
const by = new Map<string, number>()
for (const [k, v] of n) { const q = k.replace(/#\d+ .*/, ''); by.set(q, (by.get(q) ?? 0) + v) }
if (process.env.LONG) for (const [k, v] of [...n].sort()) console.log(v, k)
else console.log([...by].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v} ${k}`).join('\n'))
