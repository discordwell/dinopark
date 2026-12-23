/** What was made for an animal in the zoo is there when its crate is opened (R329): from the gate he shuts, through the one save, to its first pen on the island. */
import { expect, it } from 'vitest'
import { SCENERY } from '../data/scenery.ts'
import type { Action } from '../frontback/actions.ts'
import { packingOf } from '../frontback/packing.ts'
import { SW } from '../frontback/pieces.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { playRunning } from '../running/play.ts'
import { cashOf } from '../running/state.ts'
import { enter, runs, tickRun } from '../running/step.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { decodeIsle, encodeIsle } from './save.ts'
import { areaOf, type Isle } from './state.ts'
import { zooLeft } from './zoo.ts'

const LOOK = { fence: 1, ground: 3, plants: 2, sign: 2 } as const
const done = (isle: Isle, a: AreaAct): Isle => { const out = areaAct(isle, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.isle }
const spots = Array.from({ length: SW * 80 }, (_, s) => s)

it('goes in the crate, over the sea and into the first pen, and the statue is stood up for nothing', () => {
  const { run } = playRunning(2, 'optimiser')
  expect(run.stage).toBe('closing')
  // The scripted builder's own garden aside: it has a statue in it.
  run.park = { ...run.park, cashM: 60, decor: [] }
  run.flowM = 0
  const [first, second] = run.park.pens, does = (action: Action): boolean => enter(run, { tick: run.tick, kind: 'act', action })
  expect(does({ type: 'dress', id: first!.id, look: LOOK })).toBe(true)
  expect(spots.some((spot) => does({ type: 'decor', put: [{ kind: 'statue', spot, turn: 'south', look: 1, ink: 0, of: first!.id }], take: [] }))).toBe(true)
  // Not on the day of the notice; from the second month on any day, island or none.
  expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(false)
  for (let i = 0; i < DAY_TICKS && runs(run); i++) tickRun(run)
  const had = cashOf(run)
  expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(true)
  const { moved } = run.move!
  expect(moved).toMatchObject({ forced: false, cashM: had })
  expect(moved!.waited).toBeGreaterThan(0)
  expect(moved!.heard).toEqual(expect.arrayContaining(['lease', 'resorts']))

  // The crates hold what the list on the last card says, and so does the save.
  const list = packingOf(run.park), zoo = zooLeft(run.park, moved!.cashM, run.met)
  expect(zoo.crates.map((c) => [c.name, c.look ?? null, c.casts ?? []])).toEqual(list.animals.map((a) => [a.name, a.look, a.casts]))
  const landed = landIsle(run.seed, zoo), kept = decodeIsle(encodeIsle({ began: landed, entries: [], tick: 0 }, 1))
  if (!kept.ok) throw new Error(kept.why)
  let isle: Isle = { ...kept.log.began, cashM: 200 }
  expect(isle.crates).toEqual(landed.crates)

  const crate = isle.crates.find((c) => c.name === first!.name)!, plain = isle.crates.find((c) => c.name === second!.name)!
  const corners = Array.from({ length: 600 }, (_, c) => c)
  const place = (key: number): AreaAct => corners.map((corner): AreaAct => ({ do: 'uncrate', area: 'landing', crate: key, corner, turn: 'south' })).find((a) => tryAct(isle, a).ok)!
  isle = done(isle, place(crate.key))
  const pen = (): NonNullable<ReturnType<typeof areaOf>>['site']['pens'][number] => areaOf(isle, 'landing')!.site.pens.find((p) => p.name === first!.name)!
  expect(pen()).toMatchObject({ look: LOOK, casts: [1] })
  isle = done(isle, place(plain.key))
  expect(areaOf(isle, 'landing')!.site.pens.find((p) => p.name === second!.name)!.casts).toBeUndefined()

  // Stood up for nothing, in the metal it was cast in, whatever look is in the hand; taken up again it brings nothing back and waits.
  const stand = (): AreaAct => spots.map((spot): AreaAct => ({ do: 'site', area: 'landing', action: { type: 'decor', put: [{ kind: 'statue', spot, turn: 'south', look: 2, ink: 0, of: pen().id }], take: [] } })).find((a) => areaAct(isle, a).ok)!
  const cash = isle.cashM
  isle = done(isle, stand())
  expect(isle.cashM).toBeCloseTo(cash, 9)
  const statue = areaOf(isle, 'landing')!.site.decor!.at(-1)!
  expect(statue).toMatchObject({ kind: 'statue', look: 1, came: true })
  expect(pen().casts).toBeUndefined()
  isle = done(isle, { do: 'site', area: 'landing', action: { type: 'decor', put: [], take: [statue.id] } })
  expect(isle.cashM).toBeCloseTo(cash, 9)
  expect(pen().casts).toEqual([1])
  isle = done(isle, stand())
  // The next one is bought like any other.
  const more = areaAct(isle, stand())
  expect(more.ok && more.priceM).toBeCloseTo(SCENERY.statue.priceM, 9)

  // And how its pen looks goes with it wherever it is taken after.
  isle = done(isle, { do: 'crate', area: 'landing', pen: pen().id })
  expect(isle.crates.find((c) => c.name === first!.name)).toMatchObject({ look: LOOK })
}, 60_000)
