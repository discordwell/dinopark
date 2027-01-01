/**
 * day-7, 2026-12-27 (D372): his line round the lake. "No tower may stand in the meadow", "No cabin turns as sharply as that", fifteen tries; and "a click near a path ends the line as a station" though he
 * was going on.
 */
import { beforeAll, expect, it } from 'vitest'
import { cableFault, postCells, postFault, reaches, stationSpots, turnFault } from '../frontback/lineAct.ts'
import { postAt } from '../frontback/line.ts'
import { H, W, cellOf, isPath, xOf, yOf, type FbPark, type LinePost } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import { aimAt, litFor, withAim, type Hold } from './lineView.ts'

let parks: readonly FbPark[] = []
beforeAll(() => { parks = [5, 7, 101].map((seed) => ({ ...playRunning(seed, 'follower', { days: 6, gardens: 'none', answers: 'closed' }).run.park, cashM: 400 })) }, 120_000)

const middle = (cell: number): { readonly x: number; readonly y: number } => ({ x: xOf(cell) + 0.5, y: yOf(cell) + 0.5 })
/** A press there with that in the hand: what it holds after it, as the hand keeps it. */
const pressed = (hold: Hold, a: NonNullable<ReturnType<typeof aimAt>>, at: { readonly x: number; readonly y: number }): Hold => ({ ...hold, posts: withAim(hold.posts, a), pressed: { ...at, post: a.add.at(-1)! } })

it('a press on a path sets a tower beside it and the line goes on; a second on the same place makes that its last station', () => {
  let went = 0, ended = 0
  for (const park of parks) for (const from of [0.2, 0.5, 0.8]) {
    const spots = stationSpots(park), start = spots[Math.floor(spots.length * from)]!.post, hold: Hold = { posts: [start], next: 'low' }
    for (let cell = 0; cell < W * H; cell += 3) {
      if (!isPath(park.kind[cell]!) || Math.hypot(postAt(start).x - xOf(cell), postAt(start).y - yOf(cell)) < 8) continue
      const at = middle(cell), a = aimAt(park, hold, at)!
      if (a.fault || a.closes) { if (a.closes) expect(a.beside).toBeUndefined(); continue }
      went++
      expect(a.add.at(-1)!.what).toBe('mast')
      const next = pressed(hold, a, at), again = aimAt(park, next, at)!
      // It is said where a station has room there, and there alone.
      expect(again.closes === 'station', `${cell}`).toBe(a.beside === true)
      if (!a.beside) continue
      ended++
      const whole = withAim(next.posts, again)
      expect(again.instead).toBe(true)
      expect(whole.at(-1)!.what).toBe('station')
      // The tower of the first press is gone for it, and nothing of the line stands twice.
      expect(whole.includes(next.posts.at(-1)!)).toBe(false)
      expect(new Set(whole.flatMap(postCells)).size).toBe(whole.flatMap(postCells).length)
      // Pressed somewhere else he goes on.
      const on = { x: at.x + (at.x < W / 2 ? 3 : -3), y: at.y }
      expect(aimAt(park, next, on)?.instead).toBeUndefined()
    }
  }
  expect(went).toBeGreaterThan(20)
  // How many depends on the zoos played: 26 of 59, and 20 of 84 since their first staff paths go only where they feed (2027-01-01).
  expect(ended).toBeGreaterThan(went * 0.2)
}, 120_000)

it('where no tower stands as he points, the nearest that would is shown, and it does', () => {
  let faults = 0, shown = 0
  for (const park of parks) {
    const spots = stationSpots(park), start = spots[Math.floor(spots.length / 2)]!.post, first = litFor(park, { posts: [start], next: 'low' }), one: LinePost = { what: 'mast', cell: first[Math.floor(first.length / 3)]!, high: false }, hold: Hold = { posts: [start, one], next: 'low' }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const at = middle(cellOf(x, y)), a = aimAt(park, hold, at)
      if (!a?.fault || a.fault.code === 'half-line') continue
      faults++
      if (a.would === null) { expect(litFor(park, hold)).toHaveLength(0); continue }
      const w = a.would!
      shown++
      expect(w.what).toBe('mast')
      expect(postFault(park, w, -1, hold.posts)).toBeNull()
      expect(reaches(one, w, park)).toBe(true)
      expect(cableFault(park, one, w) ?? turnFault(park, hold.posts, w)).toBeNull()
      // Pointed at, it is what the next press sets.
      const there = aimAt(park, hold, postAt(w))!
      expect(there.fault).toBeNull()
    }
  }
  expect(faults).toBeGreaterThan(20)
  expect(shown).toBeGreaterThan(20)
}, 120_000)
