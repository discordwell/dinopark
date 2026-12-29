import { expect, test } from 'vitest'
import { playRunning } from '../running/play.ts'
import { tunnelCoaster, tunnelLine } from '../running/tunnelBuilders.ts'
import { createRng } from '../rng.ts'
import { act } from './actions.ts'
import { runFor } from './coaster.ts'
import { type FbPark, isLane, isPath, KIND, W } from './park.ts'
import { trackTunnels, tunnelsBy } from './tunnel.ts'

const parkOf = (seed: number): FbPark => ({ ...playRunning(seed, 'careful', { keepers: 'back', days: 9, answers: 'closed' }).run.park, cashM: 500 })
const under = (p: { readonly x: number; readonly y: number }): number => Math.floor(p.y) * W + Math.floor(p.x)

// Playtest day-4, 2026-12-26: his gondola came out of a pen in glass, four metres over a keepers' lane. It was built; from then on every change to it was refused with a noise and no word,
// and ten minutes' drawing was gone, twice. (A ride that is only drawn has no number, a lane has no owner, and the two were taken for the same.)
test.each([[9, 'lane'], [1, 'path']] as const)('a gondola whose glass comes out over a walk is changed as it was built: zoo %i, a %s', (seed, what) => {
  const park = parkOf(seed), id = park.nextId
  // The first of the lines a script lays there whose glass hangs low over one.
  const low = (on: FbPark): boolean => tunnelsBy(on, id).flatMap((t) => t.points).some((p) => p.h < 5 && (what === 'lane' ? isLane : isPath)(park.kind[under(p)]!))
  let laid: { readonly park: FbPark } | null = null
  for (let nth = 1; nth <= 60 && !laid; nth++) { const a = tunnelLine(park, createRng(nth).fork('tunnel'), 200), out = a && act(park, a); if (out && out.ok && low(out.park)) laid = out }
  if (!laid) throw new Error(`no line in glass that hangs low over a ${what}: this tries nothing`)
  // Each of its towers made higher or lower: some of that is too low over what stands there; none of it is the fault of the glass, which stays as it is.
  const line = laid.park.lines!.find((l) => l.id === id)!, said = line.posts.flatMap((post, i) => {
    if (post.what !== 'mast') return []
    const to = act(laid.park, { type: 'line', do: 'lay', id, ring: line.ring, posts: line.posts.map((p, k) => (k === i ? { ...post, high: !post.high } : p)) })
    return [to.ok ? 'built' : to.refusal.code]
  })
  expect(said.length).toBeGreaterThan(0)
  expect(said).not.toContain('glass')
}, 120_000)

test('what is laid under a tunnel once it stands is no fault of its own', () => {
  const lanes = (park: FbPark, id: number): FbPark => { const kind = park.kind.slice(), owner = park.owner.slice(); for (const p of tunnelsBy(park, id).flatMap((t) => t.points)) if (kind[under(p)] !== KIND.pen) { kind[under(p)] = KIND.lane; owner[under(p)] = -1 } return { ...park, kind, owner } }
  const park = parkOf(5), id = park.nextId, line = act(park, tunnelLine(park, createRng(5).fork('tunnel'), 200)!), coaster = act(park, tunnelCoaster(park, createRng(5).fork('tunnel'), 90)!)
  if (!line.ok || !coaster.ok) throw new Error('no ride in glass')
  expect(tunnelsBy(lanes(line.park, id), id)).toHaveLength(tunnelsBy(line.park, id).length)
  const after = lanes(coaster.park, id), { track } = after.coasters!.find((c) => c.id === id)!
  expect(trackTunnels(after, track, runFor(after.coasters!.find((c) => c.id === id)!)!.points, id)).toHaveLength(tunnelsBy(coaster.park, id).length)
}, 120_000)
