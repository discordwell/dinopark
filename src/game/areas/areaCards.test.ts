/** Where the island's panels stand and what they do not move. A card stands beside the thing it is about: the page's own .card (index.html) is moved up and left by half its size, and the areas' must not be. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { NOTHING_HELD } from '../../core/view/lineView.ts'
import { isFull } from '../builder/panels.ts'
import { leftDrawn } from '../running/lineHand.ts'
import { CARD_CSS, isArmed } from '../running/animalCard.ts'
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

// breeds-3: "$3M for an electric fence nobody wanted": the card opened with the button where the last click was. zoo's own card too.
it('does nothing that costs money until the pointer has gone somewhere since the card opened', () => {
  const at = { x: 640, y: 400 }
  for (const costs of ['fence', 'unfence', 'mend', 'tower', 'crate', 'move', 'sell']) {
    expect(isArmed(costs, at, at)).toBe(false)
    expect(isArmed(costs, at, { x: 642, y: 401 })).toBe(false)
    expect(isArmed(costs, at, { x: 640, y: 410 })).toBe(true)
    expect(isArmed(costs, null, at)).toBe(true)
  }
  expect(isArmed('x', at, at)).toBe(true)
})

// breeds-2: SUPERGRAPE became SUPERGRA without a word.
it('knows a name box that takes no more letters', () => {
  const box = (value: string, from = value.length, to = from) => ({ value, maxLength: 8, selectionStart: from, selectionEnd: to })
  expect(isFull(box('SUPERGR'), 'A')).toBe(false)
  expect(isFull(box('SUPERGRA'), 'P')).toBe(true)
  // Typed over what is marked it fits.
  expect(isFull(box('SUPERGRA', 0, 8), 'P')).toBe(false)
  expect(isFull({ ...box('any length'), maxLength: -1 }, 'x')).toBe(false)
})

// breeds-1: a click on "1 young, 8 guests" while a loop was being drawn opened a list and threw the half-drawn loop away.
it('lets no sign over the ground take a click while something is in hand', () => {
  const css = at('src/game/areas/areasUi.ts')
  expect(css.match(/\n\.ar \.chips\.busy \.chip\{([^}]*)\}/)?.[1]).toContain('pointer-events:none')
  expect(css).toContain("chips.classList.toggle('busy', m.tool !== null || m.busy)")
})

// breeds-1: the pink chalk of one gondola station stood at the hatchery's gate for the rest of the game, after a right click and Escape.
it('keeps no single station of a line that was given up, and keeps a line half drawn', () => {
  const post = { kind: 'station', cell: 5, turn: 'south', high: false } as unknown as Parameters<typeof leftDrawn>[0]['posts'][number], none = { ...NOTHING_HELD, closed: null }
  expect(leftDrawn({ ...none, posts: [post] }, none).posts).toEqual([])
  const half = { ...none, posts: [post, post] }
  expect(leftDrawn(half, none)).toBe(half)
})

// breeds-1: the view slid away under the pointer when the wheel turned: the second notch of a frame asked the ground of a view already left.
it('shows the scene the view after every notch of the wheel', () => {
  const code = at('src/game/areas/areasGame.ts'), zoom = code.slice(code.indexOf('const zoom = ('), code.indexOf('const onDown = '))
  expect(zoom.indexOf('scene.look(view)')).toBeGreaterThan(zoom.indexOf('view = clampView('))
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
