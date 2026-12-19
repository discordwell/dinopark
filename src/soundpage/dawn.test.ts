/**
 * Sound seven, step 5 (round six's own finding on its morning tape: about 5 s at -67 to -70 LUFS on the night's ending
 * card, after its sting, which a player takes for a hang). Read from the tape tools/sound/dawn.ts measured.
 */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { DAWN } from '../core/data/sound.ts'

it('the ending card and the morning after are never a silence a player takes for a hang', () => {
  const dawn = JSON.parse(readFileSync(new URL('../../docs/proof/sound/dawn.json', import.meta.url), 'utf8')) as {
    cardSecond: number
    morningSecond: number
    everyHalfSecond: number[]
  }
  expect(dawn.everyHalfSecond.length).toBe((dawn.morningSecond - dawn.cardSecond + DAWN.seconds) / 0.5)
  let quiet = 0
  for (const lufs of dawn.everyHalfSecond) {
    quiet = lufs < DAWN.floorLufs ? quiet + 0.5 : 0
    expect(quiet, `${dawn.everyHalfSecond.join(' ')}`).toBeLessThan(DAWN.quietSeconds)
  }
})
