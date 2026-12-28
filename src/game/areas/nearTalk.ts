/** What he hears of the people he walks among (R444): the one nearest before him says what is in his mind just now, the words his card has; once, and then somebody else. */
import type { Party } from '../../core/running/state.ts'

export interface Near { readonly party: Party; readonly x: number; readonly z: number; readonly y: number }
export interface Talk { readonly text: string; readonly at: { readonly x: number; readonly y: number; readonly z: number } }

/** Metres from which one hears it, how far to the side of the way he looks (the cosine), seconds it stands, how long it is quiet after, and how long till the same words may be said again. */
const HEARS = { near: 5, holds: 8, side: 0.6, says: 4.2, quiet: 2.5, again: 90 } as const
/** Over the head of whoever says it, metres from his feet. */
const OVER = 2.05

export function createNearTalk(): { frame(seconds: number, him: { readonly x: number; readonly z: number } | null, yaw: number, all: () => readonly Near[], words: (p: Party) => string): Talk | null } {
  let now: { readonly id: number; readonly text: string; left: number } | null = null, quiet = 1.2, clock = 0
  const said = new Map<string, number>()
  return {
    frame(seconds, him, yaw, all, words) {
      clock += seconds
      if (!him) { now = null; quiet = 1.2; return null }
      if (!now && (quiet -= seconds) > 0) return null
      const people = all(), off = (p: Near): number => Math.hypot(p.x - him.x, p.z - him.z)
      if (now) {
        const who = people.find((p) => p.party.id === now!.id)
        if ((now.left -= seconds) <= 0 || !who || off(who) > HEARS.holds) { now = null; quiet = HEARS.quiet; return null }
        return { text: now.text, at: { x: who.x, y: who.y + OVER, z: who.z } }
      }
      const before = people.filter((p) => { const d = off(p); return d < HEARS.near && d > 0.3 && p.party.doing !== 'ride' && ((p.x - him.x) * Math.sin(yaw) + (p.z - him.z) * Math.cos(yaw)) / d > HEARS.side }).sort((a, b) => off(a) - off(b))
      for (const p of before) {
        const text = words(p.party)
        if (!text || clock - (said.get(text) ?? -Infinity) < HEARS.again) continue
        said.set(text, clock)
        now = { id: p.party.id, text, left: Math.max(HEARS.says, text.length / 16) }
        return { text, at: { x: p.x, y: p.y + OVER, z: p.z } }
      }
      return null
    },
  }
}
