/**
 * No page prints a function. A line of words that became a function of the park went on being written into the closing notice's card as if
 * it were text, and its source stood there for all to read (candidate 104; the types let any value into a template).
 */
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '..')
const ARROW = String.raw`(?:<[^>]*>)?\([^)]*\)(?:: [^=]+)? =>`

/** The names in capitals a file exports that are functions: `NAME`, and `NAME.key` of a table of words. One in small letters shares its name with too many locals. */
function functionsOf(text: string): string[] {
  const names = [...text.matchAll(new RegExp(String.raw`^export const ([A-Z][A-Z_0-9]*)(?:: [^=\n]+(?:=>[^=\n]+)?)? = ${ARROW}`, 'gm'))].map((m) => m[1]!)
  for (const table of text.matchAll(/^export const ([A-Z][A-Z_0-9]*)[^\n]*= \{\n([\s\S]*?)^\}/gm))
    for (const key of table[2]!.matchAll(new RegExp(String.raw`^  (?:.*, )?(\w+): ${ARROW}`, 'gm'))) names.push(`${table[1]!}.${key[1]!}`)
  return names
}
/** Every function written bare into a template. */
const printed = (text: string, functions: ReadonlySet<string>): string[] => [...text.matchAll(/\$\{(\w+(?:\.\w+)?)\}/g)].map((m) => m[1]!).filter((n) => functions.has(n))

describe('words that are functions', () => {
  it('are called where they are written into a text', () => {
    const files = globSync('src/**/*.ts', { cwd: ROOT }).map((f) => ({ f, text: readFileSync(join(ROOT, f), 'utf8') }))
    const words = new Set(files.filter(({ f }) => /[wW]ords\.ts$|Says\.ts$/.test(f)).flatMap(({ text }) => functionsOf(text)))
    expect(words.size).toBeGreaterThan(200)
    expect(files.flatMap(({ f, text }) => printed(text, words).map((n) => `${f}: ${n}`))).toEqual([])
  })

  it('are found when they are not', () => {
    const words = new Set(functionsOf('export const GOES = (a: string | null): string =>\n  a\nexport const SAID: Readonly<Record<string, string>> = {\n  one: \'x\',\n  two: (n: number): string => `${n}`,\n}\n'))
    expect([...words]).toEqual(['GOES', 'SAID.two'])
    expect(printed('`a ${GOES} ${GOES(1)} ${SAID.one} ${SAID.two}`', words)).toEqual(['GOES', 'SAID.two'])
  })
})
