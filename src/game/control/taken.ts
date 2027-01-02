/**
 * What a press or a key is at each moment of the control screen, from the first of the chair's turn to it to the last of its turn back. The glass takes keys from the moment it takes clicks: a key had counted only once
 * it stood still. And what is pressed while the chair turns is never refused: five of ten players pressed the red line once more, which was being obeyed, and heard a dull "no" (2027-01-02).
 */
import { BEATS } from './turn.ts'

/** `fetch`: nothing is loose any more, and what sleeps is loaded and driven off. */
export type Beat = 'there' | 'fight' | 'fetch' | 'bill' | 'back'
/** `glass`: it is for this screen. `turns`: the chair is on its way, there or back. `seen`: enough of the loading. `read`: he has read the closing card. null: too soon after that came up to be meant for it. */
export type Taken = 'glass' | 'turns' | 'seen' | 'read' | null
/** Seconds from what a player sees to the click it brings. */
export const REACTS = 0.4
/** `t`: seconds into the beat. */
export const takenAs = (beat: Beat, t: number): Taken =>
  beat === 'fight' || (beat === 'there' && t >= BEATS.into[0]) ? 'glass' : beat === 'there' || beat === 'back' ? 'turns' : beat === 'fetch' ? 'seen' : t >= REACTS ? 'read' : null
/** Heard of a press while the chair turns: that it has been. */
export const TURNS_SOUND = 'ui.click'
