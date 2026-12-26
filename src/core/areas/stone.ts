/**
 * The stone for the men a night has cost (R390): on the morning after, the mason offers one with their names, for nothing. A player had wanted to put
 * them up himself and found animals only, so a dinosaur stood there with four names on its plate (day-4, 2026-12-26). It is offered once, for that day; told yes it
 * lies in a crate in whichever area he looks at until it stands somewhere, and is then a piece like any other that is never lost. It draws nobody and nobody asks for it.
 */
import type { FbPark, FbPiece } from '../frontback/park.ts'
import type { Isle } from './state.ts'

export interface StoneAsked {
  readonly names: readonly string[]
  /** The island's day on whose morning it was offered. */
  readonly on: number
  /** He has said yes: it waits to be stood somewhere. */
  readonly yes?: true
}

/** Its number while it lies in no area's own crates: pieces count from one. */
export const STONE_BOX = 0

const without = ({ stone: _, ...isle }: Isle): Isle => isle
/** Offered for these; the names of one that was never set up go on it too. */
export const stoneFor = (isle: Isle, names: readonly string[], on: number): Isle =>
  (names.length ? { ...isle, stone: { names: [...(isle.stone?.yes ? isle.stone.names : []), ...names], on } } : isle)
/** Null where none is offered, or he has said yes already. */
export const stoneAnswered = (isle: Isle, yes: boolean): Isle | null =>
  (!isle.stone || isle.stone.yes ? null : yes ? { ...isle, stone: { ...isle.stone, yes } } : without(isle))
/** Nobody asks twice: with the next morning an offer that had no answer is over. */
export const stoneDawn = (isle: Isle): Isle => (isle.stone && !isle.stone.yes && isle.stone.on < isle.day ? without(isle) : isle)

/** An area's ground with the stone among its crates, while it waits. */
export const withStone = <P extends Pick<FbPark, 'crated'>>(isle: Pick<Isle, 'stone'>, site: P): P =>
  (isle.stone?.yes ? { ...site, crated: [...(site.crated ?? []), { id: STONE_BOX, kind: 'stone', spot: 0, turn: 'south', look: 0, ink: 0, day: isle.stone.on, names: isle.stone.names } satisfies FbPiece] } : site)
/** It stands on this ground: a piece of it with a number of its own, and none waits any more. */
export function stoneStands(isle: Isle, site: FbPark): { readonly isle: Isle; readonly site: FbPark } {
  const id = site.nextPiece ?? 1
  return { isle: without(isle), site: { ...site, nextPiece: id + 1, decor: site.decor?.map((p) => (p.id === STONE_BOX ? { ...p, id } : p)) } }
}
