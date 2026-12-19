import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createHissRest } from '../game/sound/rests.ts'
import { fileOf, NIGHT_SOUNDS } from './night.ts'

describe("the night's sounds, one row each (round four)", () => {
  it('names each row once, and each makes a timeline to render', () => {
    expect(new Set(NIGHT_SOUNDS.map((r) => r.id)).size).toBe(NIGHT_SOUNDS.length)
    for (const r of NIGHT_SOUNDS) expect(r.make().seconds).toBeGreaterThan(0)
  })

  // Sound ten: since sound eight one animal hisses once a minute (HISS_REST); a ladder of five from one animal measured
  // only its first warning (animal.hiss:found was one huff, margin:hiss-24m the bed alone). Every hiss a row schedules is heard.
  it('schedules no hiss the engine would hold back', () => {
    for (const r of NIGHT_SOUNDS) {
      const t = r.make()
      const rest = createHissRest()
      for (const { t: at, cue } of t.cues) {
        if (cue.sound !== 'animal.hiss' || !cue.at) continue
        const scene = [...t.slices].reverse().find((s) => s.t <= at)?.scene ?? t.slices[0]!.scene
        expect(rest.admits(scene, cue.at, at), `${r.id} at ${at} s`).toBe(true)
      }
    }
  })

  // The test page shows each row's measured line and picture: a row added or renamed without
  // `node tools/sound/table.ts` would show none.
  it('has every row measured, with its picture, and nothing measured that is no longer a row', () => {
    const measured = JSON.parse(readFileSync(new URL('../../docs/proof/sound/night.json', import.meta.url), 'utf8')) as readonly { id: string }[]
    expect(measured.map((m) => m.id)).toEqual(NIGHT_SOUNDS.map((r) => r.id))
    for (const r of NIGHT_SOUNDS) expect(existsSync(new URL(`../../docs/proof/sound/night/${fileOf(r.id)}.png`, import.meta.url)), r.id).toBe(true)
  })
})
