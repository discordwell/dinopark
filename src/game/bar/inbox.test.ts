import { describe, expect, it } from 'vitest'
import { KEPT_MONTHS, createInbox, openKept, type Letter } from './inbox.ts'

const letter = (key: string, says = key): Letter => ({ key, from: 'Somebody', says })
const keys = (box: ReturnType<typeof createInbox>): string[] => box.list().map((l) => l.key)

describe('the inbox', () => {
  it('keeps what stands for as long as it is so, and lets it go when it is done', () => {
    const box = createInbox()
    box.stands([letter('goal'), letter('wish')], 1)
    expect(keys(box).sort()).toEqual(['goal', 'wish'])
    box.stands([letter('goal')], 1)
    expect(keys(box)).toEqual(['goal'])
  })

  it('has what is agreed below all the others, never new, and says nothing as it comes', () => {
    const box = createInbox(), agreed: Letter = { ...letter('party'), agreed: true }
    box.stands([letter('goal')], 1)
    box.looks(true)
    box.stands([agreed, letter('goal')], 1)
    expect([box.unread(), box.came()]).toEqual([1, 0])
    box.stands([agreed, letter('goal'), letter('wish')], 1)
    expect(keys(box)).toEqual(['wish', 'goal', 'party'])
    expect(box.list().at(-1)!.fresh).toBe(false)
  })

  it('keeps a posted letter until it is read, however many months that takes', () => {
    const box = createInbox()
    box.stands([], 1)
    box.post(letter('stamp'))
    for (let month = 2; month < 40; month++) box.stands([], month)
    expect(box.unread()).toBe(1)
    expect(keys(box)).toEqual(['stamp'])
  })

  it('keeps it for a while after it was read, and then it is gone', () => {
    const box = createInbox()
    box.stands([], 5)
    box.post(letter('stamp'))
    box.press('stamp')
    expect(box.unread()).toBe(0)
    box.stands([], 5 + KEPT_MONTHS)
    expect(keys(box)).toEqual(['stamp'])
    box.stands([], 6 + KEPT_MONTHS)
    expect(keys(box)).toEqual([])
  })

  it('counts as read what lay there as the window was open, once it is shut', () => {
    const box = createInbox()
    box.stands([letter('goal')], 1)
    box.looks(true)
    box.sees(['goal'])
    expect(box.unread()).toBe(1)
    box.looks(false)
    expect(box.unread()).toBe(0)
  })

  // Three newcomers of 2027-01-02, their first press in the morning after the night: the window was held back, they pressed again, and the red 6 was gone. "I don't know what they said."
  it('counts nothing as read that did not lie before his eyes', () => {
    const box = createInbox()
    box.stands([letter('goal'), letter('wish')], 1)
    box.looks(true)
    box.looks(false)
    expect(box.unread()).toBe(2)
    box.looks(true)
    box.sees(['wish'])
    box.looks(false)
    expect(box.list().filter((l) => l.fresh).map((l) => l.key)).toEqual(['goal'])
  })

  it('leaves one new that has more to it than its line, until he opens it; and what goes with that happens once', () => {
    const box = createInbox()
    let opened = 0
    box.stands([], 1)
    box.post({ ...letter('notice'), text: [{ says: 'All of it.' }] }, () => { opened++ })
    box.looks(true)
    box.looks(false)
    expect(box.unread()).toBe(1)
    box.press('notice')
    box.press('notice')
    box.press('notice')
    expect(opened).toBe(1)
    expect(box.unread()).toBe(0)
  })

  it('says how many have come, and not what stood there as the game was opened', () => {
    const box = createInbox()
    box.stands([letter('goal')], 1)
    expect(box.came()).toBe(0)
    box.stands([letter('goal'), letter('offer')], 1)
    box.post(letter('stamp'))
    expect(box.came()).toBe(2)
    expect(box.came()).toBe(0)
  })

  it('keeps its order while he looks: a letter he has pressed stays under his hand, and a new one lies on top', () => {
    const box = createInbox()
    box.stands([letter('a'), letter('b'), letter('c')], 1)
    box.looks(true)
    const before = keys(box)
    box.press(before[0]!)
    expect(keys(box)).toEqual(before)
    box.post(letter('new'))
    expect(keys(box)).toEqual(['new', ...before])
    box.looks(false)
    box.looks(true)
    expect(keys(box).at(-1)).not.toBe('new')
  })

  it('has the unread first, one letter open at a time, and the words as they are now', () => {
    const box = createInbox()
    box.stands([letter('a'), letter('b')], 1)
    box.press('b')
    expect(box.list().map((l) => [l.key, l.open])).toEqual([['a', false], ['b', true]])
    box.press('a')
    expect(box.list().filter((l) => l.open).map((l) => l.key)).toEqual(['a'])
    box.stands([letter('a', '4 of 5'), letter('b')], 1)
    expect(box.list().find((l) => l.key === 'a')!.says).toBe('4 of 5')
  })
})

