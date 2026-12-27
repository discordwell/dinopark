import { expect, it } from 'vitest'
import { PLATE_MAX } from '../../core/data/scenery.ts'
import { boxSays, lettersOf, roomFor } from './panels.ts'
import { createWord } from './typedNames.ts'

/** When a word is known for one, of keys pressed `gap` milliseconds apart. */
const known = (text: string, gap = 120): string | null => { const w = createWord(); let out: string | null = null; [...text].forEach((c, i) => { out ??= w.typed(c, i * gap) }); return out }

// day-3, 2026-12-26 (D192): the letters of "TIGER S STRIPES" turned a guard station and started the clock.
it('knows a name that is typed beside its box by its third letter', () => {
  expect(known("TIGER'S STRIPES")).toBe('TIG')
  expect(known('Moth')).toBe('Mot')
  // Keys of the game are not a word: the map slid, a thing turned, the clock set going.
  for (const keys of ['wwwddd', 'wasd', 'rrr', ' 12', 'qeqe', '111']) expect(known(keys)).toBeNull()
  // Nor are letters with time between them.
  expect(known('tiger', 1500)).toBeNull()
})

// day-5 (D185): a plate cut her last full stop at the forty-fifth letter without a word.
// day-7 (D313): "cut off after 43 letters without a word": he sees it from the first letter on, and what he writes past the end stands there and is counted.
it('says how many letters a long box still takes, and how many are too many', () => {
  expect(boxSays(72, 71)).toBe('71 letters left')
  expect(boxSays(72, 1)).toBe('1 letter left')
  expect(boxSays(72, 0)).toBe('That is all: it takes 72 letters.')
  expect(boxSays(72, -5)).toBe('5 letters too many')
  expect(roomFor(72)).toBe('maxlength="152" data-most="72"')
  expect(lettersOf('  She  wanted to see the other side. Then she walked home. ')).toBeLessThanOrEqual(PLATE_MAX)
  // A long name from ten on.
  expect(boxSays(24, 11)).toBeNull()
  expect(boxSays(24, 10)).toBe('10 letters left')
  // A short name box says so only when it is full and more is typed (isFull).
  expect(boxSays(8, 3)).toBeNull()
})
