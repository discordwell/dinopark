/** jobs-4, 2026-12-30 (e 79): the price of a short path lay over the stars of the pen in the hand, and "only '-4' could be read". */
import { expect, it } from 'vitest'
import { ticketWide } from '../../assets/looks/brochure/hand.ts'
import { ticketAt, type Ticket } from './ticketAt.ts'

/** A plan seen as the page draws it, half a pixel to the metre. */
const toScreen = (p: { readonly x: number; readonly z: number }): { x: number; y: number } => ({ x: 600 + (p.x - p.z) * 0.35, y: 300 + (p.x + p.z) * 0.18 })
const stars: Ticket = { at: { x: 100, y: 3, z: 100 }, text: '+108', stars: true }
const lies = (a: Ticket, b: Ticket): boolean => { const p = toScreen(a.at), q = toScreen(b.at); return Math.abs(p.y - q.y) < 34 && Math.abs(p.x - q.x) < (ticketWide(a.text, a.stars) + ticketWide(b.text, b.stars)) / 2 }

it('a price never lies over the stars, nor over another price, however short the way is', () => {
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const long of [1, 2, 5, 12]) {
    const way = Array.from({ length: long }, (_, i) => ({ x: 100 + dx * 24 * i, y: 0.2, z: 100 + dz * 24 * i })), path: Ticket = { at: ticketAt(way, 'Path $0.4M', [stars], toScreen), text: 'Path $0.4M' }, dug: Ticket = { at: ticketAt(way, 'Tunnel $3.0M', [stars, path], toScreen), text: 'Tunnel $3.0M' }
    expect([lies(path, stars), lies(dug, stars), lies(dug, path)], `${dx},${dz} ${long}`).toEqual([false, false, false])
    if (long === 12) expect(way).toContain(path.at)
  }
})

it('stands at the middle of its way where nothing is there', () => {
  const way = Array.from({ length: 5 }, (_, i) => ({ x: 24 * i, y: 0.2, z: 0 }))
  expect(ticketAt(way, 'Path $1.0M', [], toScreen)).toBe(way[2])
})
