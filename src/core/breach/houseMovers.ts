/**
 * What moves in the houses (contract/houses.ts Mover), each where its house stands; and R415, the coordinating session's ruling of 2026-12-27 (playtest far-10: "the lift bell again in this resort, and the belt: SAME JOKE,
 * SECOND HOTEL. It takes something from the first"): a joke is told once a night. Every resort he builds is the hotel's own plan. The first whose lift, or whose belt, he is near has it; in every other house of the night that lift
 * stands shut on its case and that belt stands, and neither is heard.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { Joke, Mover } from '../../contract/houses.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HOUSE_MOVES } from '../data/houses/moves.ts'
import { distance } from '../geom/vec2.ts'
import { placed, planOf, turnOf } from '../../level/built.ts'
import { underGround } from './aloft.ts'

export interface Moving extends Mover {
  readonly key: string
}
const movers = new WeakMap<object, readonly Moving[]>()
export function moversOf(level: Pick<BreachLevel, 'houses'>): readonly Moving[] {
  if (level.houses === undefined) return []
  let all = movers.get(level.houses)
  if (all === undefined) {
    movers.set(level.houses, (all = level.houses.houses.flatMap((h) => (planOf(h).movers ?? []).map((m, i): Moving => ({
      ...m, key: `${h.key}:${i}`, at: placed(h, m.at), turn: m.turn + turnOf(h), ...(m.line === undefined ? {} : { line: m.line.map((p) => placed(h, p)) }),
    })))))
  }
  return all
}

const JOKES: readonly Mover['what'][] = ['lift', 'belt'] satisfies readonly Joke[]
const isJoke = (what: Mover['what']): what is Joke => JOKES.includes(what)
/** How far from him the nearest of it is. */
const off = (m: Moving, b: Pick<BreachState, 'player'>): number => Math.min(distance(m.at, b.player.at), ...(m.line ?? []).map((p) => distance(p, b.player.at)))

/** Whether it moves tonight: whatever is no joke always; a joke till one of its kind has been told, and that one on. */
export const movesTonight = (b: Pick<BreachState, 'rooms'>, m: Moving): boolean => { const told = isJoke(m.what) ? b.rooms?.jokes?.[m.what] : undefined; return told === undefined || told === m.key }

/** One tick: whichever he has come near has told it. */
export function stepJokes(level: BreachLevel, b: BreachState): BreachState {
  if (b.rooms === undefined || level.houses === undefined || underGround(level, b.player)) return b
  const near = moversOf(level).filter((m) => isJoke(m.what) && b.rooms!.jokes?.[m.what] === undefined && off(m, b) <= HOUSE_MOVES.tells.near)
  return near.length === 0 ? b : { ...b, rooms: { ...b.rooms, jokes: Object.fromEntries([...near.map((m) => [m.what, m.key]), ...Object.entries(b.rooms.jokes ?? {})]) } }
}

/** Those told by the end of a leg, and as the next one has them: by no house of its own. */
export const jokesTold = (b: Pick<BreachState, 'rooms'>, before: readonly Joke[] = []): readonly Joke[] => [...new Set([...before, ...(Object.keys(b.rooms?.jokes ?? {}) as Joke[])])]
export const jokesOver = (told: readonly Joke[]): Partial<Record<Joke, string>> => Object.fromEntries(told.map((j) => [j, '']))
