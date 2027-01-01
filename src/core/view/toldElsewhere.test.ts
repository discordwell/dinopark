/**
 * A name on a gate is the same whoever numbered it: the road's scenery is made in the worker, which has told other words before it than the page has (data/told.ts; playtest of 2026-12-31: three of three came out on the road to a page
 * that had stopped). The worker here is a thread of its own, as the page's is: modules reset in one thread are still one table under Node's own loader, and this test had passed on that.
 */
import { Worker } from 'node:worker_threads'
import { describe, expect, it } from 'vitest'
import { hears, toldAs } from '../data/told.ts'
import { placeSign, placeVariant } from './placeName.ts'

/** Names numbered in another thread, and all the words that one has told. */
const elsewhere = (names: readonly string[]): Promise<{ readonly sent: readonly number[]; readonly words: readonly string[] }> => new Promise((done, fail) => {
  const code = `const { parentPort, workerData } = require('node:worker_threads')
    Promise.all([import(workerData.sign), import(workerData.told)]).then(([{ placeVariant }, { toldHere }]) => parentPort.postMessage({ sent: workerData.names.map((n) => placeVariant(n, { dark: true })), words: toldHere() }))`
  new Worker(code, { eval: true, workerData: { names, sign: new URL('./placeName.ts', import.meta.url).href, told: new URL('../data/told.ts', import.meta.url).href } }).once('message', done).once('error', fail)
})
/** What the terminal in a keepers' hall says (hubs.ts gateVariant): no letters for a gate. */
const TERMINAL = JSON.stringify([['The landing'], 0, false])

describe('a sign numbered in the worker', () => {
  it('says no other words on a page that was not told them, and its own on one that was', async () => {
    toldAs(TERMINAL)
    const { sent, words } = await elsewhere(['The landing', 'The hatchery', 'Town'])
    expect(sent.map((v) => placeSign(v)?.name)).toEqual([undefined, undefined, 'TOWN'])
    hears(words)
    expect(sent.map(placeSign)).toEqual(['THE LANDING', 'THE HATCHERY', 'TOWN'].map((name) => expect.objectContaining({ name, dark: true })))
  })
  it('has a number a double holds, with each of its three flags', () => {
    const names = Array.from({ length: 4000 }, (_, i) => `A zone of his, number ${i}`), all = names.map((n) => placeVariant(n, { dark: true, overBox: true, beside: true }))
    expect(all.every(Number.isSafeInteger)).toBe(true)
    expect(new Set(all).size).toBe(names.length)
    expect(placeSign(all[17]!)).toEqual({ name: names[17]!.toUpperCase().replace(/,/g, '?'), dark: true, overBox: true, beside: true })
  })
})
