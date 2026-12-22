/** A card on the island stands beside the thing it is about: the page's own .card (index.html) is moved up and left by half its size, and the areas' must not be. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const at = (f: string): string => readFileSync(join(import.meta.dirname, '..', '..', '..', f), 'utf8')

it("takes the page's own transform off the areas' cards", () => {
  const page = at('index.html').match(/\n\s*\.card \{([^}]*)\}/)
  expect(page?.[1]).toContain('transform: translate(-50%, -50%)')
  expect(at('src/game/areas/areasUi.ts').match(/\n\.ar \.card\{([^}]*)\}/)?.[1]).toContain('transform:none')
})
