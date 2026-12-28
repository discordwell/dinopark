import { describe, expect, it } from 'vitest'
import { KEPT_MONTHS, createInbox, type Letter } from './inbox.ts'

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
    expect(box.unread()).toBe(1)
    box.looks(false)
    expect(box.unread()).toBe(0)
  })

  it('leaves one new that does something as it is opened, until he opens it; and does it once', () => {
    const box = createInbox()
    let opened = 0
    box.post({ ...letter('notice'), opened: () => { opened++ } })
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
