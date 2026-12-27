/** R410: the keeper of an animal that goes says his sentence once, to somebody who can see him, on that day; and by one that comes home he stands a while and says nothing. */
import { expect, it } from 'vitest'
import { ROSTER } from '../../core/data/risk.ts'
import { playRunning } from '../../core/running/play.ts'
import { SPOILERS } from '../../core/view/spoilers.ts'
import { carerParts, type Parted } from '../../core/view/carerWords.ts'
import { byTheCrates, createCarerStands } from './carerStands.ts'

const { run } = playRunning(2, 'optimiser', { days: 5 }), [one, two] = run.park.pens

it('waits with it till he is seen, says it once, and is gone with the day', () => {
  const stands = createCarerStands()
  stands.stand(2, one!, 'zoo', 4, 'a word')
  for (let i = 0; i < 100; i++) stands.frame('zoo', 4, 1, () => false)
  expect(stands.says()).toBeNull()
  expect(stands.views(40, 0)).toHaveLength(1)
  stands.frame('zoo', 4, 1, () => true)
  expect(stands.says()).toMatchObject({ who: 'Dana', text: 'Dana: “a word”' })
  for (let i = 0; i < 9; i++) stands.frame('zoo', 4, 1, () => true)
  expect(stands.says()).toBeNull()
  expect(stands.views(40, 0)).toHaveLength(0)
  stands.stand(2, one!, 'zoo', 4, 'a word')
  stands.frame('zoo', 5, 1, () => true)
  expect(stands.says()).toBeNull()
})

it('has one speak at a time, only in what is in view, and nobody once it is had back', () => {
  const stands = createCarerStands()
  stands.stand(0, one!, 'zoo', 1, 'first')
  stands.stand(1, two!, 'zoo', 1, 'second')
  stands.frame('landing', 1, 1, () => true)
  expect(stands.says()).toBeNull()
  stands.frame('zoo', 1, 1, () => true)
  expect(stands.says()!.text).toContain('first')
  stands.drop('zoo', one!.id)
  stands.frame('zoo', 1, 1, () => true)
  expect(stands.says()!.text).toContain('second')
  stands.stand(1, two!, 'zoo', 1, null)
  stands.frame('zoo', 1, 1, () => true)
  expect(stands.says()).toBeNull()
  expect(stands.views(40, 0)).toHaveLength(1)
})

it('has each beside the first of his that waits in its crate, and nobody there who is on a lane', () => {
  const crates = [2, 2, 5, undefined, 0].map((carer, i) => ({ crate: carer === undefined ? {} : { carer }, x: 0, z: i * 27 }))
  expect(byTheCrates(crates, new Set([0]), 40, 0).map((e) => [e.key, e.at.z])).toEqual([['carer:crate:2', 3], ['carer:crate:5', 57]])
})

it('each of the six parts in his own words, and none of them points to the night', () => {
  const said = ROSTER.flatMap((_, who) => (['fetched', 'sold', 'dead', 'off'] as const).flatMap((how: Parted) => (['stegosaurus', 'velociraptor'] as const).map((species) => carerParts(who, { name: 'Moss', species }, how, 300))))
  // Six in each of three ways, Lindqvist's other one for a hunter, and three who have another where nobody saw a van.
  expect(new Set(said).size).toBe(6 * 3 + 1 + 3)
  ROSTER.forEach((_, who) => expect(carerParts(who, { name: 'Moss', species: 'stegosaurus' }, 'sold', 300)).not.toMatch(/van|ramp/))
  for (const text of said) {
    expect(text.length, text).toBeLessThanOrEqual(110)
    for (const word of SPOILERS) expect(text.toLowerCase(), text).not.toMatch(new RegExp(`\\b${word}\\b`))
  }
})
