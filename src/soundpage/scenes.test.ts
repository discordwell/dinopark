import { describe, expect, it } from 'vitest'
import { LISTEN_FIRST, PARTS, SAMPLES } from './scenes.ts'

describe('the sounds page', () => {
  it('plays each of the five things to hear first with one click', () => {
    expect(LISTEN_FIRST).toHaveLength(5)
    for (const item of LISTEN_FIRST) expect(item.part ? PARTS[item.part] : SAMPLES.find((s) => s.name === item.sample)).toBeTruthy()
  })
})
