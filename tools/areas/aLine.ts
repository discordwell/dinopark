/** The gondola a good scripted builder would lay over an area of a scripted island (running/lineBuilders.ts), as the act that lays it; it is opened by another. */
import type { Breeds } from '../../src/core/areas/breeders.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { lent } from '../../src/core/areas/site.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import type { Action } from '../../src/core/frontback/actions.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'

export type Laying = Omit<Extract<Action, { type: 'line'; do: 'lay' }>, 'set'>
export function aLine(seed: number, days: number, area: string, breeds: Breeds = 'none'): Laying {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { breeds }).isle, at = isle.areas.find((a) => a.id === area)
  const line = at && goodLine(lent(at), createRng(3), 30)
  if (!line || line.type !== 'line' || line.do !== 'lay') throw Error(`no line worth laying over ${area}`)
  const { set: _set, ...laying } = line
  return laying
}
