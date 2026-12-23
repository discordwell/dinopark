/**
 * Every word on the control screen: the units' three, the switch's two, one button, and the names the player
 * gave their animals. Money is a number and people are counted by their pictures.
 */
import type { UnitKind } from '../control/state.ts'
import { BUTTON } from './fbWords.ts'

export const CREW_WORD: Readonly<Record<UnitKind, string>> = { keepers: 'Keepers', team: 'Station', helicopter: 'Helicopter' }
/** Before a park has its first station the lab's own men answer, from the lab. */
export const LAB_CREW = 'Lab'
/** On the island's landing, before it has a station: the command center's own men. */
export const GUARDS = 'Guards'
/** The owner's, 2026-12-17: "you can pick between stun gun vs lethals". The day's own two words for them. */
export const ARMS_WORD = { stun: BUTTON.stun, lethal: BUTTON.lethal } as const
/** What each does, with the pointer left on it: four players asked why the one that loses the animal costs more. */
export const ARMS_DOES = { stun: 'Puts it to sleep, for keepers to lead home', lethal: 'Quicker and from further off. You pay for the animal' } as const
/** The owner's, 2026-12-19, of the full one: "You can trigger a full evacuation alarm". */
export const EVACUATE = 'Evacuate'
