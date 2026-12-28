/**
 * What one who was there remembers, as he stops at something the player has made of it (R399). One sentence or two each, said once in a game. Every word has to be true of what the
 * rules wrote down (areas/deeds.ts): who says it was there and lives, and nothing is told that nobody could have seen. Not a word on why he comes.
 */
import type { SeenWhy } from '../areas/deeds.ts'

const HOUR: Readonly<Record<number, string>> = { 8: 'eight in the morning', 11: 'eleven in the morning', 14: 'two in the afternoon', 17: 'five in the afternoon' }

/** Who says it, for his name before the words; a man of the night by his own. */
export const whoRemembers = (s: SeenWhy): { readonly as: 'nurse' | 'keeper' | 'man'; readonly name: string } =>
  s.deed.what === 'lamp' || s.deed.what === 'hatched' ? { as: 'nurse', name: 'The head nurse' } : s.deed.what === 'home' ? { as: 'keeper', name: 'A keeper' } : { as: 'man', name: s.deed.by }

/** The head keeper, the morning after he led hunters into a pen: how the one who lives there is, and what they left. */
export const LED = (name: string, slept: boolean, hatch: boolean): string =>
  `${name} ${slept ? 'slept through it' : 'is well'}. ${hatch ? 'There are claw marks on the hatch.' : 'There are tracks right through its pen, and they are not its own.'}`

/** R438, one of the four, the morning after he rode his own coaster in the dark: this sentence and no more, as it was asked for (2026-12-27). He has not understood who sat in it, or does not say so. */
export const HEARD_IT_GO = 'I heard the coaster go, and there was nobody left to ride it.'
/** R434, 650: the head groom, the morning after he met the one that somebody had ridden away on: this sentence and no more, as it was asked for (2026-12-27). Who that was nobody knows, and nobody says. */
export const RODE = 'She came home by herself, with the saddle on.'
/** R435, her own keeper, the morning after he took her the dinner nobody had brought her: this sentence and no more, as it was asked for (2026-12-27). He does not know who it was. */
export const SEEN_TO = 'Somebody had seen to her dinner.'
/** R433, the head nurse, the morning after he fed the young one of the hatchery's hall: this sentence and no more, as it was asked for (2026-12-27). She does not know who it was. */
export const AT_THE_BOTTLES = 'Somebody has been at the bottles.'

export function remembers(s: SeenWhy): string {
  const d = s.deed
  switch (d.what) {
    // The lamp burns on after his hand has lit it, and the young one lies under it (view/hallView.ts); nobody but him was down there.
    case 'lamp': return 'The morning after that night a lamp was burning in our hall, and none of us had lit it. Something small was asleep under it. So that was you.'
    // They were with him from the door on (breach/party.ts), and he fired no round in that place.
    case 'held': return 'We were all waiting for the shot. There was none.'
    case 'way': return 'This is the way we came that night. It was longer on foot.'
    // He took what was meant for the player, before any other did.
    case 'fell': return `This is where ${d.name} fell. None of us was as quick.`
    // The farthest it came from its gate, and a grazer goes after the feed (control/crew.ts).
    case 'home': return 'It got as far as this. Then it smelled my bucket, and it walked home behind me.'
    case 'hatched': return `${s.name!} came out at ${HOUR[d.hour] ?? 'daybreak'}, and the first thing it saw was my lamp.`
  }
}
