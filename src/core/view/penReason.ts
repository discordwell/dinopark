/**
 * Why an animal has fewer stars or guests than it could: one line, the same at every sign of it, and what a press on it does. It stood on the first tab of its card alone; four of ten who had to say what a pen lacks
 * looked on the tab "Pen", others at the stars, at the eye beside its name and in the Guests window (two tests, 2026-12-30).
 */
import { MENDS_IN } from './fbWords.ts'
import type { AnimalView } from './runView.ts'

/** A button of its card, by what that knows it by; `needsM`: more than he has. */
export interface Pressed { readonly action: 'feeds' | 'hides' | 'digs' | 'fence' | 'sell' | 'crate' | 'move' | 'planes' | 'station' | 'rooms' | 'tower' | 'sees' | 'visit' | 'closes' | 'gondola'; readonly data: Readonly<Record<string, string>>; readonly needsM?: number }
/**
 * The way out of a trouble as a button of its own beside it: what it does, its name and its price; `from`: the least that can be, for what goes into the hand first. One shape wherever a trouble is named (2026-12-31:
 * seven newcomers read that something was wrong, and what they could press there did not help, or there was nothing to press).
 */
export interface Way extends Pressed { readonly says: string; readonly priceM: number; readonly from?: true; /** What it does, where its name does not say it. */ readonly brings?: string }
export const wayOut = (action: Pressed['action'], says: string, priceM: number, cashM: number, data: Pressed['data'] = {}, from?: true): Way => ({ action, data, says, priceM, ...(from ? { from } : {}), ...(priceM > cashM + 1e-9 ? { needsM: priceM } : {}) })
export interface Reason { readonly text: string; readonly press: Pressed | null }
type Of = Pick<AnimalView, 'fed' | 'held' | 'broken' | 'mendsIn' | 'lacks'>

const digsPress = (d: { readonly ids: readonly number[]; readonly priceM: number; readonly affordable: boolean }): Pressed => ({ action: 'digs', data: { of: d.ids.join() }, ...(d.affordable ? {} : { needsM: d.priceM }) })
export const whyHungry = ({ fed }: Pick<Of, 'fed'>): Reason | null => (!fed || fed.is ? null : { text: fed.text, press: fed.digs ? digsPress(fed.digs) : fed.cure === 'move' ? { action: 'move', data: {} } : fed.cure ? { action: 'feeds', data: { cure: fed.cure } } : null })
export function whyHeld({ held, broken, mendsIn }: Omit<Of, 'fed'>): Reason | null {
  const text = broken && mendsIn !== null ? MENDS_IN(mendsIn) : held.text, { hides, digs, does } = held
  if (!text) return null
  if (broken || !(hides || digs || does)) return { text, press: null }
  return { text, press: does ? { action: does, data: {} } : digs ? digsPress(digs) : { action: 'hides', data: { kind: hides!.kind }, ...(hides!.affordable ? {} : { needsM: hides!.priceM }) } }
}
/** Why it has not three stars. Hunger first: before it is fed nothing else brings one. */
export const whyStars = (v: Of): Reason | null => whyHungry(v) ?? (((h) => (h.note ? null : whyHeld({ ...v, held: h })))(v.lacks ?? v.held))
