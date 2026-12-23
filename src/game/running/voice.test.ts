import { expect, it } from 'vitest'
import { createVoice } from './voice.ts'

/** A screen that shows what it is told for as long as it is told. */
function screen(): { text: string | null; left: number; react(text: string, seconds: number): void; reacting(): string | null } {
  return {
    text: null, left: 0,
    react(text, seconds) { this.text = seconds > 0 ? text : null; this.left = seconds },
    reacting() { return this.text },
  }
}

// zoo-3: "Next to try the fence: Clover", and Clover it still said when Clover had been wired; zoo-1: "Placed here, Juniper's platform could become a themed tower" stood over a pen turned another way.
it('says what is so now while a line stands, and takes it back when its reason is gone', () => {
  const s = screen(), voice = createVoice(s)
  let who: string | null = 'Clover'
  voice.say(() => who && `Next: ${who}`, 6)
  voice.frame(1)
  expect(s.text).toBe('Next: Clover')
  who = 'Juniper'
  voice.frame(1)
  expect(s.text).toBe('Next: Juniper')
  expect(s.left).toBeCloseTo(4)
  who = null
  voice.frame(1)
  expect(s.text).toBeNull()
  who = 'Clover'
  voice.frame(1)
  expect(s.text).toBeNull()
})

it('leaves alone what somebody else says after it', () => {
  const s = screen(), voice = createVoice(s)
  let holds = true
  voice.say(() => (holds ? 'mine' : null), 6)
  s.react('theirs', 4)
  holds = false
  voice.frame(1)
  expect(s.text).toBe('theirs')
})
