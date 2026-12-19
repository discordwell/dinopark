/**
 * Round fifteen, R149 (the park's own raptors loose along the way): on the sprawling test park's night 4 with its grounds
 * read, the first-timer never finished. A raptor stalking it from beside the way stepped in and out of earshot of its
 * next job as it warned, so the rounds that job needed rose over the four in the rifle and fell again: it turned for a
 * rack and back at every warning for 46 minutes. The rounds a job needs now count the packs that feed by it.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { ParkGround } from '../../contract/park.ts'
import { groundsAtCut } from '../frontback/grounds.ts'
import { parkStateOf } from '../frontback/night.ts'
import { newRisk } from '../park/newPark.ts'
import { cutAt } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { playNight } from '../../../tools/night-measure.ts'

describe('R149: the first-timer finishes the sprawling night 4 with the park\'s own raptors along the way', () => {
  it('ends inside half an hour', () => {
    const { park } = referencePark('sprawling')
    const grounds: ParkGround[] = groundsAtCut(park).map((g) => ({
      id: g.id, name: g.name, cells: g.cells as ParkGround['cells'], front: g.front as ParkGround['front'],
      back: (g.back >= 0 ? g.back : null) as ParkGround['back'], head: g.head, hunter: g.hunter, out: g.out === 'out',
    }))
    const act: BuildAct = { version: 1, act: 'build', seed: 4 as Seed, park: { ...parkStateOf(park), grounds }, risk: newRisk(), round: 'seriesA' }
    const { final, ticks } = playNight(cutAt(act).act, 'firstTimer')
    expect(final.act, `still in the night after ${(ticks / 1800).toFixed(1)} minutes`).not.toBe('breach')
    expect(ticks / 1800).toBeLessThan(30)
  }, 600_000)
})
