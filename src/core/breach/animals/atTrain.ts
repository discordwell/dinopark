/**
 * Unit `breach-animals`. The large animal through whose pen the train he rides goes in glass (R438): by day it bit at it, or pushed, or struck it with its tail, as that came by; by night, with him in the front seat, it is there again and does it once, at the
 * pane beside him. Whether it is still in its pen, where trainPlace (alongside.ts) has sent it to its glass, or out, and has come back for the train (bigOneNight.ts `train`). The glass is starred by it, and holds; he is not touched.
 */
import type { BreachState } from '../../../contract/breach.ts'
import type { GameEvent } from '../../../contract/game.ts'
import type { ActorId } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { ALONGSIDE as F, GLASS_NIGHT as G, GLASS_STANDS } from '../../data/ownNight.ts'
import { TICK_HZ } from '../../data/scale.ts'
import type { Vec2 } from '../../geom/vec2.ts'
import { onRails } from '../coasters.ts'
import { coastersOf, trainFronts } from '../train.ts'
import { alongGlass, glassOf, paneAt, strikePane } from '../tunnels.ts'
import type { Rumble } from './alongside.ts'

/** The tick after the animals have gone: what it does as the front car comes to it. */
export function bitesAtTrain(level: BreachLevel, b: BreachState, trains: readonly Rumble[] | undefined, events: GameEvent[]): BreachState {
  const t = trains?.find((x) => x.his === true && x.moves), n = t === undefined ? undefined : b.coasters![t.coaster]!
  if (t === undefined || b.glass === undefined) return b
  const c = coastersOf(level)[t.coaster]!, ride = c.of.id, S = F.his.bites, lands = Math.round(S.seconds * TICK_HZ)
  // Its jaws are at the pane.
  if (n!.bites !== undefined) return (b.tick as number) === (n!.bites.at as number) + lands ? strikePane(level, b, n!.bites.glass, n!.bites.pane, S.hard, n!.bites.by ?? 'headline', events) : b
  // Where his car will be by then, and so far before it.
  const soon = onRails(c, trainFronts(c, n!, (b.tick as number) + lands)[n!.first]! + S.ahead)
  for (const [k, g] of glassOf(level).entries()) {
    if (g.of.ride !== ride || G.blows[g.of.does].hard <= 0) continue
    const on = alongGlass(g, soon)
    if (Math.abs(on.off) > GLASS_STANDS.half + 1 || on.m <= 0.1 || on.m >= g.long - 0.1) continue
    const out = level.bigOne?.pen === g.of.pen && b.headline.hunt?.leg === 'train' ? b.headline.at : null
    const at: Vec2 | undefined = out ?? b.actors.find((a) => a.pen === g.of.pen && a.pack === null && a.mode !== 'dead' && a.mode !== 'stunned' && a.mode !== 'rest')?.at
    if (at === undefined) continue
    // Not before he is all but there: at the pane that is before its own nose.
    const its = alongGlass(g, at), past = on.m - its.m
    if (Math.abs(its.off) > S.reach || past < 0 || past > S.late) continue
    const side = its.off >= 0 ? 1 : -1, by: ActorId | null = out !== null ? null : b.actors.find((a) => a.at === at)!.id
    return { ...b, coasters: b.coasters!.map((x, i) => (i === t.coaster ? { ...x, bites: { by, at: b.tick, glass: k, pane: paneAt(g, its.m, side) } } : x)) }
  }
  return b
}
