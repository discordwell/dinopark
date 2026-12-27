/** R389: whether one that had a treat off his palm is eating it yet. By itself, for whoever comes to the fence (atHome.ts) and whoever holds the palm out (treats.ts) both ask. */
import { TREATS } from '../data/unasked.ts'
import { TICK_HZ } from '../data/scale.ts'

export const eatsYet = (fed: number | undefined, tick: number): boolean => fed !== undefined && tick - fed < TREATS.eats * TICK_HZ
