/**
 * What the ways that lay themselves cost the scripted zoos: how many pens lose their clear view to a keepers' lane nobody asked for,
 * by the letter that brings the keepers and by the lane that comes along with a pen or a yard; and how much of what the player planted
 * a way takes up. A stranger of 2026-12-24 found three of his pens spoiled by lanes others had laid, and his hedge cut in two by the
 * walk to a new pen.
 *
 *   node tools/play/lanes.ts [zoos=24] [first=101]
 *
 * Last, one who puts every animal on the gold square the plan shows him, and turns nothing: how many of his pens see works on the day the
 * investors ask for clear views, and what he has paid for the ground.
 */
import { act } from '../../src/core/frontback/actions.ts'
import { isLane, penEnds, type FbPark } from '../../src/core/frontback/park.ts'
import { worksInView } from '../../src/core/frontback/inView.ts'
import { worksMask } from '../../src/core/frontback/rules.ts'
import { PLAYER, newMemo } from '../../src/core/frontback/players.ts'
import { STAR_ROUND } from '../../src/core/frontback/rules.ts'
import { drawsOf } from '../../src/core/running/sights.ts'
import { goodSpot } from '../../src/core/view/goodSpot.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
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

{
  const sum = { zoos: 0, pens: 0, spoilt: 0, byLane: 0, spentM: 0, draws: 0, day: 0 }
  for (let seed = Number(from); seed < Number(from) + Number(n); seed++) {
    const run = startRun({ seed, endsAt: 3 }), memo = newMemo()
    let due = 8 * RUN_CLOCK.ticksASecond, laidM = 0
    while (run.park.round < STAR_ROUND.unspoilt && run.park.day < 12) {
      tickRun(run)
      if (run.sealed) enter(run, { tick: run.tick, kind: 'open' })
      if (run.tick < due || run.park.round >= STAR_ROUND.unspoilt) continue
      due = run.tick + 15 * RUN_CLOCK.ticksASecond
      const park = settled(run), a = PLAYER.follower(park, memo), gold = a?.type === 'pen' ? goodSpot(park, a.species) : null
      const action = a?.type === 'pen' && gold ? { ...a, corner: gold.corner, turn: gold.turn } : a
      const out = action && act(park, action)
      if (out?.ok && enter(run, { tick: run.tick, kind: 'act', action: action! })) laidM += out.laid.pathM + out.laid.laneM
    }
    const { park } = run, works = worksMask(park), sees = park.pens.map((p) => worksInView(park, works, penEnds(p).front, p.turn))
    sum.zoos++; sum.pens += park.pens.length; sum.spoilt += sees.filter((s) => s.length).length; sum.byLane += sees.filter((s) => s.some((c) => isLane(park.kind[c]!))).length; sum.spentM += laidM; sum.draws += drawsOf(park); sum.day += park.day + 1
  }
  console.log(`on the gold squares, ${sum.zoos} zoos: when clear views are first asked for (day ${(sum.day / sum.zoos).toFixed(1)}) ${sum.spoilt} of ${sum.pens} pens see works, ${sum.byLane} of them a lane; $${(sum.spentM / sum.zoos).toFixed(1)}M a zoo gone into ways by his clicks, ${Math.round(sum.draws / sum.zoos)} guests a day drawn`)
}
