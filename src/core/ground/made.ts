/**
 * What is worked out of a night's ground before anyone can walk it: how high it is everywhere, where each build can go, the ways already found. The
 * worker that lays a night works all of it out; written down here it goes to the page with the night, which would else work it out again in the
 * night's first frame, and stand still for it (2026-12-23: seconds, between two legs of the journey). All of it is a memo of the level: with or
 * without it the night is the same.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders, levelNav, navMade } from '../../level/geometry.ts'
import { fieldsMade, fieldsPart, type FieldsPart } from '../breach/way.ts'
import type { ColliderSet } from '../geom/colliders.ts'
import { groundMade, groundPart, type GroundPart } from '../land/ground.ts'
import type { NavGrid } from '../geom/nav.ts'
import { netMade, netPart, type NetPart } from './ways.ts'

export interface NightMade { readonly ground: GroundPart | null; readonly net: NetPart; readonly nav: NavGrid; readonly set: ColliderSet; readonly flat: FieldsPart }

export const nightMade = (level: BreachLevel): NightMade => ({ ground: level.land === undefined ? null : groundPart(level.land), net: netPart(level), nav: levelNav(level), set: levelColliders(level), flat: fieldsPart(level) })

/** On the page: the level has all of it from the first. In this order, for the net is found by the ground. */
export function haveMade(level: BreachLevel, { ground, net, nav, set, flat }: NightMade): void {
  if (level.land !== undefined && ground !== null) groundMade(level.land, ground)
  netMade(level, net)
  navMade(level, nav, set)
  fieldsMade(level, flat)
}

/** The buffers in it, to be handed over and not copied. */
export const buffersOf = (made: NightMade): ArrayBuffer[] => {
  const all = new Set<ArrayBuffer>()
  const into = (v: unknown): void => {
    if (ArrayBuffer.isView(v)) all.add(v.buffer as ArrayBuffer)
    else if (Array.isArray(v)) v.forEach(into)
  }
  for (const part of [made.ground, made.net, made.nav, made.set, ...made.net.fields, made.flat]) if (part !== null) Object.values(part).forEach(into)
  return [...all]
}
