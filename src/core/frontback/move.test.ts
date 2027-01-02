import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DINOTOPIA, MOVE_CLOCK, MOVE_LINES, type MoveLineId } from '../data/theMove.ts'
import { leaseMonth, monthNetM, monthsLeft, moveStart, stageOf, stepMove, type MoveInput, type MoveState } from './move.ts'
import { parkAtRound } from './play.ts'

const zoo = parkAtRound(3, 'follower', 3)
const step = (s: MoveState, input: MoveInput): MoveState => {
  const out = stepMove(s, input)
  if (!out.ok) throw new Error(`refused ${JSON.stringify(out.refusal)}`)
  return out.state
}
/** The lines heard month by month until `until` (the month reached), from `s`. */
const months = (s: MoveState, until: number): { s: MoveState; heard: Map<number, readonly MoveLineId[]> } => {
  const heard = new Map<number, readonly MoveLineId[]>()
  while (s.month < until) {
    const out = stepMove(s, { type: 'month' })
    if (!out.ok) throw new Error('refused')
    s = out.state
    if (out.heard.length) heard.set(s.month, out.heard)
  }
  return { s, heard }
}

describe('the move: his lines', () => {
  // Each as he wrote it, but for the slips of the keys, by its print: whoever changes a letter sees it here. Changed only when he asks for it.
  it('has each line of the owner as he wrote it', () => {
    const PRINTS: Partial<Record<MoveLineId, string>> = {
      goodNews: '98f3e6d280d4',
      badNews: '359978560eea',
      noDice: '5927f4676e2c',
      nothingGreat: '3e0fd643b414',
      lease: 'd0bce7484631',
      resorts: 'b99efe2a30c2',
    }
    for (const [id, line] of Object.entries(MOVE_LINES)) if (line.show !== 'note') expect(createHash('sha256').update(line.text).digest('hex').slice(0, 12), id).toBe(PRINTS[id as MoveLineId])
  })

  it('keeps his sentence about the regulatory clock as his note to us, never shown (R156)', () => {
    expect(MOVE_LINES.clock.show).toBe('note')
    expect(Object.entries(MOVE_LINES).filter(([, l]) => l.show === 'note').map(([id]) => id)).toEqual(['clock'])
  })

  it(`says ${DINOTOPIA} from one constant`, () => {
    const files: string[] = []
    const walk = (dir: string): void => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.tsx?$/.test(f)) files.push(p)
      }
    }
    walk(new URL('../../', import.meta.url).pathname)
    const quoted = files.filter((f) => /['"`]DinoTopia['"`]/.test(readFileSync(f, 'utf8')))
    expect(quoted.map((f) => f.replace(/.*\/src\//, 'src/'))).toEqual(['src/core/data/theMove.ts'])
  })
})

describe('the move: the clock and the script', () => {
  it('opens with the good news, the bad news and the clock; then nothing great, and the lease and resorts six months later', () => {
    const start = moveStart(zoo)
    expect(start.said).toEqual(['goodNews', 'badNews', 'clock'])
    expect(stageOf(start)).toBe('clock')
    expect(monthsLeft(start)).toBe(MOVE_CLOCK.months)
    const { s, heard } = months(start, MOVE_CLOCK.months - 1)
    expect([...heard]).toEqual([[1, ['nothingGreat']], [7, ['lease', 'resorts']]])
    expect(stageOf(s)).toBe('located')
    expect(s.said).not.toContain('noDice')
  })

  it('lets the player leave from the second month on, and moves him at the clock\'s end', () => {
    const start = moveStart(zoo)
    expect(stepMove(start, { type: 'move' })).toEqual({ ok: false, refusal: { code: 'not-yet' } })
    const seven = months(start, leaseMonth(start)).s
    const now = step(seven, { type: 'move' })
    expect(stageOf(now)).toBe('island-not-built')
    expect(now.moved).toMatchObject({ month: 7, forced: false, cashM: seven.park.cashM, waited: 0, heard: [] })
    expect(now.moved!.animals).toEqual(zoo.pens.map((p) => p.species))
    expect(stepMove(now, { type: 'month' })).toEqual({ ok: false, refusal: { code: 'over' } })

    const end = months(seven, MOVE_CLOCK.months).s
    expect(end.moved).toMatchObject({ month: MOVE_CLOCK.months, forced: true })
    expect(stageOf(end)).toBe('island-not-built')
  })

  // R329: one who goes before the assistant has found a place waits for it with the gate shut, earns nothing meanwhile, and is told the owner's script whole; the lobbyists he paid still bring it three months nearer.
  it('waits in crates for one who leaves before the island is named, and tells him the rest after', () => {
    const start = { ...moveStart(zoo), park: { ...zoo, cashM: 50 } }
    for (const paid of [false, true]) {
      const second = months(paid ? step(start, { type: 'lobby' }) : start, MOVE_CLOCK.leaveFrom).s, gone = step(second, { type: 'move' })
      expect(gone.moved).toMatchObject({ month: leaseMonth(second), waited: (paid ? 4 : 7) - 1, forced: false, cashM: second.park.cashM, heard: ['lease', 'resorts'] })
      expect(gone.said).toEqual(expect.arrayContaining(['goodNews', 'badNews', 'clock', 'nothingGreat', 'lease', 'resorts', ...(paid ? ['noDice'] : [])]))
    }
  })

  it('earns each month what the zoo nets, so staying pays', () => {
    const start = moveStart(zoo)
    const net = monthNetM(zoo)
    expect(net).toBeGreaterThan(0)
    const one = step(start, { type: 'month' })
    expect(one.park.cashM - start.park.cashM).toBeCloseTo(net)
    expect(months(start, 12).s.moved!.cashM).toBeGreaterThan(months(start, 7).s.park.cashM)
  })

  it('takes the lobbyists\' money, answers "no dice" a month later, and brings the lease three months nearer with nothing to say so', () => {
    const start = { ...moveStart(zoo), park: { ...zoo, cashM: 50 } }
    const paid = step(start, { type: 'lobby' })
    expect(paid.park.cashM).toBe(50 - MOVE_CLOCK.lobbyM)
    expect(stepMove(paid, { type: 'lobby' })).toEqual({ ok: false, refusal: { code: 'same' } })
    expect(monthsLeft(paid)).toBe(monthsLeft(start))
    const { s, heard } = months(paid, MOVE_CLOCK.months - 1)
    expect([...heard]).toEqual([[1, ['noDice', 'nothingGreat']], [4, ['lease', 'resorts']]])
    expect(stepMove(s, { type: 'lobby' })).toEqual({ ok: false, refusal: { code: 'same' } })
    // Paid later, the lease comes no sooner than the lobbyists' answer.
    const late = months(start, 5).s
    const { heard: lateHeard } = months(step(late, { type: 'lobby' }), 8)
    expect([...lateHeard]).toEqual([[6, ['noDice', 'lease', 'resorts']]])
    expect(stepMove({ ...start, park: { ...zoo, cashM: 1 } }, { type: 'lobby' })).toEqual({ ok: false, refusal: { code: 'cash', priceM: MOVE_CLOCK.lobbyM, cashM: 1 } })
  })
})
