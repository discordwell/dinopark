/**
 * day-5, 2026-12-26, bought a second stegosaurus as company for Bramble: "small disappointment: they live alone, each of them" (D175). Two of a kind that
 * see each other call to one another over the rail, and the page says so. And whoever goes next for its fence is seen to look out over it (R387).
 */
import { describe, expect, it } from 'vitest'
import { act } from '../../core/frontback/actions.ts'
import { kinOf } from '../../core/frontback/looksOver.ts'
import { penById, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { penOptions } from '../../core/frontback/players.ts'
import { playRunning } from '../../core/running/play.ts'
import type { Run } from '../../core/running/state.ts'
import { animalView } from '../../core/view/runView.ts'
import { createLife } from './life.ts'

/** A zoo at eleven, with a second of the first animal's kind within its sight, or out of it. */
function zoo(near: boolean): { readonly run: Run; readonly a: FbPen; readonly b: FbPen } {
  for (const seed of [101, 102, 103, 104, 105, 106]) {
    const { run } = playRunning(seed, 'follower', { days: 4, answers: 'closed' }), rich: FbPark = { ...run.park, cashM: 500 }, [a] = rich.pens
    for (const option of penOptions(rich, [a!.species], () => 'wire', 400, false, false)) {
      const out = act(rich, option)
      if (!out.ok) continue
      const b = out.park.pens.at(-1)!
      if ((kinOf(out.park).get(a!.id)?.includes(b.id) ?? false) !== near) continue
      run.park = out.park
      run.tick = 5 * DAY_TICKS + 280
      return { run, a: penById(out.park, a!.id)!, b }
    }
  }
  throw new Error('no ground for two of a kind')
}
const middle = (p: FbPen): { x: number; z: number } => ({ x: (xOf(p.corner) + sideOf(p) / 2) * 24, z: (yOf(p.corner) + sideOf(p) / 2) * 24 })
const frame = { signs: [], mends: [], need: { kind: 'open' as const } }

describe('two of a kind, a pen each', () => {
  it('call to one another over the rail where they see each other: one calls, the other comes and answers', () => {
    const { run, a, b } = zoo(true), life = createLife()
    let calls = 0, answers = 0, says = ''
    for (let t = 0; t < 400; t += 0.1) {
      const poses = life.frame(run, 0.1)
      for (const c of life.called()) {
        if (c.to === undefined) continue
        const [from, to] = [c.pen, c.to].map((id) => penById(run.park, id)!) as [FbPen, FbPen], pose = poses.get(`pen:${from.id}:animal`)!, toward = Math.atan2(middle(to).x - middle(from).x, middle(to).z - middle(from).z)
        expect([a.id, b.id]).toContain(to.id)
        // It stands on that side of its pen, and looks there.
        expect((pose.x - middle(from).x) * Math.sin(toward) + (pose.z - middle(from).z) * Math.cos(toward)).toBeGreaterThan(sideOf(from) * 24 * 0.25)
        expect(Math.cos(pose.facing! - toward)).toBeGreaterThan(0.9)
        if (life.doing(to.id)?.to === from.id && life.doing(to.id)!.there) answers++
        else { calls++; says = animalView(run, from.id, life.doing(from.id), frame)!.does }
        expect(says).toMatch(new RegExp(`Calling to (${a.name}|${b.name})`))
      }
    }
    expect(calls).toBeGreaterThan(3)
    expect(answers).toBeGreaterThan(calls / 2)
    expect(animalView(run, a.id, null, frame)!.notes?.map((n) => n.text).join()).toContain(`It sees ${b.name} from here`)
  }, 60_000)

  it('do not where a house, a wood or the distance is between them', () => {
    const { run, a } = zoo(false), life = createLife()
    for (let t = 0; t < 200; t += 0.1) { life.frame(run, 0.1); expect(life.called().filter((c) => c.to !== undefined && [c.pen, c.to].includes(a.id))).toHaveLength(0) }
    expect(animalView(run, a.id, null, frame)!.notes ?? []).toHaveLength(0)
  }, 60_000)
})

it('is seen to look out over its fence while it is the next to go, from the moment it is', () => {
  const { run, a } = zoo(false), life = createLife()
  for (let t = 0; t < 20; t += 0.1) { life.frame(run, 0.1); expect(life.doing(a.id)!.what).not.toBe('gazes') }
  let gazes = 0, first = -1
  for (let t = 0; t < 200; t += 0.1) {
    const pose = life.frame(run, 0.1, [], 0.1, [], [a.id]).get(`pen:${a.id}:animal`)!, now = life.doing(a.id)!
    if (now.what !== 'gazes' || !now.there) continue
    if (first < 0) first = t
    gazes += 0.1
    // By the fence, its face to the outside.
    const out = { x: (pose.x - middle(a).x) / (sideOf(a) * 24), z: (pose.z - middle(a).z) / (sideOf(a) * 24) }
    expect(Math.max(Math.abs(out.x), Math.abs(out.z))).toBeGreaterThan(0.25)
  }
  expect(first).toBeLessThan(20)
  expect(gazes).toBeGreaterThan(40)
}, 60_000)
