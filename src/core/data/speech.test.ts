/** lane/no-screen, 2026-12-22 (R239): every spoken line has its recording, the owner's words are said as he wrote them, and each event says its line. */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { heardWords } from './heardWords.ts'
import { LOCKDOWN, RADIO } from './mapNight.ts'
import { LINES, recordingOf, secondsOf } from './speech.ts'
import { SPOKEN_SECONDS } from './speechSeconds.ts'

const folder = join(import.meta.dirname, '..', '..', '..', 'public', 'voice')

describe('the spoken lines', () => {
  it('each has a recording, no recording is without a line, and its length is the recording\'s', () => {
    const recordings = [...new Set(Object.keys(LINES).map(recordingOf))].sort()
    expect(readdirSync(folder).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort()).toEqual(recordings)
    for (const line of recordings) {
      expect(existsSync(join(folder, `${line}.mp3`))).toBe(true)
      // 48 kbit/s: 6000 bytes a second, and the encoder's frame or two at the ends.
      expect(Math.abs(statSync(join(folder, `${line}.mp3`)).size / 6000 - secondsOf(line)), line).toBeLessThan(0.3)
    }
    expect(Object.keys(SPOKEN_SECONDS).sort()).toEqual(recordings)
  })

  it('says the owner\'s radio lines word for word, and the lockdown\'s as it was written', () => {
    expect(LINES['radio.storm']!.text).toBe(RADIO.storm)
    expect(LINES['radio.aviary']!.text).toBe(RADIO.aviary)
    expect(LINES['you.lockdown']!.text).toBe(LOCKDOWN.draftRooms)
    expect(LINES['you.locked']!.text).toBe(LOCKDOWN.draftRoomsAtTheGate)
  })

  it('a player told only what is heard has the words of it', () => {
    expect(heardWords('voice.say:radio.storm')).toBe('a man on the radio: "The storm is just too nasty."')
  })
})
