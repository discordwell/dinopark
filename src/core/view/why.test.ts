import { describe, expect, test } from 'vitest'
import { shortWhy } from './why.ts'

describe('the few words beside the pointer', () => {
  test('found by play: a command center held near the strongpoint says which is too close, with no long decimal', () => {
    const r = { code: 'strongpointTooCloseToBunker', cells: 9.055385138137417, min: 10 } as const
    expect(shortWhy(r, 'closed', { tool: 'building', building: 'bunker' })).toBe('Too close to the strongpoint')
    expect(shortWhy(r, 'closed', { tool: 'building', building: 'strongpoint' })).toBe('Too close to the command center')
    expect(shortWhy(r)).not.toMatch(/\d\.\d{3}/)
  })

  test('found by play: a footprint that reaches another pen says what is in the way, not "Something\'s there"', () => {
    expect(shortWhy({ code: 'occupied', cells: [], by: 'pen' })).toBe('A pen in the way')
  })
})
