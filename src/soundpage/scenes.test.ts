import { describe, expect, it } from 'vitest'
import { LISTEN_FIRST, MEASURES, NIGHT_FIRST, PARTS, SAMPLES, SCENES } from './scenes.ts'

describe('the sounds page', () => {
  it('plays each of the five things to hear first with one click', () => {
    expect(LISTEN_FIRST).toHaveLength(5)
    for (const item of LISTEN_FIRST) expect(item.part ? PARTS[item.part] : SAMPLES.find((s) => s.name === item.sample)).toBeTruthy()
  })
})

describe('the night to hear first (round three)', () => {
  it('names five scenes that exist', () => {
    expect(NIGHT_FIRST).toHaveLength(5)
    for (const item of NIGHT_FIRST) expect(SCENES[item.scene] ?? MEASURES[item.scene]).toBeTruthy()
  })
})
