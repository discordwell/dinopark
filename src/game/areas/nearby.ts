/**
 * The zones round him who walks in his park, or rides over it in a cabin (R444, notes/design/13 "From zone to zone"): those near enough stand there themselves, with everybody in them, and the others are
 * the still ones of around.ts. One comes to stand there far off, or while he looks another way, and only once what he would see of it is made; so nothing springs up before him. Near him each he sees is drawn
 * in every picture; farther off, and behind him, they take turns, and one he turns round to is drawn in the picture he first sees it in. Which zone he is in makes no difference to any of them: at the line nothing begins and nothing ends.
 */
import { areaUnder, zonesOn, type Isle } from '../../core/areas/state.ts'
import { SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { colOf, rowOf } from '../../core/data/squares.ts'

export const ROUND = {
  /** Metres from him to the nearest ground of a zone at which it comes to stand there while he does not look, and at which it does all the same. */
  comes: 330, surely: 270,
  /** And at which it is a still one again, unseen, and all the same. */
  goes: 400, gone: 480,
  /** Nearer than this it is drawn in every picture he sees any of it in, and he may go on into it: its ground is read. */
  near: 110,
  /** And nearer than this in any: whoever is about there may stand in his way. */
  touch: 8,
} as const

export interface Round { readonly id: HeartId; /** From him to its nearest ground, metres; 0 where he is in it. */ readonly metres: number }
interface At { readonly x: number; readonly z: number }
/** All his zones by how far they are from a place of the island, the nearest first. */
export function zonesRound(isle: Pick<Isle, 'areas'>, at: At): readonly Round[] {
  const off = (v: number, from: number): number => Math.max(0, from - v, v - from - SQUARE_M)
  return zonesOn(isle).map(({ id, squares }) => ({ id, metres: Math.min(...squares.map((q) => Math.hypot(off(at.x, colOf(q) * SQUARE_M), off(at.z, rowOf(q) * SQUARE_M)))) })).sort((a, b) => a.metres - b.metres)
}

/** Metres past the line at which he is in the next zone: he may stand on the line and turn round, and nothing goes to and fro. */
const PAST = 1.5
/** The zone he is in at a place of the island, who was in that one: the next as soon as he is well past the line, and the same over land that is nobody's. */
export function zoneNow(isle: Pick<Isle, 'areas'>, was: HeartId, at: At): HeartId {
  const to = areaUnder(isle, at)?.id
  return to === undefined || to === was || [[PAST, 0], [-PAST, 0], [0, PAST], [0, -PAST]].some(([dx, dz]) => areaUnder(isle, { x: at.x + dx!, z: at.z + dz! })?.id === was) ? was : to
}

/** Seconds since a zone was drawn last: of the page, of what lives, and of the island's clock. */
export interface Passed { readonly seconds: number; readonly life: number; readonly ran: number }
/** `at`: null where it stands in this picture as it was drawn in the one before. */
export interface Living extends Round { readonly at: Passed | null }
export interface Nearby {
  /** Those that live round him in this picture, but for the one he is in. `ready`: what he would see of it is made; `sees`: some of it is in his sight. */
  /** `detail`: what this computer can have of it (gfx/even/levers.ts): the metres within which each he sees is drawn in every picture, and the share of the way out to which they live. */
  frame(s: { readonly isle: Pick<Isle, 'areas'>; readonly at: At; readonly active: HeartId; readonly passed: Passed; ready(id: HeartId): boolean; sees(id: HeartId): boolean; readonly detail?: { readonly near: number; readonly lives: number } }): readonly Living[]
  /** He is up again. */
  over(): void
}
const NONE: Passed = { seconds: 0, life: 0, ran: 0 }
const more = (a: Passed, b: Passed): Passed => ({ seconds: a.seconds + b.seconds, life: a.life + b.life, ran: a.ran + b.ran })

export function createNearby(): Nearby {
  /** Those that stand there, and how long each has waited for its turn. */
  let up = new Map<HeartId, Passed>(), first = true
  return {
    frame({ isle, at, active, passed, ready, sees, detail: { near, lives } = { near: ROUND.near, lives: 1 } }) {
      const all = zonesRound(isle, at), next: typeof up = new Map()
      for (const { id, metres } of all) {
        // The one he was in till now has been drawn in every picture, as he goes back into it too.
        if (id === active) { next.set(id, NONE); continue }
        const was = up.get(id)
        // One he sees stays for as long as it ever would: what a slow computer gives up goes while he looks away.
        if (was ? metres < ROUND.goes * lives || (metres < ROUND.gone && sees(id)) : ready(id) && (first ? metres < ROUND.comes * lives : metres < ROUND.surely * lives || (metres < ROUND.comes * lives && !sees(id)))) next.set(id, more(was ?? NONE, passed))
      }
      const others = all.filter((z) => z.id !== active && next.has(z.id))
      // One that has just come is drawn at once, and one a picture; of the rest far off the one that has waited longest.
      const each = (z: Round): boolean => z.metres < ROUND.touch || (z.metres < near && sees(z.id))
      const comes = others.find((z) => !up.has(z.id)), far = others.filter((z) => !each(z)), waits = comes ?? far.reduce<Round | undefined>((a, z) => (a && next.get(a.id)!.seconds >= next.get(z.id)!.seconds ? a : z), undefined)
      const out = others.flatMap((z): Living[] => {
        if (!up.has(z.id) && z !== comes && !first) { next.delete(z.id); return [] }
        const due = first || z === waits || (each(z) && up.has(z.id)), t = next.get(z.id)!
        if (due) next.set(z.id, NONE)
        return [{ ...z, at: due ? t : null }]
      })
      up = next
      first = false
      return out
    },
    over() { up = new Map(); first = true },
  }
}

/** What has to be made before a zone can stand there, a little in each picture: `steps` makes one of them a piece at a time. */
export interface Makes {
  /** Goes on for so many milliseconds, the first of these first. */
  frame(ids: readonly HeartId[], steps: (id: HeartId) => Generator<undefined, void>, ms: number): void
  ready(id: HeartId): boolean
  over(): void
}
export function createMakes(): Makes {
  const done = new Set<HeartId>()
  let now: { readonly id: HeartId; readonly steps: Generator<undefined, void> } | null = null
  return {
    frame(ids, steps, ms) {
      const from = performance.now()
      for (const id of ids) {
        if (done.has(id)) continue
        if (now?.id !== id) now = { id, steps: steps(id) }
        for (;;) {
          if (performance.now() - from > ms) return
          if (now.steps.next().done) break
        }
        done.add(id)
        now = null
      }
    },
    ready: (id) => done.has(id),
    over() { done.clear(); now = null },
  }
}
