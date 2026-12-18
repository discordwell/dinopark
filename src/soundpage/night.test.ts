import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fileOf, NIGHT_SOUNDS } from './night.ts'

describe("the night's sounds, one row each (round four)", () => {
  it('names each row once, and each makes a timeline to render', () => {
    expect(new Set(NIGHT_SOUNDS.map((r) => r.id)).size).toBe(NIGHT_SOUNDS.length)
    for (const r of NIGHT_SOUNDS) expect(r.make().seconds).toBeGreaterThan(0)
  })

  // The test page shows each row's measured line and picture: a row added or renamed without
  // `node tools/sound/table.ts` would show none.
  it('has every row measured, with its picture, and nothing measured that is no longer a row', () => {
    const measured = JSON.parse(readFileSync(new URL('../../docs/proof/sound/night.json', import.meta.url), 'utf8')) as readonly { id: string }[]
    expect(measured.map((m) => m.id)).toEqual(NIGHT_SOUNDS.map((r) => r.id))
    for (const r of NIGHT_SOUNDS) expect(existsSync(new URL(`../../docs/proof/sound/night/${fileOf(r.id)}.png`, import.meta.url)), r.id).toBe(true)
  })
})
