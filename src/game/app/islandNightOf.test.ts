import { describe, expect, it } from 'vitest'
import { islandView } from '../../core/island/view.ts'
import { decodeIsland, encodeIsland } from '../../core/island/save.ts'
import { referenceIsland } from '../../core/testing/islands.ts'
import { islandCutNight, islandLostLines, islandMorningOf } from './islandNightOf.ts'
import { morningLines, nightLines } from './morningCard.ts'
import { ISLAND_CUT, MORNING_CARD, NIGHT_CARD, NIGHT_PLACE } from '../move/moveWords.ts'
import { ISLAND_LINES } from '../island/islandWords.ts'
import { endNight } from './testDoor.ts'

// Round twenty-three, step 3: the island day goes on past the bell, to the night over the island and the morning after
// on it. The shell's part with no page: the night the cut island makes, and the island its morning leaves.
describe("the island day's night and morning", () => {
  it('makes the night from the island at its cut, and the morning after on the same island, saved and opened again', () => {
    for (const name of ['thin', 'rich'] as const) {
      const { island } = referenceIsland(name)
      expect(island.cut).not.toBeNull()
      const { night, act } = islandCutNight(island)
      expect(act.act).toBe('breach')
      // Every animal the night places is one the island holds (core's islandNight).
      expect(night.placed.length).toBeGreaterThan(0)
      const ended = endNight(act, night.park)
      const morning = islandMorningOf(island, night, act.level, ended.card)
      expect(morning.island.morning).not.toBeNull()
      expect(morning.island.month).toBe(island.month)
      expect(islandView(morning.island).morning).toMatchObject({ ending: expect.any(String) })
      expect(morning.lost.length).toBe(morning.island.morning!.fallen.length)
      // A reload on the morning opens the same island (the save's text, core's encodeIsland).
      const reopened = decodeIsland(encodeIsland(morning.island, 0))
      expect(reopened.ok && reopened.island.morning).toEqual(morning.island.morning)
    }
  })
  it('refuses an island not yet cut', () => {
    const { island } = referenceIsland('thin')
    expect(() => islandCutNight({ ...island, cut: null })).toThrow()
  })
  // Round twenty-four, step 2: the night's card and the morning's say the island's own places, men and animals.
  it("names where each man fell by the island's places, never the zoo's shelter", () => {
    const { island } = referenceIsland('rich')
    const { night, act } = islandCutNight(island)
    const at = (kind: string) => night.park.buildings.find((b) => b.kind === kind)!.id
    const lines = islandLostLines(island, night, [
      { name: 'Okafor', building: at('shelter') },
      { name: 'Reyes', building: at('control'), cut: true },
      { name: 'Dana', building: -1 },
      { name: 'Ito', building: at('visitorCenter') },
    ])
    expect(lines).toEqual([
      `Okafor died at the ${NIGHT_PLACE.shelter}.`,
      `Reyes was lost at the ${NIGHT_PLACE.control} as the night began.`,
      `Dana died at the ${NIGHT_PLACE.control}.`,
      `Ito died at the ${NIGHT_PLACE.airstrip}.`,
    ])
    const station = night.park.buildings.find((b) => b.kind === 'station')
    if (station) expect(islandLostLines(island, night, [{ name: 'Mo', building: station.id }])[0]).toMatch(/^Mo died at the station on the [a-z ]+\.$/)
    expect(act.act).toBe('breach')
  })
  it("says on the morning's card that it is the morning after, how the night ended, who fell and what was lost", () => {
    const { island } = referenceIsland('rich')
    const { night, act } = islandCutNight(island)
    const after = islandMorningOf(island, night, act.level, endNight(act, night.park).card).island
    const lines = morningLines(after)
    expect(lines[0]).toBe(MORNING_CARD.ended(island.cut!.by))
    expect(lines[1]).toBe(after.morning!.ending === 'town' ? MORNING_CARD.town(after.morning!.stripOpens) : MORNING_CARD.plane)
    expect(lines[2]).toBe(MORNING_CARD.fallen(after.morning!.fallen))
    const fell = { ...after, morning: { ...after.morning!, fallen: ['Okafor', 'Reyes'], lost: [{ zone: 0, from: 'pack' as const, species: 'velociraptor' as const, heads: 2 }, { zone: 1, from: 'pack' as const, species: 'velociraptor' as const, heads: 1 }] } }
    expect(morningLines(fell).slice(2)).toEqual(['Fell in the night: Okafor, Reyes.', 'Animals lost: Velociraptor 3.'])
    expect(morningLines({ ...fell, morning: { ...fell.morning, fallen: [], lost: [], ending: 'town', stripOpens: fell.month + 2 } }).slice(1)).toEqual([MORNING_CARD.town(fell.month + 2), MORNING_CARD.fallen([]), MORNING_CARD.lost([])])
    expect(MORNING_CARD.town(5)).toContain('month 6')
  })
  // R185: the island's day is cut, not closed. What ended it (the Ice Age's last part, the investors' date) is said on the
  // morning's card; at the cut nothing is shown (ISLAND_CUT.card false), and no line by day names the night.
  it("says what ended the island's day on the morning's card, not at the cut", () => {
    const { island } = referenceIsland('rich')
    const { night, act } = islandCutNight(island)
    const after = islandMorningOf(island, night, act.level, endNight(act, night.park).card).island
    expect(ISLAND_CUT.card).toBe(false)
    for (const by of ['part', 'bell'] as const) expect(morningLines({ ...after, cut: { month: after.cut!.month, by } })[0]).toBe(MORNING_CARD.ended(by))
    expect(MORNING_CARD.ended('part')).not.toBe(MORNING_CARD.ended('bell'))
    for (const text of [MORNING_CARD.ended('part'), MORNING_CARD.ended('bell'), ISLAND_LINES.dayOver]) expect(text).not.toMatch(/night/i)
  })
  // Hand play, round twenty-four: the investors' bell cut the island straight into the control room with no word.
  // The card is kept behind ISLAND_CUT.card (R185's undo).
  it('says on the card at the cut, when it is shown, what ended the day', () => {
    const { island } = referenceIsland('thin')
    for (const by of ['part', 'bell'] as const) {
      expect(nightLines({ ...island, cut: { month: island.month, by } })).toEqual([by === 'part' ? NIGHT_CARD.part : NIGHT_CARD.bell, NIGHT_CARD.falls])
    }
    expect(() => nightLines({ ...island, cut: null })).toThrow()
  })
})
