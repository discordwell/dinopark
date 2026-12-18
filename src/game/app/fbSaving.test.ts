import { describe, expect, it } from 'vitest'
import { decodeFbRun, encodeFbRun } from './fbSaving.ts'
import type { FbRun } from '../../core/view/fbFlow.ts'

const run: FbRun = { seed: 16, steps: [{ kind: 'read' }, { kind: 'day', answers: [] }] } as unknown as FbRun

describe('the builder save', () => {
  it('reads back what it wrote', () => {
    const found = decodeFbRun(encodeFbRun(run, 1234))
    expect(found).toEqual({ ok: true, run, savedAt: 1234 })
  })

  it('refuses a run saved under other rules', () => {
    const file = JSON.parse(encodeFbRun(run, 1234)) as Record<string, unknown>
    expect(decodeFbRun(JSON.stringify({ ...file, rules: 'older' }))).toEqual({ ok: false })
    expect(decodeFbRun(JSON.stringify({ ...file, rules: undefined }))).toEqual({ ok: false })
  })

  it('refuses what is not a save', () => {
    expect(decodeFbRun('{')).toEqual({ ok: false })
  })
})
