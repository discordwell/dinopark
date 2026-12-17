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

  test('found by play: a strongpoint held beside a pen says it touches a pen, and the walk rule reads as a rule', () => {
    const held = { tool: 'building', building: 'strongpoint' } as const
    expect(shortWhy({ code: 'penTouches', cells: [], what: 'building' }, 'closed', held)).toBe('Touches a pen')
    expect(shortWhy({ code: 'penTouches', cells: [], what: 'building' }, 'closed', { tool: 'pen', species: 'velociraptor' })).toBe('Touches a building')
    expect(shortWhy({ code: 'strongpointTooFarFromWalk', cells: 12, max: 10 }, 'closed', held)).toBe('Too far from the walk (10 cells)')
  })
})
