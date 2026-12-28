// The kept island to look with, as saves.ts wrote it (SAVE=file, or .audit/saves/d7.json).
import { readFileSync } from 'node:fs'
import { openIsle, type IsleOpened } from '../src/core/keep/isleKeep.ts'

export type Kept = 'd7'
export const itemsOf = (_: Kept): Record<string, string> => JSON.parse(readFileSync(process.env.SAVE ?? '.audit/saves/d7.json', 'utf8')) as Record<string, string>
export function gameOf(k: Kept): any {
  const all = itemsOf(k), key = Object.keys(all).find((x) => /^dinopark\.game/.test(x))
  return { key, all, game: JSON.parse(all[key!]!) }
}
export function isleOf(k: Kept): IsleOpened {
  const { game } = gameOf(k), text = game.stands?.isle
  if (typeof text !== 'string') throw new Error(`${k} stands at ${game.stands?.at}`)
  const o = openIsle(text)
  if (!o) throw new Error(`${k} did not open`)
  return o
}
