import { expect, test } from 'vitest'
import { shelfTiles, tabOpen, tabRow, tabsShown, type Shelf } from './shelves.ts'

const tile = { id: 'x', name: 'Hedge', icon: '<svg></svg>', price: '$0.1M' }
const garden: Shelf = { tab: 'garden', tiles: [tile] }

test('a tab stands only while it has something in it, and the animals alone need no tabs', () => {
  expect(tabsShown([])).toEqual([])
  expect(tabsShown([{ tab: 'rides', tiles: [] }])).toEqual([])
  expect(tabRow([], 'animals', false)).toBe('')
  expect(tabsShown([garden])).toEqual(['animals', 'garden'])
  expect(tabsShown([garden, { tab: 'rides', tiles: [tile] }])).toEqual(['animals', 'rides', 'garden'])
})

test('a tab that empties gives the palette back to the animals', () => {
  expect(tabOpen([garden], 'garden')).toBe('garden')
  expect(tabOpen([], 'garden')).toBe('animals')
})

test('what a tile is called and handed back as is escaped', () => {
  expect(shelfTiles({ tab: 'garden', tiles: [{ ...tile, id: 'a"b', name: '<b>' }] })).toContain('data-id="a&quot;b"')
})
