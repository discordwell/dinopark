import { beforeEach, describe, expect, it, vi } from 'vitest'
import { keepZoo, zooOf } from '../../core/keep/zooKeep.ts'
import { openGames, type Stands } from './gameSave.ts'

/** A browser's storage, with room for so many characters. */
class Shelf {
  readonly all = new Map<string, string>()
  room = Infinity
  getItem(k: string): string | null { return this.all.get(k) ?? null }
  setItem(k: string, v: string): void {
    if ([...this.all].reduce((n, [key, x]) => n + (key === k ? 0 : x.length), v.length) > this.room) throw new Error('full')
    this.all.set(k, v)
  }
  removeItem(k: string): void { this.all.delete(k) }
}
let shelf: Shelf
beforeEach(() => { shelf = new Shelf(); vi.stubGlobal('window', { localStorage: shelf }) })

const zoo = (seed: number): Stands => ({ at: 'zoo', zoo: keepZoo(zooOf({ seed, endsAt: 3, entries: [], tick: 40 })) })
const seedOf = (g: { stands: unknown } | null): number => (g!.stands as { zoo: { run: { seed: number } } }).zoo.run.seed
const jpeg = 'data:image/jpeg;base64,AAAA'

describe('three games in one browser', () => {
  it('keeps each in its own place, and opens the one played last', () => {
    const games = openGames(() => {})
    games.play(1).put(zoo(5), { where: 'The zoo, day 1' })
    games.play(3).put(zoo(7), { where: 'The zoo, day 9', guests: '80 guests yesterday' })
    const again = openGames(() => {})
    expect(again.all().map((g) => g && seedOf(g))).toEqual([5, null, 7])
    expect(again.last()).toMatchObject({ n: 3, says: { where: 'The zoo, day 9', guests: '80 guests yesterday' } })
    again.play(1)
    expect(openGames(() => {}).last()!.n).toBe(1)
  })
  it('throws one away for good, though its page writes it down once more as it goes', () => {
    const games = openGames(() => {}), save = games.play(2)
    save.put(zoo(5))
    save.picture({ seen: jpeg, whole: jpeg })
    games.clear(2)
    save.put(zoo(5))
    save.picture({ seen: jpeg, whole: jpeg })
    expect(games.all()).toEqual([null, null, null])
    expect(shelf.getItem('dinopark.picture.2')).toBeNull()
  })
  it('gives one out as a file with its picture, and takes it in anywhere', () => {
    const games = openGames(() => {}), save = games.play(1)
    save.put(zoo(5), { where: 'The zoo, day 1' })
    save.picture({ seen: jpeg, whole: jpeg })
    const file = games.file(1)!
    shelf = new Shelf()
    vi.stubGlobal('window', { localStorage: shelf })
    const other = openGames(() => {})
    expect(other.putIn(2, file)).toBe(true)
    expect(other.all()[1]).toMatchObject({ n: 2, says: { where: 'The zoo, day 1' }, photo: { seen: jpeg, whole: jpeg } })
  })
  it('keeps the pictures he took and hung with their game, in its file too, and says so where there is no room for one more (R400)', () => {
    const one = { url: jpeg, says: 'Where the lamp was', day: 24 }, two = { url: jpeg, says: '', day: 26 }, games = openGames(() => {}), save = games.play(1)
    save.put(zoo(5))
    expect(save.wall).toEqual([])
    expect(save.hangs([one])).toBe(true)
    expect(openGames(() => {}).play(1).wall).toEqual([one])
    expect(games.putIn(3, games.file(1)!)).toBe(true)
    expect(games.play(3).wall).toEqual([one])
    // One that finds no room does not hang, those that hang stay, and the game is saved as before.
    shelf.room = 40
    expect(save.hangs([one, two])).toBe(false)
    expect(save.wall).toEqual([one])
    expect(save.works).toBe(true)
    expect(save.hangs([])).toBe(true)
    expect(save.wall).toEqual([])
    games.clear(3)
    expect(shelf.getItem('dinopark.wall.3')).toBeNull()
  })
  it('keeps the photograph of the town\'s last day with its game, in its file too, and none of it for the next game in that place', () => {
    const kept = { url: jpeg, says: 'Our last day with the town, month 6.' }, games = openGames(() => {}), save = games.play(1)
    save.put(zoo(5))
    expect(save.keepsake).toBeNull()
    // The one of a day of his own on the island (R388) lies beside it.
    const own = { url: jpeg, says: 'TIGER’S DAY, day 16.' }
    expect(save.ownDay).toBeNull()
    save.keeps(kept)
    save.keepsOwnDay(own)
    // And the town's picture of the zoo he left, till its morning (R420).
    const left = { url: jpeg, says: 'The town keeps your old zoo for a park. Somebody waters the blossom.' }
    expect(save.left).toBeNull()
    save.keepsLeft(left)
    // And the letters of his inbox: whoever has none kept yet is told so apart from one that is empty.
    const inbox = '{"seen":["ask:2"],"posted":[]}'
    expect(save.inbox).toBeNull()
    save.keepsInbox(inbox)
    expect(openGames(() => {}).play(1)).toMatchObject({ keepsake: kept, ownDay: own, left, inbox })
    expect(games.putIn(3, games.file(1)!)).toBe(true)
    expect(games.play(3)).toMatchObject({ keepsake: kept, ownDay: own, left, inbox })
    games.clear(3)
    expect(games.play(3).inbox).toBeNull()
    save.keepsLeft(null)
    expect(openGames(() => {}).play(1).left).toBeNull()
    // With the place on the island where he has stood it (D295), and without one that is none.
    const stood = { ...kept, at: { area: 'stables', x: 210.5, z: 96 } }
    save.keeps(stood)
    expect(openGames(() => {}).play(1).keepsake).toEqual(stood)
    save.keeps({ ...kept, at: { area: 'stables', x: Number.NaN, z: 96 } })
    expect(openGames(() => {}).play(1).keepsake).toEqual(kept)
    // That it has been hung on his wall as well (D325): one he takes down there is not hung again.
    save.keepsOwnDay({ ...own, walled: true })
    expect(openGames(() => {}).play(1).ownDay).toEqual({ ...own, walled: true })
    save.keeps(null)
    expect(games.play(1).keepsake).toBeNull()
    games.clear(3)
    expect(shelf.getItem('dinopark.keepsake.3')).toBeNull()
    expect(shelf.getItem('dinopark.ownday.3')).toBeNull()
    expect(shelf.getItem('dinopark.left.3')).toBeNull()
    // One that finds no room is no reason to say that nothing is saved.
    shelf.room = 40
    save.keeps(kept)
    expect(save.works).toBe(true)
  })
  it('refuses what is no game, and leaves what is there', () => {
    const games = openGames(() => {})
    games.play(1).put(zoo(5))
    for (const text of ['', '{}', 'null', '{"dinopark":1,"game":"{}"}', JSON.stringify({ dinopark: 1, game: 7 })]) expect(games.putIn(1, text), text).toBe(false)
    expect(seedOf(games.all()[0]!)).toBe(5)
  })
  it('a picture that finds no room costs only the picture', () => {
    const failed = vi.fn(), games = openGames(failed), save = games.play(1)
    save.put(zoo(5))
    shelf.room = shelf.getItem('dinopark.game')!.length + 20
    save.picture({ seen: jpeg, whole: jpeg })
    expect(save.works).toBe(true)
    expect(failed).not.toHaveBeenCalled()
    expect(games.all()[0]!.photo).toBeNull()
  })
  it('says once that nothing can be kept', () => {
    const failed = vi.fn(), save = openGames(failed).play(1)
    shelf.room = 10
    save.put(zoo(5))
    save.put(zoo(5))
    expect(failed).toHaveBeenCalledTimes(1)
  })
  it('a save that is no save makes room, and is kept aside', () => {
    shelf.setItem('dinopark.game', 'not a game')
    const games = openGames(() => {})
    expect(games.spoilt).toBe(true)
    expect(games.all()[0]).toBeNull()
    expect(shelf.getItem('dinopark.game.aside')).toBe('not a game')
  })
})
