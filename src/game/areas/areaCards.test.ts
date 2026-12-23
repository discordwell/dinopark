/** Where the island's panels stand and what they do not move. A card stands beside the thing it is about: the page's own .card (index.html) is moved up and left by half its size, and the areas' must not be. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { CARD_CSS } from '../running/animalCard.ts'
import { placesKept } from './areasUi.ts'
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

// isle-3, 801.jpg: five eggs in the list, and its lines lay over each other.
it('scrolls the tools past the height of the window, and squeezes no row of them', () => {
  const css = at('src/game/areas/areasUi.ts')
  expect(css).toMatch(/\n\.ar \.tools\{[^}]*overflow:auto/)
  expect(css).toContain('.ar .tools>*{flex-shrink:0}')
})

// isle-1: "The animal lists move up as crates empty. I clicked the wrong thing several times."
it('leaves every crate where it was in the list as others are emptied', () => {
  const three = placesKept([], [1, 2, 3])
  expect(three).toEqual([1, 2, 3])
  const two = placesKept(three, [2, 3])
  expect(two).toEqual([null, 2, 3])
  expect(placesKept(two, [2, 3, 9])).toEqual([9, 2, 3])
})

// isle-1, 444-the-room.jpg: on the monitor the landing's sign hung over the hatchery, the panels being drawn after its picture was taken.
it("takes the picture for the room's monitor when the panels and signs of the frame are drawn", () => {
  const code = at('src/game/areas/areasGame.ts'), draw = code.slice(code.indexOf('const draw = (seconds'), code.indexOf('const hears = '))
  expect(draw.match(/control\?\.rendered\(\)/g)).toHaveLength(1)
  for (const drawn of ['ui.draw(model)', 'hud.frame({', 'over_.frame(']) expect(draw.indexOf(drawn)).toBeLessThan(draw.indexOf('control?.rendered()'))
})

// isle-2, 16-seven-hurt.jpg: the cameras' pictures lay over the map just where Saffron and the truck were.
it("stands the control screen's camera pictures in its bar, not over the map", () => {
  const bar = at('src/game/control/bar.ts')
  expect(bar.match(/\n\.ctl-out\{([^}]*)\}/)?.[1]).not.toContain('absolute')
  expect(bar).toContain('bar.append(out, arms, evacuate)')
})
