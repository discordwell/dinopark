/**
 * What the things of a list cost at the least, their ways with them (core/frontback/least.ts), worked out while the page draws: a few thousandths of a second a frame, one thing after another. What was found
 * stands till the ground or its own price is another; and then till the new sum is there, so that no price is gone from under the eye.
 */
import { leastM, type LeastOf } from '../../core/frontback/least.ts'

/** Milliseconds of a frame it may take. */
const MS = 5
export interface LeastKept {
  /** $M, as far as is known: what it cost at the least when it was last looked for; undefined before that, for "from $1.0M" had stood on a card for two seconds and then "from $1.6M" (2027-01-01). Null: it fits nowhere. `ground`: all of what it depends on, each the same object as long as it is as it was. */
  of(key: string, ground: readonly unknown[], ownM: number, sought: () => LeastOf | null): number | null | undefined
  /** A frame of looking. */
  step(): void
}
/** A price that is being worked out: it has its room, and is not seen in it. `like`: one about as long. */
export const notYet = (like: string): string => `<i style="visibility:hidden">${like}</i>`
export function createLeastKept(now: () => number = () => performance.now()): LeastKept {
  interface On { readonly ground: readonly unknown[]; readonly ownM: number }
  const kept = new Map<string, On & { readonly m: number | null }>(), asked = new Map<string, On & { readonly steps: ReturnType<typeof leastM> }>()
  const same = (a: On | undefined, ground: readonly unknown[], ownM: number): boolean => a !== undefined && a.ownM === ownM && a.ground.length === ground.length && a.ground.every((x, i) => x === ground[i])
  return {
    of(key, ground, ownM, sought) {
      const was = kept.get(key)
      if (!same(was, ground, ownM) && !same(asked.get(key), ground, ownM)) { const of = sought(); if (of) asked.set(key, { ground, ownM, steps: leastM(of) }); else kept.set(key, { ground, ownM, m: null }) }
      return was?.m
    },
    step() {
      for (const end = now() + MS; asked.size && now() < end; ) {
        const [key, { steps, ...on }] = asked.entries().next().value!, s = steps.next()
        if (s.done) { asked.delete(key); kept.set(key, { ...on, m: s.value }) }
      }
    },
  }
}
