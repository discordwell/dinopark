/**
 * What the clock has done since a click, put under that click (D319). To take back what he set down this morning the ground has to be as it was before it, and all that has happened by
 * itself since has to stay: the guests who came, the money, a letter that was met, the young that grew, an animal that got out. So three states are laid over one another: as it was before
 * the click, as it was after his last one, and as it is now. What only he has changed is as it was; what only the clock has changed is as it is; where both have changed one thing there is
 * no way back, and that click and those before it are no longer to be taken back.
 */
import type { Action } from './actions.ts'
import type { FbPark } from './park.ts'
import { cellOfSpot } from './pieces.ts'

/** A click of today, and the state before it. */
export interface Did<S, A> { readonly act: A; readonly before: S; /** Done at the same press as the one before it: they go back together. */ readonly with?: true }

/** The clicks of the press that click `i` belongs to, from the first of them to the last. "Fence all: $7.0M" was seven fences, and "Undo +$1.0M" beside it gave back one (2026-12-31). */
export function pressOf(clicks: readonly Pick<Did<unknown, unknown>, 'with'>[], i: number): { readonly from: number; readonly to: number } {
  let from = i, to = i
  while (from > 0 && clicks[from]!.with) from--
  while (clicks[to + 1]?.with) to++
  return { from, to }
}

/**
 * Both change it. Money goes in and out on the clock as well, and of the wishes that are done some were met by a click and some by themselves (`wishes`: how many of each heart's): he has
 * been paid for as many as are left. The numbers things are given, who is here and when somebody asks next are as they are now.
 */
const SUMS: ReadonlySet<string> = new Set(['cashM', 'wishes']), GOES_ON: ReadonlySet<string> = new Set(['guests', 'most', 'nextId', 'nextPiece', 'nextCrate', 'asks', 'order'])
const NONE = Symbol('no way back')

type Fields = Readonly<Record<string, unknown>>
const isFields = (x: unknown): x is Fields => typeof x === 'object' && x !== null && Object.getPrototypeOf(x) === Object.prototype
/** What a thing in a list is known by. */
const nameOf = (x: unknown): unknown => (isFields(x) ? x.id ?? x.key : undefined)
const isNamed = (all: unknown): all is readonly Fields[] => Array.isArray(all) && all.every((x) => nameOf(x) !== undefined)

function laid(was: unknown, then: unknown, now: unknown, key = ''): unknown {
  if (then === now) return was
  if (was === then) return now
  if (SUMS.has(key) && typeof then === 'number' && typeof now === 'number') return ((was as number | undefined) ?? 0) + now - then
  // What he set down goes with all that has happened to it since.
  if (was === undefined) return undefined
  if (GOES_ON.has(key)) return now
  if (isFields(was) && isFields(then) && isFields(now)) {
    const out: Record<string, unknown> = { ...was }
    for (const k of new Set([...Object.keys(then), ...Object.keys(now)])) {
      if (then[k] === now[k]) continue
      const one = laid(was[k], then[k], now[k], SUMS.has(key) ? key : k)
      if (one === NONE) return NONE
      if (one === undefined) delete out[k]
      else out[k] = one
    }
    return out
  }
  if (isNamed(was) && isNamed(then) && isNamed(now)) {
    const after = new Map(then.map((x) => [nameOf(x), x])), here = new Map(now.map((x) => [nameOf(x), x])), had = new Set(was.map(nameOf)), out: unknown[] = []
    for (const x of was) {
      const t = after.get(nameOf(x)), n = here.get(nameOf(x))
      // He had taken it away, and it is there again; or it is gone by itself.
      if (t === undefined) { if (n !== undefined && n !== x) return NONE; out.push(x); continue }
      if (n === undefined) continue
      const one = laid(x, t, n)
      if (one === NONE) return NONE
      out.push(one)
    }
    for (const x of now) if (!had.has(nameOf(x)) && !after.has(nameOf(x))) out.push(x)
    return out
  }
  return NONE
}

/** What he does to the ground, a thing or an animal, that Z takes back: one press, one step, whatever it was. A look at one is none, and a ride has a way back of its own (lineAct.ts). */
const STEPS: ReadonlySet<Action['type']> = new Set<Action['type']>(['decor', 'pen', 'building', 'move', 'sell', 'fence', 'tower', 'paint', 'rename', 'dress', 'plate', 'wood', 'walk', 'dig', 'round', 'tunnel', 'land'])
/** Which of these acts is the next to be taken back, the last being the latest; -1 with none. A sale that was had back is none any more. `on`: the act on a site each of them is, or whether it is a step in itself. */
export function nextBack<A>(acts: readonly A[], on: (act: A) => Action | boolean): number {
  let had = 0, rides = 0
  for (let i = acts.length - 1; i >= 0; i--) {
    const act = on(acts[i]!)
    if (act === true) return i
    if (act === false) continue
    if (act.type === 'unsell') had++
    else if (act.type === 'sell' && had > 0) had--
    // A ride laid, or changed, is a step like any other; one had back by its own button (lineAct.ts) is none any more.
    else if ((act.type === 'line' || act.type === 'coaster') && act.do === 'back') rides++
    else if ((act.type === 'line' || act.type === 'coaster') && act.do === 'lay') { if (rides > 0) rides--; else return i }
    else if (STEPS.has(act.type)) return i
  }
  return -1
}

/** The square an act on a site is about, to be shown there; -1 where there is none. */
export function squareOf(act: Action, was: Pick<FbPark, 'decor' | 'owner'>): number {
  if (act.type === 'decor') { const spot = act.put[0]?.spot ?? was.decor?.find((p) => act.take.includes(p.id))?.spot; return spot === undefined ? -1 : cellOfSpot(spot) }
  return 'corner' in act ? act.corner : 'id' in act && act.id !== null ? was.owner.indexOf(act.id) : -1
}

/** The state before a click with all in it that has happened by itself since the last one; `then`: after the last one. Null where there is no way back. */
export function since<S extends object>(before: S, then: S, now: S): S | null {
  const out = laid(before, then, now)
  return out === NONE ? null : (out as S)
}
/** The clicks with the clock's doings under each: from the last one back as far as there is a way. */
export function carried<S extends object, A>(clicks: readonly Did<S, A>[], then: S, now: S): readonly Did<S, A>[] {
  if (then === now) return clicks
  const out: Did<S, A>[] = []
  for (let i = clicks.length - 1; i >= 0; i--) {
    const before = since(clicks[i]!.before, then, now)
    if (!before) break
    out.unshift({ ...clicks[i]!, before })
  }
  // Of a press whose beginning has no way back the rest has none.
  const whole = out.findIndex((c) => !c.with)
  return out.length === clicks.length ? out : whole < 0 ? [] : out.slice(whole)
}
