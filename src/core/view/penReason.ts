/**
 * Why an animal has fewer stars or guests than it could: one line, the same at every sign of it, and what a press on it does. It stood on the first tab of its card alone; four of ten who had to say what a pen lacks
 * looked on the tab "Pen", others at the stars, at the eye beside its name and in the Guests window (two tests, 2026-12-30).
 */
import { MENDS_IN } from './fbWords.ts'
import type { AnimalView } from './runView.ts'

/** A button of its card, by what that knows it by; `needsM`: more than he has. */
export interface Pressed { readonly action: 'feeds' | 'hides' | 'digs' | 'fence' | 'sell' | 'crate' | 'move' | 'planes'; readonly data: Readonly<Record<string, string>>; readonly needsM?: number }
export interface Reason { readonly text: string; readonly press: Pressed | null }
type Of = Pick<AnimalView, 'fed' | 'held' | 'broken' | 'mendsIn' | 'lacks'>

export const whyHungry = ({ fed }: Pick<Of, 'fed'>): Reason | null => (!fed || fed.is ? null : { text: fed.text, press: fed.cure ? { action: 'feeds', data: { cure: fed.cure } } : null })
export function whyHeld({ held, broken, mendsIn }: Omit<Of, 'fed'>): Reason | null {
  const text = broken && mendsIn !== null ? MENDS_IN(mendsIn) : held.text, { hides, digs, does } = held
  if (!text) return null
  if (broken || !(hides || digs || does)) return { text, press: null }
  return { text, press: does ? { action: does, data: {} } : digs ? { action: 'digs', data: { of: digs.ids.join() }, ...(digs.affordable ? {} : { needsM: digs.priceM }) } : { action: 'hides', data: { kind: hides!.kind }, ...(hides!.affordable ? {} : { needsM: hides!.priceM }) } }
}
/** Why it has not three stars. Hunger first: before it is fed nothing else brings one. */
export const whyStars = (v: Of): Reason | null => whyHungry(v) ?? whyHeld({ ...v, held: v.lacks ?? v.held })
