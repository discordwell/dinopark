/**
 * Every word on the control screen. What a team is, what it fires, one button, and the names the player gave his animals; time and
 * people are numbers.
 */
import { BUTTON } from './fbWords.ts'

export const TEAM_WORD = 'Station'
/** Before a park has its first station the lab's own men answer, from the lab. */
export const LAB_CREW = 'Lab'
/** On the island's landing, before it has a station: the command center's own men. */
export const GUARDS = 'Guards'
/** The owner's, 2026-12-17: "you can pick between stun gun vs lethals". The day's own two words for them. */
export const ARMS_WORD = { stun: BUTTON.stun, lethal: BUTTON.lethal } as const
/** Under each of the two: what becomes of the animal. */
export const ARMS_SMALL = { stun: 'it sleeps', lethal: 'it dies' } as const
/** The key that changes from the one to the other: the owner's, 2026-12-27, of darts and live rounds ("you'd better switch to lethal fast"). */
export const ARMS_KEY = 'Space'
export const CLEAR = { says: 'Clear', key: 'C', small: 'a part of the park', which: 'which part?' } as const
/** The first time anybody sits here, over each team's card until one has been sent. `it`: what is out. */
export const CALLS = {
  lab: (it: string): string => `Lab here, with darts. Click us, then ${it}.`,
  guards: (it: string): string => `Guards here, with darts. Click us, then ${it}.`,
  station: (it: string): string => `Station here, with darts. Click us, then ${it}.`,
  /** One that only eats leaves: over the button that clears. */
  quiet: (it: string): string => `${it} only wants to eat. Get the people away from it, and the keepers walk it home.`,
  /** The animal clicked with no team chosen. */
  whom: 'Click a team first.',
} as const
/** On a team's card while it is on the road, or at it. */
export const TEAM_IS = { hurt: 'hurt', nobody: 'nobody left', noWay: 'no way there' } as const
/** Over an animal: behind the keepers, asleep, or walking home by itself, and why. */
export const BEAST_IS = { follow: 'Follows the keepers home', asleep: 'Asleep', nobody: 'Nobody in reach: it goes home', enough: 'It has had enough: it goes home' } as const
/** By a gate the pointer is on. */
export const GATE_IS = { open: 'Shut it', shut: 'Open it', broken: 'Broken' } as const
/** Beside the counts, at the top and on the bill. */
export const COUNT_WORD = { dead: 'dead', men: 'of ours hurt' } as const
/** On the bill, under one that was led home. */
export const NO_DART = 'home, no dart'
/** Once nothing is loose any more (day-3, D96: "25 seconds of only looking at people walking"). */
export const LEAVE_REST = 'Go back'
