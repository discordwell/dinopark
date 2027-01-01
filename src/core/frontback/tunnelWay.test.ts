/**
 * Where the glass gets in, when it does not from where the track or the cable ends (a newcomer, 2027-01-01: "The track cannot get in here: start farther away" from three sides of a pen, and no word which).
 */
import { expect, it } from 'vitest'
import { createRng } from '../rng.ts'
import { act, type Action } from './actions.ts'
import { stationCells, stood } from './coasterAct.ts'
import { goesOn, nextPieces, wayTo, type Half } from './coasterWay.ts'
import { cableFault, postFault, reaches, stationSpots } from './lineAct.ts'
import { postAt } from './line.ts'
import { cellOf, newFbPark, sideOf, xOf, yOf, type FbPark, type LinePost } from './park.ts'
import { glassTo, leadsIn, mouthsTo, towerIn, waysLeft } from './tunnelWay.ts'

const done = (p: FbPark, a: Action): FbPark => { const out = act(p, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return { ...out.park, cashM: 1e6 } }
const park = [[6, 6], [17, 6]].reduce<FbPark>((p, [x, y]) => done(p, { type: 'pen', species: 'stegosaurus', corner: cellOf(x!, y!), turn: 'south', fence: 'electric' }), { ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1e6 })
const middle = (p: FbPark['pens'][number]): { readonly x: number; readonly y: number } => ({ x: xOf(p.corner) + sideOf(p) / 2, y: yOf(p.corner) + sideOf(p) / 2 })
const last = <T>(steps: Generator<void, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value } }

it('of a track: squares it can be led to first, and from there it goes in', () => {
  const rng = createRng(5), spots = stationSpots(park), at = middle(park.pens[0]!)
  let shut = 0, shown = 0, late = 0
  for (let k = 0; k < 1500 && !(shut > 1 && late > 2); k++) {
    const { corner, turn, door } = spots[rng.int(spots.length)]!.post, station = { corner, turn, door, flip: k % 2 === 0 }, on = stood(park, station)
    if ('code' in on || Math.hypot(xOf(corner) - at.x, yOf(corner) - at.y) > 9) continue
    let h: Half = { station, before: [], after: [], of: on.id }
    for (let i = 0; i < 1 + (k % 3); i++) { const next = nextPieces(on.park, h, 2).filter((n) => !n.closes); if (next.length) h = { ...h, before: [...h.before, next[rng.int(next.length)]!.to] } }
    // A dead end leads nowhere, and says so without the glass.
    if (!goesOn(on.park, h, 3)) continue
    const no = glassTo(on.park, h, at)
    if (!('code' in no) || no.code !== 'glass' || no.why !== 'reach') continue
    // One asking tries some of the ways in and no more: with others left the hand asks on before it says that there is none.
    let more: ReturnType<typeof glassTo> = no
    while ('code' in more && waysLeft(h.before)) more = glassTo(on.park, h, at)
    if (!('code' in more)) { late++; continue }
    shut++
    const from = last(leadsIn(on.park, h, at, 2))
    if (from.length) shown++
    for (const cell of from) {
      expect(stationCells(station)).not.toContain(cell)
      expect('code' in glassTo(on.park, { ...h, before: [...h.before, ...wayTo(on.park, h, cell, 2)!] }, at), `from ${xOf(cell)},${yOf(cell)}`).toBe(false)
    }
  }
  expect([shut > 1, shown > 0, late > 2], `${shut} shut, ${shown} with a way, ${late} found late`).toEqual([true, true, true])
}, 60_000)

it('of a cable: wherever a station stands on open ground it goes in, and past a pylon that is turned away from the pen a tower is shown from which it does', () => {
  let shut = 0, shown = 0
  const at = middle(park.pens[0]!)
  for (const { post } of stationSpots(park).filter((_, i) => i % 9 === 0)) {
    if ('code' in mouthsTo(park, post, at, false, -1, [post])) shut++
  }
  expect(shut).toBe(0)
  for (const { post } of stationSpots(park).filter((_, i) => i % 9 === 0)) {
    const q = postAt(post), away: LinePost = { what: 'mast', cell: cellOf(Math.round(q.x + Math.sign(q.x - at.x || 1) * 5), Math.round(q.y)), high: false }, all = [post, away]
    if (away.cell < 0 || postFault(park, away, -1, [post]) || !reaches(post, away) || cableFault(park, post, away)) continue
    const no = mouthsTo(park, away, at, false, -1, all)
    if (!('code' in no) || no.code !== 'glass' || no.why !== 'reach') continue
    if (++shut > 6) break
    const tower: LinePost | null = last(towerIn(park, all, at, -1))
    if (!tower) continue
    shown++
    expect(postFault(park, tower, -1, all)).toBe(null)
    expect('code' in mouthsTo(park, tower, at, false, -1, [...all, tower])).toBe(false)
  }
  expect([shut > 2, shown > 0], `${shut} shut, ${shown} with a way`).toEqual([true, true])
}, 60_000)
