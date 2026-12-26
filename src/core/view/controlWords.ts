/**
 * Every word on the control screen: the units' three, the switch's two, one button, and the names the player
 * gave their animals. Money is a number and people are counted by their pictures.
 */
import type { UnitKind } from '../control/state.ts'
import { BILL } from '../data/control.ts'
import { BUTTON } from './fbWords.ts'

export const CREW_WORD: Readonly<Record<UnitKind, string>> = { keepers: 'Keepers', team: 'Station', helicopter: 'Helicopter' }
/** Before a park has its first station the lab's own men answer, from the lab. */
export const LAB_CREW = 'Lab'
/** On the island's landing, before it has a station: the command center's own men. */
export const GUARDS = 'Guards'
/** The owner's, 2026-12-17: "you can pick between stun gun vs lethals". The day's own two words for them. */
export const ARMS_WORD = { stun: BUTTON.stun, lethal: BUTTON.lethal } as const
/** What each does, with the pointer left on it: four players asked why the one that loses the animal costs more. */
export const ARMS_DOES = { stun: 'Puts it to sleep, for keepers to lead home. A small one takes one dart, a large one three or four', lethal: 'Quicker and from further off. You pay for the animal' } as const
/** What each unit does, with the pointer left on it (co-new-2 never learned what the lab's truck does that the keepers do not). */
export const CREW_DOES: Readonly<Record<UnitKind, string>> = {
  keepers: 'Two on a cart nobody hears. They lead home what is calm, and fetch what sleeps. They dart small ones only',
  team: 'Four with guns, by truck. They put any of them to sleep, and rope it, slower than keepers do',
  helicopter: 'Four with guns, set down wherever you say',
}
/**
 * The first time anybody sits here, over each unit's card until one has been sent: the crew on the radio, what a click does
 * and what each of them is for (two players of 2026-12-23 found both by trying, and one never learned what the keepers
 * do). `it`: what is out.
 */
export const CREW_CALLS = {
  keepers: (it: string): string => `Keepers here. Once ${it} sleeps or calms down, we lead it home.`,
  /** One that only eats leaves, before anything was sent at it (crew.ts wouldFollow). */
  feeds: (it: string): string => `Keepers here. ${it} only wants to eat. Leave the trucks and send us: it follows us home, with no dart.`,
  /** The same one, once a truck has made it run. */
  scared: (it: string): string => `That frightens ${it}. Send them away from it, and us in: it still follows us home.`,
  lab: (it: string): string => `Lab here, with darts. Click us, then click ${it}.`,
  guards: (it: string): string => `Guards here, with darts, or bullets if you say so. Click us, then click ${it}.`,
  station: (it: string): string => `Station here, with darts, or bullets if you say so. Click us, then click ${it}.`,
  helicopter: (it: string): string => `Up here. Click us, then ${it}, or any ground you want us on.`,
  /** The one that was clicked. */
  chosen: (it: string): string => `Now click ${it}. Or a place on the ground, and we wait there.`,
  /** Men sent at one that runs, once it has kept out of their reach for a while: the thing that catches it (commanders.ts). */
  outrun: (it: string): string => `${it} outruns us. Click us, then the ground where it is going, and we wait for it there.`,
  /** The animal clicked with nobody chosen. */
  whom: 'Click one of us first.',
} as const
/** Under each of the two on the bar: what it means to choose it; and where nobody is left who could fire (day-4, D149: "LETHAL grey and no word why"). */
export const ARMS_SMALL = { stun: 'it sleeps', lethal: 'you pay for it', nobody: 'nobody left to fire' } as const
/** Under men who were sent at an animal and do nothing to it: what they wait for (day-2, 2026-12-24: guards stood beside a runner for twenty seconds, and nothing said why). */
export const CREW_WAITS = {
  far: { stun: 'Too far for a dart', lethal: 'Too far' },
  blocked: 'No clear shot',
  lost: 'Lost sight of it',
  runs: 'It runs from us',
} as const
/** Under the men whose darts are in it (day-3, D79: he did not know whether the first had worked). */
export const CREW_HIT = {
  soon: 'It is hit. A moment, and it sleeps',
  slows: 'That is enough. A moment, and it calms down',
  more: (n: number, of: number): string => `${n} of ${of} darts are in`,
} as const
/** Under the men who fire (day-4, D129: he never learned what makes a dart hit): after a miss, by how the animal went (standing, walking, running); and once, of one that does not know of them. */
export const CREW_AIMS = { sure: 'It has not seen us: a sure shot', missed: ['Missed. Once more', 'It moved. Wait till it stands', 'It ran. Wait till it stands'] } as const
/** Under an animal that walks home by itself: why. */
export const GOES_HOME = { nobody: 'Nobody near: it goes home', enough: 'It has had enough: it goes home', gate: 'Quiet by its gate: it goes in' } as const
/** Beside how many lie on the ground: nobody dies of a small escape (isle-4b read the number for an hour and did not know). */
export const HURT_WORD = { guests: 'hurt', men: 'of ours hurt' } as const
/** And what the alarm does and costs. */
export const EVACUATE_DOES = `Everybody leaves by the gate, to be out of its way. Each guest sent home costs $${Math.round(BILL.sentHome * 1000)}K while it is loose`
/** On its button: before it is pressed who would go and what each costs; then how many are still here (day-4, D125: "Do not know whether it did anything"). */
export const EVACUATE_SMALL = { asks: (n: number): string => `${n} ${n === 1 ? 'guest' : 'guests'}, $${Math.round(BILL.sentHome * 1000)}K each`, left: (n: number): string => (n ? `${n} still here` : 'All out') } as const
/** Once nothing is loose any more: he need not watch what sleeps carried home, and people walk to the gate (day-3, D96: "25 seconds of only looking at people walking"). */
export const LEAVE_REST = { says: 'Leave the rest to them', does: 'Nothing is loose any more. The keepers bring home what sleeps, and it all ends as it would with you here' } as const
/** The owner's, 2026-12-19, of the full one: "You can trigger a full evacuation alarm". */
export const EVACUATE = 'Evacuate'
