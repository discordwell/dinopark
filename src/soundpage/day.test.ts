import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DAY_SOUNDS } from './day.ts'
import { fileOf } from './night.ts'

describe("the first half's sounds, one row each (round five)", () => {
  it('names each row once, and each makes a timeline to render', () => {
    expect(new Set(DAY_SOUNDS.map((r) => r.id)).size).toBe(DAY_SOUNDS.length)
    for (const r of DAY_SOUNDS) expect(r.make().seconds).toBeGreaterThan(0)
  })

  // The test page shows each row's measured line and picture: a row added without `node tools/sound/table.ts day` would show none.
  it('has every row measured, with its picture', () => {
    const measured = JSON.parse(readFileSync(new URL('../../docs/proof/sound/day.json', import.meta.url), 'utf8')) as readonly { id: string }[]
    expect(measured.map((m) => m.id)).toEqual(DAY_SOUNDS.map((r) => r.id))
    for (const r of DAY_SOUNDS) expect(existsSync(new URL(`../../docs/proof/sound/day/${fileOf(r.id)}.png`, import.meta.url)), r.id).toBe(true)
  })
})
