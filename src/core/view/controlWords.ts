/**
 * Every word on the control screen. What a team is, what it fires, one button, and the names the player gave his animals. A number of
 * seconds says so and says of what: over animals and trucks alone, people who had never seen the game took it for health, metres or shots (2026-12-28).
 */
import type { Death } from '../control/state.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { BUTTON } from './fbWords.ts'

/** On every team's card, whichever house it answers from; two of them are told apart by a numeral. */
export const TEAM_WORD = 'Guards'
/** Under the cart of those who fetch an animal once it is quiet or asleep: whom they go to, by themselves. As a name alone, in capitals, it was pressed like the guards' (2026-12-30). */
export const KEEPERS_GO = (to: string): string => `Keepers go to ${to}`
/** Over a number of seconds, with a clock beside it: what happens when they are over. The first four by what an animal is about to do (core/control/forecast.ts), then how it is stopped, and when those he would send could fire. */
export const WILL = { has: 'Attacks in', bolts: 'Charges in', men: 'Attacks guards in', out: 'Gone in', stun: 'Asleep in', lethal: 'Dead in', guards: 'Guards in' } as const
/** Under the one ring there is: how many stand too near the animal. "8 guests" and two rings of "13 guests": sent away, in danger, or something to click? (two players, 2026-12-31). */
/** `told`: they are on their way, and he can do no more for them. "13 in danger" beside a button that said "already leaving" was the worst moment of two games. */
export const STILL_IN = (guests: number, told = false): string => `${guests} ${told ? 'leaving' : 'in danger'}`
/** The owner's, 2026-12-17: "you can pick between stun gun vs lethals". The day's own two words for them. */
export const ARMS_WORD = { stun: BUTTON.stun, lethal: BUTTON.lethal } as const
/** Under each of the two: what becomes of the animal. */
export const ARMS_SMALL = { stun: 'it sleeps', lethal: 'it dies' } as const
/** The key of each, over its own button (the owner's, 2026-12-27, of darts and live rounds: "you'd better switch to lethal fast"). One key stood over both and changed between them: pressed to confirm Stun, it sent the guards to kill (2026-12-29). */
export const ARMS_KEY = { stun: 'S', lethal: 'L' } as const
/** Under it whom it sends away now, by the animal they stand near; while it fills, when it can be pressed again; and what it is for where nobody is left. */
export const CLEAR = { says: 'Clear', key: 'C', small: 'send guests away', near: (it: string): string => `guests near ${it}`, ready: (seconds: number): string => `ready in ${seconds} s`, /** Pressed a moment early: it counts as soon as it can. */ queued: (seconds: number): string => `clears in ${seconds} s`, nobody: 'nobody is near', harmless: (it: string): string => `${it} hurts nobody`, leaving: 'already leaving' } as const
/** `it`: what is out. */
export const CALLS = {
  /** The first time anybody sits here, over a team's card until one has been sent. */
  send: (it: string): string => `Click ${it} to send guards.`,
  /** One that only eats leaves: over the button that clears. */
  quiet: (it: string): string => `Clear the guests around ${it}. Keepers then bring it back.`,
} as const
/** On a team's card, before the seconds till it has whom it was sent to; without a name it was sent to a place. "There in 34 s" stood beside two other countdowns (26 of the strangers' pictures, 2026-12-29). */
export const REACH_IN = (name?: string): string => (name ? `reach ${name} in` : 'arrive in')
/** The same of a team that is not sent yet, after the same number: as "reach in", and as "61 s to Millie", it was read as if they drove already (three players, 2026-12-31). */
export const FAR_TO = (name: string): string => `if sent to ${name}`
/** In place of it, for some seconds after the number has grown: why. It grows for nothing else. */
export const LATER = { turned: (name: string, seconds: number): string => `${name} moves away: +${seconds} s`, guns: 'changing guns', runsOn: (name: string): string => `${name} moves away` } as const
/** Once they have had it in reach there is no number any more, but what they are doing. */
export const DOES = { fires: (name: string): string => `firing at ${name}`, waits: (name: string): string => `${name} is falling asleep`, follows: (name: string): string => `following ${name}` } as const
/** On a team's card while it is on the road, or at it; `late`: what they would go for is out of the park before that. Whoever is hurt is there again at the next alarm (core/control/escape.ts); `gone`: in the great one, where they fall one after another. */
export const TEAM_IS = { nobody: 'all hurt', till: 'back next alarm', gone: 'no answer', noWay: 'no route', late: 'too late' } as const
/** Under an animal, by what it is about: behind the keepers, asleep, or walking home by itself. */
export const BEAST_IS = { follow: 'Following the keepers', asleep: 'Asleep', in: 'Returning to its pen' } as const
/** By one that is shot at with darts, while those that are in are too few (jobs-3, 2026-12-29: two dots beside the seconds said it, and he sent the guards on after one): how many more it is, and not how many its kind takes. */
export const NEEDS_DARTS = (n: number): string => `needs ${n} dart${n > 1 ? 's' : ''}`
/** By a gate the pointer is on. */
export const GATE_IS = { open: 'Shut it', shut: 'Open it', broken: 'Broken' } as const
/** What the bill says of the deaths (R450): who, how many, and what could have been done, as a fact. No line praises him where nobody died. `team`: as its card has it. */
export const DEATH_SAYS = (d: Death, name: string, team: string, n = 1): string => ((who) => (d.fault === 'hard' ? `${who}. ${team} had ${d.seconds === 1 ? '1 second' : `${d.seconds} seconds`} to kill it${d.darts ? ', but were set to Stun' : ''}.`
  : d.fault === 'little' ? `${who} before guards could arrive.` : `${who}. ${d.metres === undefined ? 'No guards were ready.' : `Nearest guards: ${squares(d.metres)} away.`}`))(`${name} killed ${n === 1 ? 'a guest' : `${n} guests`}`)

/** A distance as he builds in it. */
const squares = (metres: number): string => { const n = Math.max(1, Math.round(metres / CELL_WORLD_METRES)); return n === 1 ? '1 square' : `${n} squares` }
/** On the bill, under the money, where somebody died: what that costs besides (running/weight.ts). "4 dead, $0" read as cheap (2026-12-28). */
/** `share`: less than nothing where a good end brings more. */
export const GUESTS_AWAY = (share: number, months: number): string => `${share < 0 ? '+' : '−'}${Math.round(Math.abs(share) * 100)}% guests for ${months === 1 ? '1 month' : `${months} months`}`
/** On the closing card. It had stood on the screen itself as well while an animal still walked home, and nobody could say what it would do (a player of 2026-12-31). */
export const LEAVE_REST = 'Go back'
