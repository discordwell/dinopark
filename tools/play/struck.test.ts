/**
 * Nothing that is drawn stands in the way of a ride (R405, the coordinating session's words of 2026-12-27: "every ride of 40 scripted islands and zoos:
 * nothing that stands within the train's own width and height"). From the front seat of one he went through a fence, a lamp, a cabin and another train.
 *
 * The forty are kept as they were laid by the rules of the day they were made, struck.parks.json.gz: laying them takes a quarter of an hour. When a rule of
 * the rides has changed, lay them anew: `node tools/play/struck.ts --dir=DIR`, then `node tools/play/struck.ts --keep=DIR`.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { expect, it } from 'vitest'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { slotsOf } from '../../src/game/builder/rideWays.ts'
import { readPark } from './readPark.ts'
import { struckOf } from './struckOf.ts'
import { struckBy } from './struckBy.ts'

const kept = readPark<Record<string, unknown>>(gunzipSync(readFileSync(join(import.meta.dirname, 'struck.parks.json.gz'))).toString())

it('sees what does stand in the way of a ride, and nothing beside it', () => {
  const park = kept['zoo-1'] as FbPark, slot = slotsOf(park)[40]!
  const post = (off: number): Group => { const g = new Group(), m = new Mesh(new BoxGeometry(0.3, 120, 0.3), new MeshBasicMaterial()); m.position.set(slot.at.x + slot.x.x * off, 0, slot.at.z + slot.x.z * off); g.add(m); return g }
  expect(struckBy(park, [{ what: 'a post', object: post(0.8) }]).map((s) => s.what)).toEqual(['a post'])
  expect(struckBy(park, [{ what: 'a post', object: post(60) }])).toEqual([])
})

it('leaves every ride of forty scripted zoos and islands its way free', () => {
  const all = Object.entries(kept).flatMap(([name, made]) => struckOf(name, made))
  expect(Object.keys(kept)).toHaveLength(40)
  expect(all.reduce((n, r) => n + r.rides, 0)).toBeGreaterThan(300)
  expect(all.reduce((n, r) => n + r.glass, 0)).toBeGreaterThan(100)
  expect(all.flatMap((r) => r.struck.map((s) => `${r.where} ride ${s.ride} at ${s.s.toFixed(1)}: ${s.what}`))).toEqual([])
}, 900_000)
