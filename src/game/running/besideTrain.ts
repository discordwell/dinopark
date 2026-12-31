/**
 * What an animal does while a train goes by its pen (R324), drawn only: which of them answer, where along the track and how
 * well is the rules' (core/frontback/answers.ts), and this makes it seen. A raptor waits crouched at the corner the train
 * comes to, runs beside it along the fence and stands looking after it; a tyrannosaurus comes to the fence and roars; a
 * triceratops charges along with its head down and stops dead; a stegosaurus turns its tail to it and swings; a diplodocus
 * lifts its neck and looks along with the riders. It ends where it stands, and the animal's own day goes on from there.
 */
import { whirlsAt } from '../../assets/looks/brochure/day-pen.ts'
import { animalRoom } from '../../assets/looks/brochure/day-pen.ts'
import type { ClipName } from '../../contract/asset-names.ts'
import { COASTER_RUN, type AnswerKind } from '../../core/data/coaster.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { answerOf, type Answer } from '../../core/frontback/answers.ts'
import { pointAt } from '../../core/frontback/coaster.ts'
import { sideOf, xOf, yOf, type FbPen } from '../../core/frontback/park.ts'
import type { AnimalPose } from '../builder/roam.ts'
import { TEST_TRAIN, type TrainNow } from './coasterHand.ts'

/** Where it is and which way it looks; its day's own, and moved here while a train is by. */
export interface Stands { x: number; z: number; facing: number }
/** Something it cried out in this frame. */
export interface Cry { readonly pen: number; readonly how: 'roar' | 'call'; readonly x: number; readonly z: number }

/** Seconds of the zoo's life before the train comes to it at which it sets off, and for which it looks after it. */
const COMES = 2.1, AFTER = 1.7
/** Squares behind the front of a train its middle is. */
const MIDDLE = 0.75
/** Metres a second at the plan's size: as it comes to the fence, and the most it runs by kind, over what the train's speed is worth to it. */
const HURRIES = 34, KEEPS = 1.08
/** How fast its legs go as it runs, of its own size's pace: it is drawn many times that, and covers a pen in a second. */
const LEGS = 0.6
/** Seconds between two swings of a tail, and those one takes. */
const SWING = { every: 0.95, seconds: 0.72 }
const RUNS: ReadonlySet<AnswerKind> = new Set(['races', 'runs', 'charges', 'flies'])

interface Going { readonly key: string; readonly answer: Answer; /** Seconds since it set off, and since the train was past; null while it is not. */ t: number; past: number | null; cried: boolean; speed: number }

export interface Beside {
  /** The animal of a pen for this frame, moved and posed; null when no train is by and its own day goes on. `life`: seconds of the zoo's, none while it is paused; `page`: the page's, which an empty train goes round by. */
  frame(p: FbPen, at: Stands, trains: readonly TrainNow[], life: number, page: number): AnimalPose | null
  /** What it does now, or null. */
  does(pen: number): AnswerKind | null
  cries(): readonly Cry[]
  begin(): void
}

/** The way the train goes along the side of its fence it waits at, square to that side: how one that is about to run stands. */
function alongFence(run: TrainNow['run'], a: Answer, alongX: boolean): number {
  const p = pointAt(run, a.from), q = pointAt(run, Math.max(a.from + 0.6, a.to))
  return alongX ? Math.atan2(q.x < p.x ? -1 : 1, 0) : Math.atan2(0, q.y < p.y ? -1 : 1)
}

