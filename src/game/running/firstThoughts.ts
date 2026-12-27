/**
 * What a small picture over a head means, said over that head by its first, once for each picture (R380). Pointed at they had always told; a player who did not
 * point had seen "the round orange and purple marks over guests at the gate" for six days and never knew what they were (day-4, D118). The heart is the assistant's.
 */
import type { Party, Run, Thought } from '../../core/running/state.ts'
import { thoughtSays } from '../../core/view/runView.ts'
import type { Said } from './crewSays.ts'
import { THOUGHT_ICON } from './overheads.ts'

/** Seconds one stands, and the least between two of them. */
const SECONDS = 5, APART = 25
interface Walker { readonly party: Party; readonly x: number; readonly z: number }

export interface FirstThoughts {
  /** A party thought this just now. */
  had(id: number, thought: Thought): void
  /** What is said now, and over whom; `life`: seconds the zoo went on, `free`: nobody else speaks. */
  says(run: Run, walkers: readonly Walker[], life: number, free: boolean): Said | null
}
/** `seen`: whether a place in the zoo is on the page. */
export function createFirstThoughts(seen: (x: number, z: number) => boolean): FirstThoughts {
  const told = new Set<Thought>(['lovely', 'home', 'scared'])
  let past = false, now: { readonly id: number; readonly text: string; readonly thought: Thought; left: number } | null = null, rest = 0
  const waits = new Map<Thought, number>()
  return {
    had(id, thought) { if (!told.has(thought)) waits.set(thought, id) },
    says(run, walkers, life, free) {
      // In a zoo gone on with, what people had thought on other days he has met.
      if (!past) { past = true; for (const d of run.past) for (const t of Object.keys(d.thoughts) as Thought[]) told.add(t) }
      if (now && (now.left -= life) <= 0) { now = null; rest = APART }
      if (!now && (rest -= life) <= 0 && free) for (const [thought, id] of waits) {
        waits.delete(thought)
        const w = told.has(thought) ? undefined : walkers.find((x) => x.party.id === id)
        if (!w || !THOUGHT_ICON[thought] || !seen(w.x, w.z)) continue
        told.add(thought)
        now = { id, thought, text: thoughtSays(run, thought, w), left: SECONDS }
        break
      }
      const who = now && walkers.find((w) => w.party.id === now!.id)
      return who && now ? { says: { icon: THOUGHT_ICON[now.thought] ?? null, text: now.text }, at: { x: who.x, z: who.z, y: 5 } } : null
    },
  }
}