describe('the inbox kept with the game', () => {
  /** What the page after this one finds. */
  const kept = (what: (box: ReturnType<typeof createInbox>) => void, standing: readonly Letter[] = [], month = 4): string => {
    let text = ''
    const box = createInbox(null, (t) => { text = t })
    box.stands(standing, month)
    what(box)
    return text
  }

  // A visit's row becomes the letter that says what came of it, and a stamp says what he has chosen since (2027-01-01).
  it('takes one posted by the key of another for the same letter in other words: no new one, and read if that was', () => {
    for (const read of [false, true]) {
      const box = createInbox()
      box.stands([letter('been')], 1)
      if (read) box.press('been')
      box.came()
      box.post({ ...letter('been'), says: 'Paid.' })
      box.stands([], 1)
      expect([box.came(), box.unread(), box.list().map((l) => l.says)]).toEqual([0, read ? 0 : 1, ['Paid.']])
    }
  })

  it('has every posted letter again on the next page, all of it, and new if it was not read', () => {
    const notice = { ...letter('notice'), mark: 'ministry', pays: '+$2M', text: [{ head: 'News.', says: 'We close.' }, { says: 'Within the year.' }], image: 'data:image/jpeg;base64,AAAA' }
    const box = createInbox(kept((b) => { b.post(notice); b.post(letter('stamp')); b.press('stamp') }))
    box.stands([], 4)
    expect(box.unread()).toBe(1)
    expect(box.list().map(({ key, fresh }) => [key, fresh])).toEqual([['notice', true], ['stamp', false]])
    expect(box.list()[0]).toMatchObject(notice)
    // Nothing came just now: no sound.
    expect(box.came()).toBe(0)
  })

  it('lets a read one lie as long as it had yet, however the months are counted there', () => {
    const text = kept((b) => { b.post(letter('stamp')); b.press('stamp') }), box = createInbox(text)
    box.stands([], 1)
    box.stands([], 1 + KEPT_MONTHS)
    expect(keys(box)).toEqual(['stamp'])
    box.stands([], 2 + KEPT_MONTHS)
    expect(keys(box)).toEqual([])
  })

  it('knows what he had read of what stands yet, and has the rest as new', () => {
    const all = [letter('goal'), letter('wish')], box = createInbox(kept((b) => b.press('goal'), all))
    box.stands(all, 4)
    expect(box.list().map(({ key, fresh }) => [key, fresh])).toEqual([['wish', true], ['goal', false]])
  })

  it('takes nothing that is no letter out of a file, and no picture that is none', () => {
    expect(openKept(null)).toBeNull()
    expect(openKept('no json')).toEqual({ seen: [], posted: [] })
    const { posted } = openKept(JSON.stringify({ seen: 3, posted: [null, { key: 'a' }, { key: 'b', from: 'x', says: 'y', image: 'javascript:alert(1)', text: [{ says: 3 }, { says: 'z' }], picture: '<img src=x onerror=alert(1)>' }] }))!
    expect(posted).toEqual([{ key: 'b', from: 'x', says: 'y', text: [{ says: 'z' }] }])
  })

  it('leaves the photographs out before the game has no room', () => {
    const image = `data:image/jpeg;base64,${'A'.repeat(400_000)}`, text = kept((b) => b.post({ ...letter('print'), image }))
    expect(text.length).toBeLessThan(1000)
    expect(openKept(text)!.posted.map((p) => p.key)).toEqual(['print'])
  })
})
