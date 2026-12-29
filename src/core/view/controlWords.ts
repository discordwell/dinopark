/**
 * Every word on the control screen. What a team is, what it fires, one button, and the names the player gave his animals. A number of
 * seconds says so and says of what: over animals and trucks alone, people who had never seen the game took it for health, metres or shots (2026-12-28).
 */
import type { Death } from '../control/state.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { BUTTON } from './fbWords.ts'

/** On every team's card, whichever house it answers from; two of them are told apart by a numeral. */
export const TEAM_WORD = 'Guards'
/** Under the cart of those who fetch an animal once it is quiet or asleep, and are sent by nobody; in capitals, as the names on the map are. */
export const KEEPERS = 'KEEPERS'
/** Over a number of seconds, with a clock beside it: what happens when they are over. The first four by what an animal is about to do (core/control/forecast.ts), then how it is stopped, and when those he would send could fire. */
export const WILL = { has: 'Attacks in', bolts: 'Charges in', men: 'Attacks guards in', out: 'Gone in', stun: 'Asleep in', lethal: 'Dead in', guards: 'Guards in' } as const
/** Under a ring he clears: who is still in it. */
export const STILL_IN = (guests: number): string => (guests === 1 ? '1 guest' : `${guests} guests`)
/** The owner's, 2026-12-17: "you can pick between stun gun vs lethals". The day's own two words for them. */
export const ARMS_WORD = { stun: BUTTON.stun, lethal: BUTTON.lethal } as const
/** Under each of the two: what becomes of the animal. */
export const ARMS_SMALL = { stun: 'it sleeps', lethal: 'it dies' } as const
/** The key that changes from the one to the other: the owner's, 2026-12-27, of darts and live rounds ("you'd better switch to lethal fast"). */
export const ARMS_KEY = 'Space'
export const CLEAR = { says: 'Clear', key: 'C', small: 'send guests away', which: 'click the guests' } as const
/** `it`: what is out. */
export const CALLS = {
  /** The first time anybody sits here, over a team's card until one has been sent. */
  send: (it: string): string => `Click ${it} to send guards.`,
  /** One that only eats leaves: over the button that clears. */
  quiet: (it: string): string => `Clear the guests around ${it}. Keepers then bring it back.`,
} as const
/** On a team's card, before the seconds till it is where it was sent. */
export const THERE_IN = 'there in'
/** On a team's card while it is on the road, or at it. */
export const TEAM_IS = { nobody: 'all hurt', noWay: 'no route' } as const
/** Under an animal, by what it is about: behind the keepers, asleep, or walking home by itself. */
export const BEAST_IS = { follow: 'Following the keepers', asleep: 'Asleep', in: 'Returning to its pen' } as const
/** By a gate the pointer is on. */
export const GATE_IS = { open: 'Shut it', shut: 'Open it', broken: 'Broken' } as const
/** What the bill says of the deaths (R450): who, how many, and what could have been done, as a fact. No line praises him where nobody died. `team`: as its card has it. */
export const DEATH_SAYS = (d: Death, name: string, team: string, n = 1): string => ((who) => (d.fault === 'hard' ? `${who}. ${team} had ${d.seconds === 1 ? '1 second' : `${d.seconds} seconds`} to kill it${d.darts ? ', but were set to Stun' : ''}.`
  : d.fault === 'little' ? `${who} before guards could arrive.` : `${who}. ${d.metres === undefined ? 'No guards were ready.' : `Nearest guards: ${squares(d.metres)} away.`}`))(`${name} killed ${n === 1 ? 'a guest' : `${n} guests`}`)
/** Those that were alike in one line, with how many they were: "4 dead" stood over three lines of one each (2026-12-29). Together they are all who died. */
export function deathLines(deaths: readonly Death[], name: (pen: number) => string, team: (building: number | undefined) => string): readonly { readonly n: number; readonly text: string }[] {
  const alike = new Map<string, Death[]>()
  for (const d of deaths) { const as = DEATH_SAYS(d, name(d.pen), team(d.team)); alike.set(as, [...(alike.get(as) ?? []), d]) }
  return [...alike.values()].map((all) => ({ n: all.length, text: DEATH_SAYS(all[0]!, name(all[0]!.pen), team(all[0]!.team), all.length) }))
}
/** A distance as he builds in it. */
const squares = (metres: number): string => { const n = Math.max(1, Math.round(metres / CELL_WORLD_METRES)); return n === 1 ? '1 square' : `${n} squares` }
/** Beside the counts, at the top and on the bill. */
export const COUNT_WORD = { dead: 'dead', men: (n: number): string => (n === 1 ? 'guard hurt' : 'guards hurt') } as const
/** On the bill, under the money, where somebody died: what that costs besides (running/weight.ts). "4 dead, $0" read as cheap (2026-12-28). */
export const GUESTS_AWAY = (share: number, months: number): string => `−${Math.round(share * 100)}% guests for ${months === 1 ? '1 month' : `${months} months`}`
/** Once nothing is loose any more (day-3, D96: "25 seconds of only looking at people walking"). */
export const LEAVE_REST = 'Go back'
