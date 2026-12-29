/** isle-4b, 2026-12-23: the hand said "+7 guests a day" of a gondola and its card "+0 guests a day"; seven came. On the island one guest stands for twenty of the zoo's, and the card had divided a count that was the island's own already. */
import { expect, it } from 'vitest'
import { PEN } from '../../core/data/areas.ts'
import { readLine } from '../../core/frontback/line.ts'
import { lineFault, postCells } from '../../core/frontback/lineAct.ts'
import { KIND, type FbPark } from '../../core/frontback/park.ts'
import { playRunning } from '../../core/running/play.ts'
import { stuckAt } from '../../core/view/lineView.ts'
import { write, type LineCardView } from './lineCard.ts'
import { leftDrawn, lessOne, takenUp } from './lineHand.ts'

it('says of a line that is only drawn what the hand said of it, on the island as in the zoo', () => {
  const { run } = playRunning(2, 'optimiser', { lines: 'good' }), line = run.park.lines![0]!
  for (const per of [1, PEN.per]) {
    const drawn = { line: null, reading: readLine(run.park, line), per, sentence: '', says: [], at: null, riding: false, before: null, told: true, crowd: '', gain: null, build: { priceM: 8, paid: true, says: [], guests: 7, stuck: null }, backM: null, sellM: null, cashM: 20, tower: null, hint: false, onward: false, carries: null } as unknown as LineCardView
    expect(write(drawn, false)).toContain('+7 guests a month')
  }
}, 60_000)

// day-6, 2026-12-26, s958 (D250): "Go on drawing" had taken the last station off unseen, and one right click then took the first: "took back everything at once".
it('taken up again a drawing is all there, a right click takes one piece, and put down it is whole', () => {
  const { run } = playRunning(2, 'optimiser', { lines: 'good' }), { posts } = run.park.lines![0]!, whole = { posts, next: 'low' as const, closed: 'station' as const }
  const up = takenUp(whole)
  expect(up).toMatchObject({ posts, closed: null })
  expect(lessOne(up).posts).toEqual(posts.slice(0, -1))
  expect(leftDrawn(up, up)).toEqual(whole)
  // Short of its last station it is half drawn, and waits.
  expect(leftDrawn(lessOne(up), up).closed).toBeNull()
  const short = { ...whole, posts: [posts[0]!, posts.at(-1)!] }
  expect(lessOne(takenUp(short)).posts).toEqual([posts[0]])
}, 60_000)

it('says which tower of a drawn line is in the way, and of what, when a lane has come under it since (day-2, 2026-12-24)', () => {
  // The first zoo of these whose line has a tower.
  const park = [2, 3, 4, 5, 6, 7].reduce<FbPark | null>((found, seed) => { if (found) return found; const { park: its } = playRunning(seed, 'optimiser', { lines: 'good' }).run; return its.lines?.[0]?.posts.some((p) => p.what === 'mast') ? its : null }, null)!, line = park.lines![0]!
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
  expect(is).toEqual({ post: i, says: 'Move pylon 1: the staff path is in the way.' })
  const card = write({ line: null, reading: readLine(free, line), per: 1, sentence: '', says: [], at: null, riding: false, before: null, told: true, crowd: '', gain: null, build: { priceM: 8, paid: true, says: [], guests: 7, stuck: is!.says }, backM: null, sellM: null, cashM: 20, tower: null, hint: false, onward: false, carries: null } as unknown as LineCardView, false)
  expect(card).toContain(is!.says)
  expect(card).toMatch(/data-action="build"[^>]*disabled/)
}, 60_000)
