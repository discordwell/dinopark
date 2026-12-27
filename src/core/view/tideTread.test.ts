/** 408 (playtest far-8: "the heavy tread always comes with the same far call, always 0.225, wherever I am: after the third time I do not believe it"): what treads is somewhere, is heard from there, and calls when it calls. */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { TideLevel } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { tideMoments } from './tideView.ts'

it('the treads come at their own time, from nearer and from farther', () => {
  const act = oneNight('compact'), gate = act.level.way!.town.gate.at, you = act.breach.player.at
  const way = [{ x: you.x - 300, z: you.z + 10 }, { x: you.x + 300, z: you.z + 10 }]
  const level = { ...act.level, tide: { way, kinds: ['velociraptor', 'dilophosaurus', 'tyrannosaurus'], prints: [] } as unknown as TideLevel, way: { ...act.level.way!, town: { ...act.level.way!.town, gate: { ...act.level.way!.town.gate, at: { x: you.x - 20, z: gate.z } } } } } as BreachLevel
  const calls: number[] = [], treads: { readonly at: number; readonly far: number }[] = [], seen = new Set<string>()
  for (let t = 0; t < 420 * TICK_HZ; t += 3) {
    const b = { ...act.breach, opening: null, phase: 'crossing', tick: (3000 + t) as Tick, actors: act.breach.actors.filter((a) => a.pack === null), prowl: [], player: { ...act.breach.player, underground: null, inside: null }, tide: { up: 3000 as Tick } } as unknown as BreachState
    for (const m of tideMoments(level, b)) {
      if (seen.has(m.key)) continue
      seen.add(m.key)
      if (m.key.startsWith('tide:call')) calls.push(t / TICK_HZ)
      if (m.key.startsWith('tide:tread')) treads.push({ at: t / TICK_HZ, far: distance(m.cue.at!, you) })
    }
  }
  expect(calls.length).toBeGreaterThan(10)
  expect(treads.length).toBeGreaterThan(5)
  const far = treads.map((x) => x.far)
  expect(Math.max(...far) - Math.min(...far), 'metres between the nearest and the farthest').toBeGreaterThan(20)
  // Some treads have no call within three seconds.
  expect(treads.filter((x) => calls.every((c) => Math.abs(c - x.at) > 3)).length).toBeGreaterThan(0)
})
