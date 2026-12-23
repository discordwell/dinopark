import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FITS_TURNED } from './fbWords.ts'
import { KEY } from './keyNames.ts'

const src = join(import.meta.dirname, '../..')
/** The breach before the one night, its test page's own: nothing in it is on the game's page. */
const OLD_BREACH = /^(core\/view\/(help|keycaps|opening|cuts)|core\/data\/(advisor|mapNight)|game\/fp\/(hud|keycaps|lesson)|game\/tech\/)/

describe('a line that names a key', () => {
  // The player had made T the key that turns what is in his hand, and its tile still said R (played by hand, 2026-12-23).
  it('has no letter of its own: a player may have made it another', () => {
    const said = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => relative(src, join(src, f))).filter((f) => /^(core\/(view|data)|game)\//.test(f) && !OLD_BREACH.test(f))
      .flatMap((f) => readFileSync(join(src, f), 'utf8').split('\n').map((l, i) => ({ at: `${f}:${i + 1}`, l })))
      .filter(({ l }) => !/^\s*(\*|\/\/|\/\*)/.test(l) && /<kbd>[^$<]{1,6}<\/kbd>|['"`][^'"`]*\b([Pp]ress|[Hh]old) (Shift|Space|Esc|Tab|Ctrl|[A-Z])\b(?!')/.test(l))
    expect(said.map(({ at, l }) => `${at} ${l.trim().slice(0, 120)}`)).toEqual([])
  })
  it('says the key as it is when it is said', () => {
    const was = KEY.turn
    KEY.turn = 'T'
    expect(FITS_TURNED('Stall')).toContain('press T.')
    KEY.turn = was
  })
})
