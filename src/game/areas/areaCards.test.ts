/** A card on the island stands beside the thing it is about: the page's own .card (index.html) is moved up and left by half its size, and the areas' must not be. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { CARD_CSS } from '../running/animalCard.ts'
import { BREED_CSS } from './breedUi.ts'

const at = (f: string): string => readFileSync(join(import.meta.dirname, '..', '..', '..', f), 'utf8')

it("takes the page's own transform off the areas' cards", () => {
  const page = at('index.html').match(/\n\s*\.card \{([^}]*)\}/)
  expect(page?.[1]).toContain('transform: translate(-50%, -50%)')
  expect(at('src/game/areas/areasUi.ts').match(/\n\.ar \.card\{([^}]*)\}/)?.[1]).toContain('transform:none')
})

// The breeding page's `.near`, four diamonds in a line, laid the card of an animal seen from close by out in a line too: a bare box with a name in it.
it("lays no rule of the breeding page on an animal's card", () => {
  const rule = (css: string): string[] => [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1]!.split(',').map((x) => x.trim()))
  const cards = new Set([...CARD_CSS.matchAll(/\.run-animal\.([a-z]+)/g)].map((m) => m[1]!))
  expect(cards).toContain('near')
  expect(rule(BREED_CSS).filter((s) => cards.has(/^\.([a-z]+)$/.exec(s)?.[1] ?? ''))).toEqual([])
})
