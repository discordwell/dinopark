/** isle-4b, 2026-12-23: the hand said "+7 guests a day" of a gondola and its card "+0 guests a day"; seven came. On the island one guest stands for twenty of the zoo's, and the card had divided a count that was the island's own already. */
import { expect, it } from 'vitest'
import { PEN } from '../../core/data/areas.ts'
import { readLine } from '../../core/frontback/line.ts'
import { lineFault, postCells } from '../../core/frontback/lineAct.ts'
import { KIND, type FbPark } from '../../core/frontback/park.ts'
import { playRunning } from '../../core/running/play.ts'
import { stuckAt } from '../../core/view/lineView.ts'
import { write, type LineCardView } from './lineCard.ts'

it('says of a line that is only drawn what the hand said of it, on the island as in the zoo', () => {
  const { run } = playRunning(2, 'optimiser', { lines: 'good' }), line = run.park.lines![0]!
  for (const per of [1, PEN.per]) {
    const drawn = { line: null, reading: readLine(run.park, line), per, sentence: '', says: [], at: null, riding: false, before: null, told: true, crowd: '', gain: null, build: { priceM: 8, paid: true, says: [], guests: 7, stuck: null }, backM: null, sellM: null, cashM: 20, tower: null, hint: false, onward: false, carries: null } as unknown as LineCardView
    expect(write(drawn, false)).toContain('+7 guests a day')
  }
}, 60_000)

it('says which tower of a drawn line is in the way, and of what, when a lane has come under it since (day-2, 2026-12-24)', () => {
  const { run } = playRunning(2, 'optimiser', { lines: 'good' }), { park } = run, line = park.lines![0]!
  // The same line, only drawn: nothing of it stands.
  const bare = (kind: Uint8Array, owner: FbPark['owner']): FbPark => ({ ...park, lines: park.lines!.slice(1), kind, owner })
  const kind = park.kind.slice() as Uint8Array, owner = park.owner.slice()
  for (let c = 0; c < kind.length; c++) if (owner[c] === line.id) { kind[c] = KIND.free; owner[c] = -1 }
  const free = bare(kind, owner)
  expect(lineFault(free, line.posts, line.ring)).toBeNull()
  expect(stuckAt(free, line)).toBeNull()
  const i = line.posts.findIndex((p) => p.what === 'mast'), laid = kind.slice()
  laid[postCells(line.posts[i]!)[0]!] = KIND.lane
  const is = stuckAt(bare(laid, owner), line)
  expect(is).toEqual({ post: i, says: 'Tower 1 is in the way of the keepers’ lane now. Drag it aside.' })
  const card = write({ line: null, reading: readLine(free, line), per: 1, sentence: '', says: [], at: null, riding: false, before: null, told: true, crowd: '', gain: null, build: { priceM: 8, paid: true, says: [], guests: 7, stuck: is!.says }, backM: null, sellM: null, cashM: 20, tower: null, hint: false, onward: false, carries: null } as unknown as LineCardView, false)
  expect(card).toContain(is!.says)
  expect(card).toMatch(/data-action="build"[^>]*disabled/)
}, 60_000)
