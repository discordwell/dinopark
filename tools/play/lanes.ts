/**
 * What the ways that lay themselves cost the scripted zoos: how many pens lose their clear view to a keepers' lane nobody asked for,
 * by the letter that brings the keepers and by the lane that comes along with a pen or a yard; and how much of what the player planted
 * a way takes up. A stranger of 2026-12-24 found three of his pens spoiled by lanes others had laid, and his hedge cut in two by the
 * walk to a new pen.
 *
 *   node tools/play/lanes.ts [zoos=24] [first=101]
 */
import { act } from '../../src/core/frontback/actions.ts'
import { isLane, penEnds, type FbPark } from '../../src/core/frontback/park.ts'
import { worksInView, worksMask } from '../../src/core/frontback/rules.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { settled } from '../../src/core/running/rounds.ts'
import { enter, runs, startRun, tickRun } from '../../src/core/running/step.ts'

const [, , n = '24', from = '101'] = process.argv
/** The pens whose guests see a keepers' lane from their platform. */
const seesLanes = (park: FbPark): Set<number> => {
  const works = worksMask(park)
  return new Set(park.pens.filter((p) => worksInView(park, works, penEnds(p).front, p.turn).some((c) => isLane(park.kind[c]!))).map((p) => p.id))
}
const lanes = (park: FbPark): number => park.kind.reduce((k, c) => k + (isLane(c) ? 1 : 0), 0)

for (const player of ['careful', 'follower', 'careless'] as Builder[]) {
  const sum = { pens: 0, letter: 0, own: 0, others: 0, ownNew: 0, lanes: 0, zoos: 0, letterZoos: 0, letterM: 0, cut: 0, cutBy: 0, laid: 0, left: 0 }
  for (let seed = Number(from); seed < Number(from) + Number(n); seed++) {
    const { entries } = playRunning(seed, player, { days: 9 }), run = startRun({ seed, endsAt: 3 })
    sum.zoos++
    for (const e of entries) {
      while (run.tick < e.tick && runs(run)) tickRun(run)
      const was = settled(run)
      if (!enter(run, e)) continue
      const now = run.park, before = seesLanes(was), after = seesLanes(now)
      const lost = now.pens.filter((p) => after.has(p.id) && !before.has(p.id) && was.pens.some((q) => q.id === p.id && q.corner === p.corner && q.turn === p.turn))
      if (e.kind === 'open' && lanes(now) > lanes(was)) {
        sum.letter += lost.length
        sum.pens += was.pens.length
        if (lost.length) sum.letterZoos++
        sum.letterM += now.kind.reduce((k, c, i) => k + (isLane(c) && !isLane(was.kind[i]!) ? 1 : 0), 0)
      }
      if (e.kind !== 'act') continue
      const { action } = e
      if (action.type === 'decor') { sum.laid += action.put.length; continue }
      if (action.type !== 'pen' && action.type !== 'building' && action.type !== 'move') continue
      sum.lanes++
      sum.others += lost.length
      if (lost.length) sum.own++
      // The new pen's own view, spoiled by the lane that came along with it.
      const id = action.type === 'pen' ? was.nextId : action.type === 'move' ? action.id : -1
      if (after.has(id)) { const out = act(was, action); if (out.ok && out.laid.lane.length && worksInView(now, worksMask(now), penEnds(now.pens.find((p) => p.id === id)!).front, now.pens.find((p) => p.id === id)!.turn).some((c) => out.laid.lane.includes(c))) sum.ownNew++ }
      const gone = (was.decor ?? []).filter((p) => !now.decor?.some((q) => q.id === p.id)).length
      sum.cut += gone
      if (gone) sum.cutBy++
    }
    sum.left += seesLanes(run.park).size
  }
  console.log(`${player}, ${sum.zoos} zoos: the keepers' letter spoils ${sum.letter} of ${sum.pens} standing views, in ${sum.letterZoos} zoos, with ${sum.letterM} squares of lane; ${sum.lanes} pens and yards placed or moved spoil ${sum.others} views of others in ${sum.own} clicks and ${sum.ownNew} of their own by their own lane; views with a lane in them at the end ${sum.left}; planted ${sum.laid}, cut by ways ${sum.cut} in ${sum.cutBy} clicks`)
}
