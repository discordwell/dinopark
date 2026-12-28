/**
 * What he sees from the front seat answers him (R405), drawn only: an animal he comes by lifts its head and turns to him; one that knows him since the
 * night (R389) knows him from much further off, looks after him all along and calls to him once; and whoever stands at a rail waves. An animal the train
 * itself stirs, or one at the glass, has its own way already (running/besideTrain.ts, atGlass.ts), and one that sleeps sleeps.
 */
import type { GuestView } from '../../contract/view.ts'
import type { AnimalPose } from '../builder/roam.ts'

/** Metres off at which an animal looks up, and one that knows him; and from which that one calls. */
const LOOKS = 62, KNOWS = 135, CALLS = 80
/** How fast a head comes round to him, and away again: shares a second. */
const TURNS = 2.2
/** Metres off at which people wave, and how high they may stand: whoever rides himself is let be. */
const WAVES = 40, STANDS = 3.6
/** What it is about when it can look up. */
const FREE: ReadonlySet<string> = new Set(['eat', 'idle', 'listen', 'sniff', 'graze'])
const LISTENS: ReadonlySet<string> = new Set(['listen', 'sniff'])

interface At { readonly x: number; readonly z: number }
export interface SeatAnswers {
  /** Turns them to him in `poses`; `known`: the pens of those that know him. Gives back whoever calls to him now. */
  animals(poses: Map<string, AnimalPose>, eye: At, known: ReadonlySet<number>, seconds: number): readonly { readonly pen: number; readonly x: number; readonly z: number }[]
  people<G extends GuestView & { readonly y?: number; readonly sits?: true }>(guests: readonly G[], eye: At): readonly G[]
  /** He is up again: the next ride is a new one. */
  over(): void
}

export function createSeatAnswers(): SeatAnswers {
  const share = new Map<string, number>(), called = new Set<number>()
  return {
    animals(poses, eye, known, seconds) {
      const calls: { pen: number; x: number; z: number }[] = []
      for (const [key, p] of poses) {
        const pen = Number(key.split(':')[1]), knows = known.has(pen), dx = eye.x - p.x, dz = eye.z - p.z, far = Math.hypot(dx, dz)
        const near = FREE.has(p.clip) && far < (knows ? KNOWS : LOOKS), was = share.get(key) ?? 0, k = Math.max(0, Math.min(1, was + (near ? 1 : -1) * TURNS * seconds))
        if (k <= 0) { share.delete(key); continue }
        share.set(key, k)
        if (!FREE.has(p.clip)) continue
        const to = Math.atan2(dx, dz) - p.facing, e = k * k * (3 - 2 * k)
        poses.set(key, { ...p, facing: p.facing + Math.atan2(Math.sin(to), Math.cos(to)) * e, clip: e < 0.35 ? p.clip : LISTENS.has(p.clip) ? 'listen' : 'idle', held: true })
        if (knows && k >= 1 && far < CALLS && !called.has(pen)) { called.add(pen); calls.push({ pen, x: p.x, z: p.z }) }
      }
      return calls
    },
    people: (guests, eye) => guests.map((g) => {
      const dx = eye.x - g.x, dz = eye.z - g.z
      // Not everybody: one in four goes on looking at what he came to see.
      // And whoever sits, sits: those behind him in his own jeep got up and waved at him.
      return g.clip === undefined || g.sits || (g.y ?? 0) > STANDS || dx * dx + dz * dz > WAVES * WAVES || Math.abs(Math.floor(g.x * 3 + g.z * 5)) % 4 === 0 ? g : { ...g, clip: 'wave' as const, facing: Math.atan2(dx, dz) }
    }),
    over() { share.clear(); called.clear() },
  }
}
