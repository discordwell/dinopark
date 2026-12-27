/** The town's picture of the zoo he left (R420): on which morning it comes, what it shows and what is said of it. */
import { expect, it } from 'vitest'
import { grows, leftStanding, lookedAt } from '../../core/frontback/brought.ts'
import { isPath, type Brought } from '../../core/frontback/park.ts'
import { playRunning } from '../../core/running/play.ts'
import { BROUGHT, gardenRows, gardenerSays, townKeeps } from '../../core/view/broughtWords.ts'
import { strollers } from '../running/leftPicture.ts'
import { TOWN_POST, postComes } from './townPost.ts'
import { wallHtml } from './hisWall.ts'

it('comes on the first quiet morning after a few days, and in its second week on any', () => {
  const quiet = { day: TOWN_POST.from, hour: 7.5, said: false }
  expect(postComes(quiet)).toBe(true)
  expect(postComes({ ...quiet, day: TOWN_POST.from - 1 })).toBe(false)
  expect(postComes({ ...quiet, said: true })).toBe(false)
  expect(postComes({ ...quiet, hour: 15 })).toBe(false)
  expect(postComes({ ...quiet, day: TOWN_POST.by, said: true })).toBe(true)
  expect(TOWN_POST.by).toBeLessThan(14)
})

it('looks at what he planted, without what went into crates, and with a few people on its walks', () => {
  const { park } = playRunning(1, 'careful', { leaves: true }).run, at = lookedAt(park)!, left = leftStanding(park)
  expect(left.decor!.length).toBeGreaterThan(0)
  expect(left.decor!.every((p) => grows(p.kind))).toBe(true)
  expect(at.plant).not.toBeNull()
  const people = strollers(left, at)
  expect(people.length).toBeGreaterThanOrEqual(3)
  expect(people.length).toBeLessThanOrEqual(5)
  for (const p of people.filter((q) => q.clip === undefined)) expect(isPath(park.kind[Math.floor(p.x / 24) + 30 * Math.floor(p.z / 24)]!)).toBe(true)
  // With nothing planted it still has a place to look at, and waters nothing.
  const bare = lookedAt({ ...park, decor: [] })!
  expect(bare.plant).toBeNull()
  expect(townKeeps(bare.plant, null)).not.toContain('waters')
}, 60_000)

const b = (over: Partial<Brought>): Brought => ({ key: 1, kind: 'trees', look: 2, ink: 0, turn: 'south', n: 9, ...over })
it('says what comes in a line a kind, and the gardener what he has cut', () => {
  const garden = [b({}), b({ key: 2, look: 1, n: 8 }), b({ key: 3, kind: 'topiary', look: 0, n: 1 }), b({ key: 4, kind: 'topiary', look: 1, n: 1, turn: 'east' }), b({ key: 5, kind: 'fountain', look: 1, ink: 5, n: 1 }), b({ key: 6, kind: 'flowers', look: 0, ink: 3, n: 32 })]
  expect(gardenRows(garden).map((r) => `${r.name}: ${r.says}`)).toEqual(['Flowers: 32 pink, as cuttings', 'Trees: 9 blossom and 8 palms, as cuttings', 'Fountain: in a crate', 'Topiary: 2, in crates'])
  expect(gardenerSays([b({})])).toBe('The gardener: “I have taken cuttings of the blossom. It will not know the difference.”')
  expect(gardenerSays([b({ look: 1 })])).toBe('The gardener: “I have taken cuttings of the palms. They will not know the difference.”')
  expect(gardenerSays(garden)).toBe('The gardener: “I have taken cuttings of all of it, the blossom first. It will not know the difference.”')
  expect(gardenerSays([b({ kind: 'fountain' })])).toBeNull()
  expect([BROUGHT.sort(b({}), 9), BROUGHT.sort(b({ kind: 'fountain', look: 1, ink: 5 }), 1), BROUGHT.sort(b({ kind: 'roof', look: 0 }), 4)]).toEqual(['9 Blossom', 'Beast, Blue', '4 Roofs'])
  expect(townKeeps(b({}), null)).toBe('The town keeps your old zoo for a park. Somebody waters the blossom.')
  expect(townKeeps(b({}), 'Nettle')).toContain('Nettle’s old sign')
})

it('hangs on his wall without a frame beside it till he has one of his own to fill', () => {
  const hung = [{ url: 'data:image/jpeg;base64,AA==', says: 'The town keeps it.', day: 4 }]
  expect(wallHtml([], hung, null, false, false)).not.toContain('wallFrame')
  expect(wallHtml([], hung, null, false, true)).toContain('wallFrame')
})
