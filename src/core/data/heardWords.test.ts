// Addendum 33, "For the tool": three step-mode players learned animal.tell, animal.near and animal.coming by being hurt.
// Every sound they quote in their accounts has plain words in the one table step mode prints beside each name.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { heardWords } from './heardWords.ts'

const ACCOUNTS = ['night-step-11', 'night-step-12', 'night-step-13'].map((d) => readFileSync(`docs/play/${d}/notes.md`, 'utf8'))
const NAME = /\b(?:animal|pack|member|player|rifle|rack|relay|job|step|radio|door|station|big|night|sting|way)\.[a-zA-Z.]*[a-zA-Z](?::[a-z]+)?/g

describe('the plain words for what is heard', () => {
  it('has words for every sound the step-mode accounts quote', () => {
    const names = [...new Set(ACCOUNTS.flatMap((text) => text.match(NAME) ?? []))].sort()
    expect(names).toEqual(expect.arrayContaining(['animal.tell', 'animal.near', 'animal.coming']))
    expect(names.filter((name) => heardWords(name) === null)).toEqual([])
  })

  it('has words for every sound an animal near you makes, the growl that comes before a bite first', () => {
    // A player in step mode was given `animal.growl` and `animal.prowl` as bare names all night (R265).
    const said = ['engine.ts', 'coming.ts'].flatMap((f) => readFileSync(`src/game/sound/${f}`, 'utf8').match(/'animal\.[a-z.]+(?::[a-z]+)?'/g) ?? [])
    const names = [...new Set(said.map((name) => name.slice(1, -1)))]
    expect(names).toEqual(expect.arrayContaining(['animal.growl', 'animal.growl:held', 'animal.prowl']))
    expect(names.filter((name) => heardWords(name) === null)).toEqual([])
  })

  it('says a kind by its name and a held sound ending as its end', () => {
    expect(heardWords('animal.hiss:rattle')).toBe(heardWords('animal.hiss'))
    expect(heardWords('animal.feed:stop')).toBe(`${heardWords('animal.feed')}, stopping`)
    expect(heardWords('no.such')).toBeNull()
  })
})
