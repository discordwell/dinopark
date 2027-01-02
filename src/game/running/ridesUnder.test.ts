/**
 * A coaster is clicked by what is drawn of it (two newcomers of 2027-01-01: a press on most of its roof and on its raised track did nothing, for the ride was found by the ground square under the pointer, and both are drawn
 * over squares behind it), in the zoo as on the island.
 */
import { expect, it } from 'vitest'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { runFor } from '../../core/frontback/coaster.ts'
import { headM, postAt } from '../../core/frontback/line.ts'
import { W, penEnds, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { playRunning } from '../../core/running/play.ts'
import { areaSpec } from '../../core/data/areas.ts'
import { AT, LAND } from '../../core/testing/zonesThere.ts'
import { standsUnder } from '../areas/underPointer.ts'
import { BACK, standUnder, zooRideUnder } from './ridesUnder.ts'

const { park } = playRunning(7, 'careful', { days: 9, coasters: 'good', lines: 'good', answers: 'closed', post: 'opens' }).run
/** The ground behind a place `h` metres up, as the pointer over its picture has it. */
const behind = (x: number, z: number, h: number): { x: number; z: number } => ({ x: x - BACK * h, z: z - BACK * h })
/** What was found of it before: what stands on the square of that ground. */
const bySquare = (p: FbPark, at: { x: number; z: number }): number => p.owner[Math.floor(at.z / M) * W + Math.floor(at.x / M)] ?? -1

it('opens by its track, as high as it runs, and by its roof; and a gondola by its towers', () => {
  const c = park.coasters![0]!, run = runFor(c)!, high = run.points.filter((p) => p.h > 6), roof = [0.3, 0.5, 0.7].flatMap((i) => [14, 17, 20].map((h) => behind((xOf(c.station.corner) + 2 * i) * M, (yOf(c.station.corner) + 2 * i) * M, h)))
  expect(high.length).toBeGreaterThan(50)
  const found = (all: readonly { x: number; z: number }[], how: (at: { x: number; z: number }) => number | undefined): number => all.filter((at) => how(at) === c.id).length / all.length, track = high.map((p) => behind(p.x * M, p.y * M, p.h)), now = (at: { x: number; z: number }): number | undefined => zooRideUnder(park, at, 0.4)?.id
  // Here and there a house or a platform stands before it, or a track over it is another's.
  expect(found(track, now)).toBeGreaterThan(0.9)
  expect(found(track, (at) => bySquare(park, at))).toBeLessThan(0.5)
  expect(found(roof, now)).toBeGreaterThan(0.6)
  // And nothing of it is where there is nothing of it: a long way from all its squares.
  const far = { x: run.points.reduce((m, p) => Math.max(m, p.x), 0) * M + 3 * M, z: 19.5 * M }
  expect(now(far)).not.toBe(c.id)
  const line = park.lines?.[0], masts = line?.posts.filter((p) => p.what === 'mast') ?? []
  expect(masts.length).toBeGreaterThan(0)
  for (const p of masts) { const q = postAt(p); expect(zooRideUnder(park, behind(q.x * M, q.y * M, headM(park, p) * 0.8), 0.4)?.id).toBeDefined() }
})

it('and on the island as well, where nothing stands before it', () => {
  const zone = LAND.areas.find((a) => a.id === AT.stables)!, c = park.coasters![0]!, area = { ...zone, site: { ...zone.site, coasters: [c] } }, s = areaSpec(zone.id), top = runFor(c)!.points.reduce((a, b) => (b.h > a.h ? b : a)), at = behind(s.x + top.x * M, s.z + top.y * M, top.h)
  expect(standsUnder([area], at)).toEqual({ on: zone.id, is: { kind: 'ride', id: c.id } })
})

// A press on the spiral of a viewing tower opened the pool in the pen behind it (a newcomer, 2027-01-02).
it('a viewing tower is its pen\'s as high as it stands, whatever lies on the ground behind it', () => {
  const tall = { ...park, pens: park.pens.map((p) => ({ ...p, tower: 3 as never })) }, fronts = tall.pens.filter((p) => penEnds(p).front >= 0)
  let others = 0
  for (const p of fronts) for (const h of [2, 6, 10, 14, 17]) {
    const front = penEnds(p).front, at = behind((xOf(front) + 0.5) * M, (yOf(front) + 0.5) * M, h), stand = standUnder(tall, at)!
    // Where two stand in one line to the eye the nearer hides the other.
    expect(stand.id === p.id || stand.up > h, `${p.name} at ${h} m`).toBe(true)
    if (bySquare(tall, at) !== p.id && stand.id === p.id) others++
  }
  expect(others).toBeGreaterThan(fronts.length)
  expect(standUnder(tall, { x: -500, z: -500 })).toBe(null)
})
