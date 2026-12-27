/**
 * Unit `breach-animals`. R386 (playtest far-7, the second of three things that would have made it put the night down: "The fights that all go the same way. One falls, the others run. They bite once and walk
 * off"): every pair has a way of its own, and keeps it for as long as it lives, so that he may come to know it. `bite`: once it has had its blood it runs off as ever, and then farther still, calls once from there and goes home (`leaves`); is back
 * from another side (`returns`); stands where he has to come out (`waits`); or goes round and round him in the dark, calling (`circles`). `fall`: with one of the two fallen to his gun the other goes about him
 * out of its sight (`shy`, gunshy.ts), comes back to the one that lies there and stays by it (`stays`), or runs for good (`runs`). None of it shortens the time in which no bite lands (FODDER.standoffCooldownSeconds), and
 * each of it is heard by one who listens: that stillness works, and that he can hear why, is what no change may touch. On the night across the island alone; a zoo's own night is as it was.
 */
import type { BreachLevel } from '../../../contract/level.ts'
import type { PackId } from '../../../contract/ids.ts'
import { TEMPERS } from '../../data/prowl.ts'
import { createRng } from '../../rng.ts'

export type AfterBite = keyof typeof TEMPERS.bite
export type AfterFall = keyof typeof TEMPERS.fall
export interface Temper { readonly bite: AfterBite; readonly fall: AfterFall }

/** One of these by its share. */
function drawn<K extends string>(of: Readonly<Record<K, number>>, pick: number): K {
  const all = Object.entries(of) as [K, number][]
  let left = pick * all.reduce((n, [, share]) => n + share, 0)
  return all.find(([, share]) => (left -= share) < 0)?.[0] ?? all[0]![0]
}

/** The way a pair of this leg of the night has; null in a zoo's own night. R431: led by one with a name it is that one's, on whatever leg he meets it. */
export function temperOf(level: Pick<BreachLevel, 'seed' | 'road' | 'onward' | 'packs'>, pack: PackId): Temper | null {
  if (level.road === undefined && level.onward !== true) return null
  const lead = level.packs.find((p) => p.id === pack)?.who?.[0], rng = lead?.name === undefined ? createRng(level.seed).fork(`temper:${pack}`) : createRng(1).fork(`temper:${lead.area}:${lead.home}:${lead.name}`)
  return { bite: drawn(TEMPERS.bite, rng.next()), fall: drawn(TEMPERS.fall, rng.next()) }
}
