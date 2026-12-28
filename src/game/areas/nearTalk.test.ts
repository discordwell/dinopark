/** R444: "He sees faces, hears what they say": the one before him speaks, one at a time, and nobody says the same thing over and over. */
import { expect, it } from 'vitest'
import { createNearTalk, type Near } from './nearTalk.ts'

const one = (id: number, x: number, z: number, doing = 'walk'): Near => ({ party: { id, doing } as unknown as Near['party'], x, z, y: 0 })
const words = (p: Near['party']): string => `words of ${p.id}`
/** What is said over so many seconds, he at the origin looking along +Z, each line once in a row. */
const heard = (all: () => readonly Near[], seconds: number, say = words): string[] => {
  const talk = createNearTalk(), out: string[] = []
  let was = ''
  for (let t = 0; t < seconds; t += 0.1) { const s = talk.frame(0.1, { x: 0, z: 0 }, 0, all, say)?.text ?? ''; if (s && s !== was) out.push(s); was = s }
  return out
}

it('says the words of whoever is near and before him, the nearest first, then those of another, and nothing of one behind him, far off or in a cabin', () => {
  expect(heard(() => [one(1, 0, 4), one(2, 0.5, 2.5), one(3, 0, -2), one(4, 0, 12), one(5, 0, 2, 'ride')], 40)).toEqual(['words of 2', 'words of 1'])
})
it('is quiet between two, and does not say the same again for a minute and a half', () => {
  expect(heard(() => [one(1, 0, 3), one(2, 1, 3)], 60, () => 'the same')).toEqual(['the same'])
  expect(heard(() => [one(1, 0, 3)], 120)).toEqual(['words of 1', 'words of 1'])
})
it('stops when whoever says it has walked off, and when he is up again', () => {
  const talk = createNearTalk()
  let z = 3
  for (let t = 0; t < 2; t += 0.1) talk.frame(0.1, { x: 0, z: 0 }, 0, () => [one(1, 0, z)], words)
  expect(talk.frame(0.1, { x: 0, z: 0 }, 0, () => [one(1, 0, z)], words)?.at.y).toBeCloseTo(2.05)
  z = 9
  expect(talk.frame(0.1, { x: 0, z: 0 }, 0, () => [one(1, 0, z)], words)).toBeNull()
  expect(talk.frame(0.1, null, 0, () => [], words)).toBeNull()
})