export function createBeside(): Beside {
  const all = new Map<number, Going>()
  let cried: Cry[] = []

  /** The train that is by, or will be in a moment. */
  const coming = (pen: number): ((t: TrainNow) => { readonly train: TrainNow; readonly answer: Answer; readonly s: number } | []) => (train) => {
    const answer = train.answers.find((a) => a.pen === pen)
    // One whose home the train goes through is at the glass (atGlass.ts).
    if (!answer || answer.glass !== undefined) return []
    const s = train.s - MIDDLE, lead = (pointAt(train.run, Math.max(0, answer.from)).v * COASTER_RUN.faster * COMES) / M
    return s > answer.from - lead && s < answer.to + 0.4 ? { train, answer, s } : []
  }

  return {
    begin() { cried = [] },
    cries: () => cried,
    does: (pen) => all.get(pen)?.answer.does ?? null,
    frame(p, at, trains, life, page) {
      const now = trains.flatMap(coming(p.id)).sort((a, b) => (a.s - a.answer.from) - (b.s - b.answer.from)).at(-1)
      let g = all.get(p.id)
      if (now && (!g || g.past !== null || g.key !== now.train.key)) all.set(p.id, (g = { key: now.train.key, answer: now.answer, t: 0, past: null, cried: false, speed: g?.speed ?? 0 }))
      if (!g) return null
      const seconds = g.key === TEST_TRAIN ? page : life
      if (!now && g.past === null) g.past = 0
      if (g.past !== null && (g.past += seconds) > AFTER) { all.delete(p.id); return null }
      g.t += seconds

      const { answer } = g, spec = answerOf(p.species), runs = RUNS.has(answer.does), [long, wide] = animalRoom(p.species)
      const x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M, span = sideOf(p) * M
      const train = now?.train ?? trains.find((t) => t.key === g!.key), s = train ? train.s - MIDDLE : answer.to + 1
      const run = train?.run ?? null, by = run ? pointAt(run, Math.max(0, Math.min(run.long, s))) : null
      // Its ground: as near to the fence as it is wide where it runs along it, and as far as it is long where it faces it: any nearer and the plan draws it small (day-pen.ts).
      const inset = Math.min(span * 0.42, runs ? wide + 1.2 : long + 1), ends = Math.min(span * 0.42, long + 1)
      const inside = (q: { readonly x: number; readonly y: number }): { x: number; z: number; alongX: boolean } => {
        const x = q.x * M - x0, z = q.y * M - z0
        // Along the fence the train is nearest to.
        const off = [x < 0 ? -x : x > span ? x - span : 0, z < 0 ? -z : z > span ? z - span : 0] as const, alongX = off[1] > off[0] || (off[0] === off[1] && Math.abs(z - span / 2) > Math.abs(x - span / 2))
        const keep = (v: number, by_: number): number => Math.min(span - by_, Math.max(by_, v))
        return { x: x0 + keep(x, alongX ? ends : inset), z: z0 + keep(z, alongX ? inset : ends), alongX }
      }
      const best = run ? pointAt(run, runs ? Math.max(answer.from, Math.min(answer.to, s)) : answer.at) : null
      const to = g.past !== null || !best ? { x: at.x, z: at.z, alongX: null } : inside(best)

      // To where it wants to be: at a run while it comes, and beside the train no faster than its kind can.
      const dx = to.x - at.x, dz = to.z - at.z, d = Math.hypot(dx, dz), beside = s >= answer.from
      const most = runs && beside ? Math.max(HURRIES, spec.slow * COASTER_RUN.faster * KEEPS) : HURRIES * (answer.does === 'peers' ? 0.55 : 1)
      const go = d > 0.4 ? Math.min(d, most * seconds) : 0, speed = seconds > 0 ? go / seconds : 0
      g.speed += (speed - g.speed) * Math.min(1, seconds * 14)
      if (go > 0) { at.x += (dx / d) * go; at.z += (dz / d) * go }
      const moving = g.speed > 5 && go > 0
      const watch = by ? Math.atan2(by.x * M - at.x, by.y * M - at.z) : at.facing
      const wants = moving && answer.does !== 'peers' ? Math.atan2(dx, dz) : answer.does === 'swings' ? watch + Math.PI : runs ? (to.alongX === null || !run ? at.facing : alongFence(run, answer, to.alongX)) : watch
      const turn = Math.atan2(Math.sin(wants - at.facing), Math.cos(wants - at.facing)), by_ = whirlsAt(p.species) * seconds
      at.facing += Math.max(-by_, Math.min(by_, turn))

      // What it cries, once as the train is there.
      const near = Math.abs(s - answer.at) < 1.3 || (runs && s > answer.from)
      if (near && !g.cried) { g.cried = true; cried.push({ pen: p.id, how: answer.does === 'roars' ? 'roar' : 'call', x: at.x, z: at.z }) }

      const pose = (clip: ClipName, time = g!.t): AnimalPose => ({ x: at.x, z: at.z, facing: at.facing, clip, held: true, time })
      const small = p.species === 'velociraptor' || p.species === 'dilophosaurus'
      if (moving) return answer.does === 'charges' && beside ? pose('charge', -g.t * LEGS) : pose('run', g.t * LEGS)
      switch (answer.does) {
        case 'races': return pose(g.past !== null || beside ? 'warn' : small ? 'listen' : 'idle')
        case 'roars': return pose(beside || Math.abs(s - answer.at) < 3.2 ? 'roar' : 'idle')
        case 'charges': return pose(g.past !== null ? 'warn' : 'idle')
        case 'swings': {
          const k = g.t % SWING.every
          return Math.abs(s - answer.at) < 3 && k < SWING.seconds ? pose('attack', 0.6 * (1 - k / SWING.seconds)) : pose('warn')
        }
        case 'peers': return pose('roar')
        case 'runs': case 'flies': return pose(g.past !== null ? 'roar' : 'idle')
        default: return pose(near ? 'warn' : 'idle')
      }
    },
  }
}
