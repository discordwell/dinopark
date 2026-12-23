/**
 * Which animals the screen draws a pair of eyes for, and in what tone, pure of the kit so the measuring tools
 * (tools/actors/stuck.ts) read the same rule in Node that actors.ts draws by.
 */
import type { EntityView, Glint } from '../../contract/view.ts'
import { EYES } from '../../core/data/look.ts'

const STILL: ReadonlySet<string> = new Set(EYES.still)
const DRESSING: ReadonlySet<string> = new Set(EYES.dressing)

/** Whether an animal at `e` faces `you` within EYES.facingDegrees (its own place: on top of you it does). */
export function facesYou(e: EntityView, you: { x: number; z: number }): boolean {
  const to = { x: you.x - e.at.x, z: you.z - e.at.z }
  const gap = Math.hypot(to.x, to.z)
  return gap < 1e-6 || (Math.sin(e.facing) * to.x + Math.cos(e.facing) * to.z) / gap >= Math.cos((EYES.facingDegrees * Math.PI) / 180)
}

/**
 * Round seven (05 rule 4; stranger J: "teal when watching and orange when coming"): what an animal's eyes show you,
 * from what the rules make of you (`kind`, the view's glint) and its clip. The player counts the pairs against the brass,
 * so a pair is drawn only for what a round can drop or what will charge, facing you, within EYES.showMetres: a raptor
 * asleep or feeding shows a dim pair (`still`); risen and warning, or looking up, teal (`look`); coming, amber.
 * Compies and gallimimus are dressing (05 section 10) and show none. home/rooms: one asleep in its pen has its eyes shut.
 */
export function eyeTone(e: EntityView, kind: Glint['kind'] | undefined, facing: boolean, gap: number): 'still' | 'look' | 'coming' | null {
  if (!facing || gap > EYES.showMetres || e.clip === 'death' || e.clip === 'sleep' || DRESSING.has(e.asset)) return null
  if (kind === 'marked') return e.clip === 'warn' ? 'look' : 'coming'
  if (kind === 'look') return 'look'
  return STILL.has(e.asset) ? 'still' : null
}
