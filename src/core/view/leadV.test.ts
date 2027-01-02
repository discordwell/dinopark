/**
 * Look round twenty-one, stranger P (notes/play/breach-p, verdict line 9: "the relay shows its V from twenty metres"): on
 * main 92fa8b9c no V stood over a job past 15 m, at no place 15 to 25 m out of 912 round compact's jobs, because the rules'
 * straight walk ends at the last open nav cell, a few metres off the lever's box, and the view asked it to end on the box.
 * The V stands over a job whenever the straight walk down the rules' way ends within the lever's reach.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { LeadPlace } from '../../contract/view.ts'
import { advanceBreach } from '../acts/breach.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { breachView } from './firstPersonView.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { relayId } from '../ids.ts'
import { levelNav } from '../../level/geometry.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { clearLine } from '../breach/way.ts'
import { PLAYER } from '../data/breach.ts'
import { WAY } from '../data/look.ts'

function mapInHand(): BreachAct {
  let act = atTheDoor(cutAt(buildReferencePark('compact')).act)
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 60 * 30) throw new Error('the map was never taken')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the opening left the breach')
    act = next.state
  }
  return act
}

describe('the V over a job a straight walk away', () => {
  const act = mapInHand()
  const leadAt = (x: number, z: number): LeadPlace => {
    // Gameplay, round sixteen: the lead takes the jobs in the night's order (doorRelaysOf), so job 1 is the lead once
    // the job before it in that order is pulled.
    const order = doorRelaysOf(act.level)
    const before = order[(order.indexOf(relayId(1)) + order.length - 1) % order.length]!
    const relaysOn = act.breach.relaysOn.map((on, i) => on || i === before)
    const b = { ...act.breach, relaysOn, pulls: [{ job: before, packs: 0 }], player: { ...act.breach.player, at: { x, z } } }
    const lead = breachView({ ...act, breach: b }, []).hud.map?.leads?.[0]
    if (!lead) throw new Error('no lead')
    return lead
  }
  // Places 22 m from relay 1's box at (619.5, 4.5) on compact as core round eleven's towers and plots left it (core moved
  // them from (310, 295) and (323, 313), found by .audit/c11/tmp/leadv.ts on lane/core: every 5 degrees round the box).
  // R212 (ruling S): a deck's exhibit sign and a palm on the verge are solid now, and stand between (620, 27) and the box;
  // 15 degrees round, at (625, 26), the way is straight (of every 5 degrees round, 10 to 100 are).
  it('stands over the job from 22 m when the way there is straight', () => {
    const lead = leadAt(625, 26)
    expect(lead).toMatchObject({ kind: 'relay', relay: 1, clear: true })
  })
  it('does not stand over it from 22 m when the way turns first', () => {
    expect(leadAt(605, 21)).toMatchObject({ kind: 'relay', relay: 1, clear: false })
  })
  // Look round twenty-four (stranger S, notes/play/breach-s: "~46: held E at a post under the bolt mark: nothing. The post
  // was behind a barrier"; the rules lane measured the V over a place with something solid between 11 to 39 s a night):
  // within WAY.nearMetres of the job, the V stands over it only where nothing solid stands between.
  it('does not stand over the job from near when something solid stands between', () => {
    const box = act.level.relays.find((r) => r.id === relayId(1))!.box
    const nav = levelNav(act.level)
    const walkable = (n: typeof nav, p: { x: number; z: number }) => {
      const [i, j] = [Math.floor((p.x - n.origin.x) / n.cellSize), Math.floor((p.z - n.origin.z) / n.cellSize)]
      return i >= 0 && j >= 0 && i < n.cols && j < n.rows && n.blocked[j * n.cols + i] === 0
    }
    const behind: { x: number; z: number }[] = []
    for (let r = 6; r <= WAY.nearMetres; r += 2)
      for (let d = 0; d < 360; d += 10) {
        const p = { x: box.x + r * Math.sin((d * Math.PI) / 180), z: box.z + r * Math.cos((d * Math.PI) / 180) }
        if (walkable(nav, p) && !clearLine(nav, p, box)) behind.push(p)
      }
    expect(behind.length).toBeGreaterThan(0)
    for (const p of behind) {
      const lead = leadAt(p.x, p.z)
      if (lead.relay !== 1) continue
      expect(lead.clear, `${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(relayBoxGap(act.level.relays.find((r) => r.id === relayId(1))!, lead.toward) <= PLAYER.relayReachMetres)
    }
  })
}, 120_000)
