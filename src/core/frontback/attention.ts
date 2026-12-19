/**
 * R150, attention by day is importance by night: the park's exhibit animals in the order of what the player did
 * with them (park.attention, written by the acts), weighed by ATTENTION. It shows nowhere and changes no rule of
 * the day; the night reads its top (ParkState.leader, night.ts) and makes that animal its big one.
 */
import { ATTENTION, type AttentionAct } from '../data/frontBack.ts'
import type { Attention, FbPark } from './park.ts'

const ACTS = Object.keys(ATTENTION) as AttentionAct[]

/** An animal's weight of attention: each thing done with it times its ATTENTION weight. */
export const attentionOf = (a: Attention | undefined): number => (a ? ACTS.reduce((n, k) => n + a[k] * ATTENTION[k], 0) : 0)

/** The park's exhibit animals (its pens' ids), most attended first; ties go to the earlier animal. */
export function attentionOrder(park: Pick<FbPark, 'pens' | 'attention'>): readonly { readonly pen: number; readonly weight: number }[] {
  return park.pens
    .map((p) => ({ pen: p.id, weight: attentionOf(park.attention[p.id]) }))
    .sort((a, b) => b.weight - a.weight || a.pen - b.pen)
}

/** The animal at the top of the order, or null when the player has done nothing with any (the night then picks by size). */
export function leaderOf(park: Pick<FbPark, 'pens' | 'attention'>): number | null {
  const top = attentionOrder(park)[0]
  return top && top.weight > 0 ? top.pen : null
}
