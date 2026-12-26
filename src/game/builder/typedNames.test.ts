import { expect, it } from 'vitest'
import { boxSays } from './panels.ts'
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
it('says how many letters a long box still takes, from ten on', () => {
  expect(boxSays(44, 20)).toBeNull()
  expect(boxSays(44, 10)).toBe('10 letters left')
  expect(boxSays(44, 1)).toBe('1 letter left')
  expect(boxSays(44, 0)).toBe('That is all: it takes 44 letters.')
  // A short name box says so only when it is full and more is typed (isFull).
  expect(boxSays(8, 3)).toBeNull()
})
