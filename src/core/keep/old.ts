/** The games of older versions kept in old/ (tools/keep-old.ts writes them, old.test.ts opens them): what one is, and what of each part a player would miss. */
import type { BreachState } from '../../contract/breach.ts'
import type { IsleRun } from '../areas/run.ts'
import { cashOf, type Run } from '../running/state.ts'
import type { RunLog } from '../running/step.ts'
import { fnv1a } from '../save.ts'
import { isleRunShape } from './isleShape.ts'
import { NIGHT_IS } from './nightKeep.ts'
import { fightShape, runShape } from './runShape.ts'
import type { ZooKept } from './zooKeep.ts'

/** A print of every shape there is: another one is another game to keep. */
export const shapesNow = fnv1a([runShape.is, isleRunShape.is, fightShape.is, NIGHT_IS].join())

export interface Kept {
  /** What lay in the browser: the page's own text (src/game/app/gameSave.ts), a `Saved`. */
  readonly save: string
  readonly facts: object
}
export interface Saved {
  readonly rules?: unknown
  readonly stands: { readonly at: 'zoo'; readonly zoo?: ZooKept; readonly log?: RunLog } | { readonly at: 'island'; readonly isle: string } | { readonly at: 'night'; readonly isle: string; readonly night: string }
}
export type Part = 'zoo' | 'closing' | 'escape' | 'island' | 'islandEscape' | 'night'
export interface OldGame {
  /** Of the version that wrote it; absent in those from before there were shapes. */
  readonly shapes?: string
  readonly parts: Readonly<Record<Part, Kept>>
}

const cents = (m: number): number => Math.round(m * 100) / 100
export const factsOfZoo = (r: Run): object => ({
  tick: r.tick, stage: r.stage, day: r.park.day, cashM: cents(cashOf(r)), animals: r.park.pens.map((p) => p.name), pieces: r.park.decor?.length ?? 0, lines: r.park.lines?.length ?? 0, coasters: r.park.coasters?.length ?? 0, out: r.escape?.case.pens ?? null,
})
export const factsOfIsle = ({ isle: i, tick, escape }: IsleRun): object => ({
  tick, day: i.day, cashM: cents(i.cashM), areas: i.areas.map((a) => a.id), animals: i.areas.flatMap((a) => a.site.pens.map((p) => p.name)), kin: i.bred.kin.length,
  eggs: i.areas.reduce((n, a) => n + (a.brood?.clutches.length ?? 0), 0), young: i.areas.reduce((n, a) => n + (a.brood?.young.length ?? 0), 0), out: escape?.case.pens ?? null,
})
export const factsOfNight = (b: BreachState): object => ({ tick: b.tick, phase: b.phase, rounds: b.rounds, loose: b.hands?.loose, dead: b.dead, done: b.relaysOn.filter(Boolean).length })
