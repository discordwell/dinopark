def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/contract/ownHands.ts',[
("  readonly took: { readonly seconds: number; readonly what: 'rounds' | 'box'; readonly rounds: number } | null","  readonly took: { readonly seconds: number; readonly what: 'rounds' | 'box' | 'roll'; readonly rounds: number } | null"),
("  /** The last taking: when, what. Absent: none. */\n  readonly took?: { readonly tick: Tick; readonly what: LooseRounds['what']; readonly rounds: number }",
 "  /** A dressing in the coat, taken out of a hut's box while he was whole; it goes on once he is hurt and it is quiet (src/core/breach/aid.ts). Absent: none. */\n  readonly roll?: true\n  /** The last taking: when, what. Absent: none. */\n  readonly took?: { readonly tick: Tick; readonly what: LooseRounds['what'] | 'roll'; readonly rounds: number }"),
])
sub('src/core/data/ownHands.ts',[
("export const BINDING = { seconds: 3, turns: 4, from: 0.2, to: 0.78, tightAt: 0.84 } as const",
 "export const BINDING = { seconds: 3, turns: 4, from: 0.2, to: 0.78, tightAt: 0.84, /** One carried goes on so long after the bite, with nothing awake to him: far-3 came whole to a box and held on to it for ten seconds, and it told him nothing. */ quietSeconds: 3.5 } as const\n/** Rounds that lie by a man who has died for him, in the carton out of his coat: \"whether the dead guard carried anything\" (far-3). */\nexport const FALLEN_ROUNDS = { rounds: 3, aside: 0.75 } as const"),
])
sub('src/core/breach/aid.ts',[
("/** Use at a hut's box, hurt: the dressing is out of it for the night and goes on (stepBinding). Null: it is not what use works now. */",
 "/** Use at a hut's box: the dressing is out of it for the night, and goes on (stepBinding), or whole he takes it with him. Null: it is not what use works now. */"),
("  return binds({ ...b, aidUsed: [...(b.aidUsed ?? []), u.station], hands: { ...b.hands, tried: [...(b.hands.tried ?? []), `aid:${u.station}`] } })\n",
 "  const hands = { ...b.hands, tried: [...(b.hands.tried ?? []), `aid:${u.station}`] }, out = { ...b, aidUsed: [...(b.aidUsed ?? []), u.station], hands }\n  return b.hurt !== undefined ? binds(out) : { ...out, hands: { ...hands, roll: true, took: { tick: b.tick, what: 'roll', rounds: 0 } } }\n"),
("const TICKS = Math.round(","""/** The one in his coat goes on by his own hands, once he is hurt, on his feet and nothing has been awake to him for a little (`minded`: something is now). */
export function bindsHisOwn(b: BreachState, minded: boolean): BreachState {
  const { hurt, hands, player } = b
  if (hands?.roll !== true || hurt === undefined || hands.binding !== undefined || minded || player.jeep !== undefined || player.up !== undefined || b.rooms?.move !== undefined || b.holding !== null) return b
  if (b.tick - Math.max(hurt.at, hurt.mindedAt ?? 0) < BINDING.quietSeconds * TICK_HZ) return b
  const { roll: _r, ...rest } = hands
  return binds({ ...b, hands: rest })
}

const TICKS = Math.round("""),
])
sub('src/core/acts/breach.ts',[
("  b = stepBinding(b, events)\n","  b = stepBinding(bindsHisOwn(b, mindedNow(b)), events)\n"),
("import { stepBinding, takeAid } from '../breach/aid.ts'","import { bindsHisOwn, stepBinding, takeAid } from '../breach/aid.ts'"),
])
sub('src/core/breach/usable.ts',[
("  if (b.hurt !== undefined) for (const s of level.stations) {","  if (b.hurt !== undefined || (b.hands !== undefined && b.hands.roll !== true)) for (const s of level.stations) {"),
("  /** R333: a hut's first-aid box with its dressing in it, while you are hurt. */","  /** R333: a hut's first-aid box with its dressing in it, while you are hurt or carry none. */"),
("  for (const r of level.loose ?? []) {","  for (const r of looseIn(level, b)) {"),
])
sub('src/core/view/ownHands.ts',[
("  const loose = (act.level.loose ?? []).filter(","  const loose = looseIn(act.level, act.breach).filter("),
])
sub('src/core/scripted/ownHandsBot.ts',[("  const loose = (level.loose ?? [])\n","  const loose = looseIn(level, b)\n")])
open('src/core/breach/looseIn.ts','w').write("""/** The revolver's rounds that lie in the night now: what was laid (`BreachLevel.loose`), and by every man who died for him on this leg the carton out of his coat (FALLEN_ROUNDS). */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LooseRounds } from '../../contract/ownHands.ts'
import { FALLEN_ROUNDS } from '../data/ownHands.ts'
import { add, right, scale } from '../geom/vec2.ts'

/** Ids past every laid one's: by the man, who dies once. */
const HIS = 9000

export function looseIn(level: BreachLevel, b: Pick<BreachState, 'hits' | 'hands'>): readonly LooseRounds[] {
  const laid = level.loose ?? []
  if (b.hands === undefined || level.loose === undefined) return laid
  const his = b.hits.flatMap((h): LooseRounds[] => (!h.died || h.takenBy === 'player' || h.fell === undefined || (h.tick as number) < 0 || h.cause.kind === 'opening' ? []
    : [{ id: HIS + (h.takenBy as number), at: add(h.fell.at, scale(right(h.fell.yaw), FALLEN_ROUNDS.aside)), facing: h.fell.yaw, what: 'box', rounds: FALLEN_ROUNDS.rounds }]))
  return his.length === 0 ? laid : [...laid, ...his]
}
""")
sub('src/assets/looks/brochure/ownhands/rig.ts',[
("        palmful = h.took.what === 'box' ? -1 : Math.min(6, h.took.rounds)\n","        palmful = h.took.what === 'box' ? -1 : Math.min(6, h.took.rounds)\n        rolled = h.took.what === 'roll' && away < 0.95\n"),
("      let palmful = 0\n","      let palmful = 0, rolled = false\n"),
("      const hand = new Matrix4().compose(now.at, now.turn, v(1, 1, 1))\n","      const hand = new Matrix4().compose(now.at, now.turn, v(1, 1, 1))\n      if (rolled && seen) {\n        wrap.roll.visible = true\n        hand.clone().multiply(new Matrix4().compose(v(0, 0.062, 0.045), new Quaternion().setFromEuler(new Euler(0, 0.15, 0.2)), v(1.5, 1.35, 1.35))).decompose(wrap.roll.position, wrap.roll.quaternion, wrap.roll.scale)\n      }\n"),
])
import re
for p,imp in [('src/core/breach/usable.ts',"import { looseIn } from './looseIn.ts'\n"),('src/core/view/ownHands.ts',"import { looseIn } from '../breach/looseIn.ts'\n"),('src/core/scripted/ownHandsBot.ts',"import { looseIn } from '../breach/looseIn.ts'\n")]:
    s=open(p).read(); i=[m.end() for m in re.finditer(r"^(import .*|\} from .*)\n",s,flags=re.M)][-1]
    s=s[:i]+imp+s[i:]; open(p,'w').write(s)
