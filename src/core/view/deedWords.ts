/** Who stops at something the player has made of what happened (R399): he was there, and he says nothing (R442). And what is told of the night in the morning, once and in one sentence. */
import type { SeenWhy } from '../areas/deeds.ts'

/** Who it is; a man of the night by his own name. */
export const whoRemembers = (s: SeenWhy): { readonly as: 'nurse' | 'keeper' | 'man'; readonly name: string } =>
  s.deed.what === 'lamp' || s.deed.what === 'hatched' ? { as: 'nurse', name: 'The head nurse' } : s.deed.what === 'home' ? { as: 'keeper', name: 'A keeper' } : { as: 'man', name: s.deed.by }

/** The head keeper, the morning after he led hunters into a pen: how the one who lives there is, and what they left. */
export const LED = (name: string, slept: boolean, hatch: boolean): string =>
  `${name} ${slept ? 'slept through it' : 'is well'}; there are ${hatch ? 'claw marks on its hatch' : 'strange tracks in its pen'}.`

/** R438, one of the four, the morning after he rode his own coaster in the dark: this sentence and no more, as it was asked for (2026-12-27). He has not understood who sat in it, or does not say so. */
export const HEARD_IT_GO = 'I heard the coaster go, and there was nobody left to ride it.'
/** R434, 650: the head groom, the morning after he met the one that somebody had ridden away on: this sentence and no more, as it was asked for (2026-12-27). Who that was nobody knows, and nobody says. */
export const RODE = 'She came home by herself, with the saddle on.'
/** R435, her own keeper, the morning after he took her the dinner nobody had brought her: this sentence and no more, as it was asked for (2026-12-27). He does not know who it was. */
export const SEEN_TO = 'Somebody had seen to her dinner.'
/** R433, the head nurse, the morning after he fed the young one of the hatchery's hall: this sentence and no more, as it was asked for (2026-12-27). She does not know who it was. */
export const AT_THE_BOTTLES = 'Somebody has been at the bottles.'
