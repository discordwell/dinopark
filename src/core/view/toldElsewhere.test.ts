/** A name on a gate is the same whoever numbered it: the road's scenery is made in the worker, which counts its words for itself (data/told.ts; playtest of 2026-12-31: three of three came out on the road to a page that had stopped). */
import { describe, expect, it, vi } from 'vitest'

/** A table of its own, as the worker has one. */
async function elsewhere(): Promise<typeof import('./placeName.ts') & typeof import('../data/told.ts')> {
  vi.resetModules()
  return { ...(await import('./placeName.ts')), ...(await import('../data/told.ts')) }
}

describe('a sign numbered in the worker', () => {
  it('says its own name on a page that has told other words first', async () => {
    const worker = await elsewhere(), sent = [worker.placeVariant('The landing', { dark: true }), worker.placeVariant('The hatchery'), worker.placeVariant('Town')], words = worker.toldHere()
    const page = await elsewhere()
    // What the terminal in a keepers' hall says (hubs.ts gateVariant): no letters for a gate.
    page.toldAs(JSON.stringify([['The landing'], 0, false]))
    expect(sent.map((v) => page.placeSign(page.heardHere(v, words)))).toEqual([expect.objectContaining({ name: 'THE LANDING', dark: true }), expect.objectContaining({ name: 'THE HATCHERY', dark: false }), expect.objectContaining({ name: 'TOWN' })])
  })
})
