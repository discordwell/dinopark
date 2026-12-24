import re
def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
def pick(p, choose):
    s=open(p).read(); n=[0]
    def f(m):
        r=choose[n[0]]; n[0]+=1
        return m.group(1) if r=='ours' else m.group(2) if r=='theirs' else r
    s=re.sub(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/home/cand-124\n',f,s,flags=re.S)
    assert n[0]==len(choose),(p,n[0]); open(p,'w').write(s)
# ---- the world is one again
sub('src/core/ground/world.ts',[
("  /** Solids that stand open to him: `BreachLevel.parted`. */\n  readonly parted?: ReadonlySet<string>\n",""),
("export const worldOf = (level: BreachLevel): World => (level.parted === undefined ? wholeWorld(level) : { ...wholeWorld(level), parted: level.parted })\n\n/** The world with nothing in it parted for him: what is remembered by its world is remembered by this one. */\nexport function wholeWorld(","export function worldOf("),
("    if (goesPast(c, animal) || w.parted?.has(c.id) === true) return false\n","    if (goesPast(c, animal)) return false\n"),
])
sub('src/core/ground/ways.ts',[("stopsAt, wholeWorld, worldOf,","stopsAt, worldOf,"),("  const w = wholeWorld(level)\n","  const w = worldOf(level)\n")])
sub('src/contract/level.ts',[("  /** The solids, by id, that let his own feet by and nothing else's: an open gate's leaves (src/core/journey/gates.ts `underHisFeet`). Never kept. Absent: none. */\n  readonly parted?: ReadonlySet<string>\n","")])
# ---- out: past its line, by his own feet
pick('src/core/breach/mapNight.ts',["theirs"])
sub('src/core/breach/mapNight.ts',[
("/** Whether the gate's leaves stand in their piers. */\nexport const gateIsOpen = (b: BreachState): boolean => b.mapNight?.gateOpens !== undefined && b.tick - b.mapNight.gateOpens >= ticksOf(MAP_LIE.gateOpenSeconds)\n\n",""),
("  // As its leaves part he is through wherever he fits between them: held there till they stood in the piers, new-1 ran 2 s against nothing he could see (2026-12-23).\n  if (TOWN_GATE.comes.on && b.hands !== undefined) return Math.abs(across) <= Math.min(TOWN_GATE.gap.half, gapHalf(gateParted(b))) && out <= TOWN_GATE.comes.line && out >= -TOWN_GATE.comes.beyond\n",
 "  // On the one night he has gone through between its leaves by his own feet (gateLeave.ts `throughTheGap`) and is a step or two past them.\n  if (TOWN_GATE.comes.on && b.hands !== undefined) return gateParted(b) > 0 && Math.abs(across) <= GATE_LEAVE.free.road.half + 0.01 && out <= -TOWN_GATE.comes.past && out >= -TOWN_GATE.comes.beyond\n"),
("import { clearTheGatesWay, gapHalf, gateFrame, gateParted } from './gateWay.ts'","import { clearTheGatesWay, gateFrame, gateParted } from './gateWay.ts'"),
])
sub('src/core/data/mapNight.ts',[
("at: 12, line: 1.3, /** One who has","at: 12, /** He is out a step or two of his own past its line: \"he went out by accident\" (playtest far-3). */ past: 2.3, /** One who has"),
("The leaves come from\n","The leaves come from\n"),
(" * - `free`: R335 (the coordinating session's, 2026-12-23), the one night: \"my hands were taken away for the last steps, and the bright card came a second after\n *   the slam\". He walks and looks as he likes, but not back in: `step` metres past the line within `within` seconds whether he goes or stands. The leaves come from\n",
 " * - `free`: R335 (the coordinating session's, 2026-12-23), the one night: \"my hands were taken away for the last steps, and the bright card came a second after\n *   the slam\". He walks and looks as he likes, but not back in, no nearer to the line than `step` metres. The leaves come from\n"),
("the picture goes to black over the last `fade` of `seconds`, and then the card.\n","the picture goes to black over the last `fade` of `seconds`, and then the card:\n *   but only once he goes on along the road, `on` metres past the line. Whoever stands there and looks about, or turns back, is left to it (far-3, 2026-12-24).\n"),
("step: 1.3, within: 0.8, /**","step: 1.1, on: 4.2, /**"),
])
sub('src/contract/way.ts',[
("  readonly free?: true\n}\n","  readonly free?: true\n  /** Then: when he went on along the road, everything behind him over, and it grew dark. Absent: he has not. */\n  readonly goes?: Tick\n}\n"),
])
sub('src/core/breach/gateLeave.ts',[
("export const leavingFade = (l: GateLeave, t: number): number => (l.free === true ? share(t, lasts(l) - GATE_LEAVE.free.fade, lasts(l) - 0.15) : 0)\n",
 "export const leavingFade = (l: GateLeave, t: number): number => (l.goes === undefined ? 0 : share(t - (l.goes - l.since) / TICK_HZ, 0, GATE_LEAVE.free.fade - 0.15))\n"),
("/** R335: one tick of his own last steps, `t` seconds after he passed, the leaves `parted` so far: where he likes, but on out past the line and never back over it. */\nexport function goesOn(level: GateLevel, before: PlayerState, parted: number, t: number, input: FirstPersonInput): PlayerState {\n  const { free } = GATE_LEAVE\n  const start = TOWN_GATE.comes.line\n  const least = start + (-free.step - start) * share(t, 0, free.within)\n",
 "/**\n * R335, R339: one step of his own at a gate `way`, its leaves `parted` so far: between them wherever he fits, and where he likes beyond. `out`: it is shutting behind him,\n * and he does not go back to it.\n */\nexport function goesOn(level: BreachLevel, way: Pick<WayLevel, 'town'>, before: PlayerState, parted: number, input: FirstPersonInput, isOut: boolean): PlayerState {\n  const { free } = GATE_LEAVE\n"),
("  const { across, out } = gateFrame(level.way, add(before.at, scale(s.dir, s.metres)))\n  const to = Math.max(-free.road.out, Math.min(out, least))\n","  const { across, out } = gateFrame(way, add(before.at, scale(s.dir, s.metres)))\n  const to = Math.max(-free.road.out, isOut ? Math.min(out, -free.step) : out)\n"),
("  const was = gateFrame(level.way, before.at), aside","  const was = gateFrame(way, before.at), aside"),
(".map(([a, o]) => fromGateFrame(level.way, a!, o!))",".map(([a, o]) => fromGateFrame(way, a!, o!))"),
("? fromGateFrame(level.way, aside, to) : (ways","? fromGateFrame(way, aside, to) : (ways"),
("/** One tick of leaving: you go on","""/**
 * His step in the gap of the gate he leaves by, once its leaves have parted wide enough for him where he is (their body, which stays when they are open, stops what
 * hunts him and not him: new-1 ran 2 s against nothing he could see, 2026-12-23), and just beyond it. Null: he is not there.
 */
export function throughTheGap(level: BreachLevel, b: BreachState, input: FirstPersonInput): { readonly player: PlayerState; readonly walkedCells: number } | null {
  const { way } = level, { player } = b, parted = gateParted(b)
  if (way === undefined || level.road?.ends.some((e) => e.to === 'town') === false || !ownSteps(b) || !TOWN_GATE.comes.on || parted <= 0 || player.underground !== null || player.up !== undefined || aloft(level, player)) return null
  const { across, out } = gateFrame(way, player.at)
  if (out > GAP || out < -TOWN_GATE.comes.beyond || Math.abs(across) > (out > -TOWN_GATE.gap.deep ? gapHalf(parted) : GATE_LEAVE.free.road.half)) return null
  return { player: goesOn(level, way, player, parted, input, false), walkedCells: 0 }
}
/** The leaves' body, with a person's own, reaches so far before the line. */
const GAP = 1.6

/** Whether he goes on along the road, away from the gate `way` and `on` metres past it: by his own feet, or against something that stands in the way of them. */
export function goesAway(way: Pick<WayLevel, 'town'>, before: PlayerState, player: PlayerState, input: FirstPersonInput, on: number): boolean {
  const out = (p: Vec2): number => gateFrame(way, p).out
  return out(player.at) <= -on && (out(player.at) < out(before.at) - 0.01 || (input.moveZ > 0 && out(add(player.at, forward(player.yaw))) < out(player.at) - 0.5))
}

/** One tick of leaving: you go on"""),
("goesOn(level, before, Math.min(gateParted(b), leavesOpen(l, t)), t, input)","goesOn(level, level.way, before, Math.min(gateParted(b), leavesOpen(l, t)), input, true)"),
("  if (l.free === true && t > (l.after === undefined ? GATE_LEAVE.free.leaves.to : GATE_LEAVE.free.hits.at(-1)!) + 0.6) return { state: quietBehind({ ...b, player, noises: [] }), done: t >= lasts(l) - 1e-9 }\n",
"""  if (l.free === true && t > (l.after === undefined ? GATE_LEAVE.free.leaves.to : GATE_LEAVE.free.hits.at(-1)!) + 0.6) {
    const goes = l.goes ?? (t >= lasts(l) - GATE_LEAVE.free.fade && goesAway(level.way, before, player, input, GATE_LEAVE.free.on) ? b.tick : undefined)
    return { state: quietBehind({ ...b, player, noises: [], ...(goes === undefined ? {} : { leaving: { ...l, goes } }) }), done: goes !== undefined && (b.tick - goes) / TICK_HZ >= GATE_LEAVE.free.fade - 1e-9 }
  }
"""),
])
# ---- the legs' gates
s=open('src/core/journey/gates.ts').read()
i=s.index("const opened = new WeakMap"); j=s.index("/** Which way out of the leg he has just gone,")
s=s[:i]+s[j:]
open('src/core/journey/gates.ts','w').write(s)
pick('src/core/journey/gates.ts',["""import { outAtTheGate } from '../breach/mapNight.ts'
import { gateFrame, gateParted } from '../breach/gateWay.ts'
import { after, fromGateFrame, goesAway, goesOn, heavy, heldBack, reach } from '../breach/gateLeave.ts'
""","""export function stepThrough(act: BreachAct, input: FirstPersonInput, events: GameEvent[]): BreachAct {
  const { level, breach: b } = act, journey = act.journey!, gone = journey.through!
  const before = b.player, way = gateTo(level, gone.to)
  const player = goesOn(level, way, before, level.road === undefined ? gateParted(b) : 1, { ...input, sprint: false }, true)
"""])
sub('src/core/journey/gates.ts',[
("  if (road === undefined) return outAtTheGate(level, b) && gateFrame(level.way!, b.player.at).out <= -LEG_GATE.pastMetres ? 'road' : null\n","  if (road === undefined) return outAtTheGate(level, b) ? 'road' : null\n"),
("out <= -LEG_GATE.pastMetres && out > -8","out <= -TOWN_GATE.comes.past && out > -8"),
("  // On: away from the gate by his own feet, or against something that stands in the way of them.\n  const away = out(player.at) < out(before.at) - 0.01 || (input.moveZ > 0 && out(add(player.at, forward(player.yaw))) < out(player.at) - 0.5)\n  const goes = gone.goes === undefined && b.tick - gone.at >= LEG_GATE.shutSeconds * TICK_HZ && out(player.at) <= -LEG_GATE.onMetres && away\n",
 "  const goes = gone.goes === undefined && b.tick - gone.at >= (gone.after === undefined ? LEG_GATE.shutSeconds : LEG_GATE.hitSeconds + 0.5) * TICK_HZ && goesAway(way, before, player, input, GATE_LEAVE.free.on)\n"),
("import { add, forward, type Vec2 } from '../geom/vec2.ts'\nimport { shapeBounds, type Collider } from '../geom/shapes.ts'\n",""),
("import { movePlayer } from '../breach/player.ts'\n",""),
("import { TOWN_GATE } from '../data/mapNight.ts'","import { GATE_LEAVE, TOWN_GATE } from '../data/mapNight.ts'"),
("import { TICK_HZ, TICK_SECONDS } from","import { TICK_HZ } from"),
])
sub('src/core/data/journey.ts',[
("  /** He is through it this far past its line: a step or two of his own beyond the leaves. Nearer than `back` he does not come to them again, nor what hunts him from within. */\n  pastMetres: 2.3,\n  back: 1.1,\n  /** And goes on once he walks away from it and is so far past: \"he went out by the great gate by accident\" (playtest far-3, 889 to 912), the dark came by the clock. */\n  onMetres: 4.2,\n",""),
])
sub('src/core/acts/breach.ts',[
("  const before = b.player, feetOn = underHisFeet(level, b)\n","  const before = b.player\n"),
("?? movePlayer(feetOn, before, input,","?? throughTheGap(level, b, input) ?? movePlayer(level, before, input,"),
("stopAtBodies(feetOn, before.at,","stopAtBodies(level, before.at,"),
("? stoppedShort(feetOn, before,","? stoppedShort(level, before,"),
("import { stepThrough, through, underHisFeet, wentThrough }","import { stepThrough, through, wentThrough }"),
("import { passGate, stepLeave } from","import { passGate, stepLeave, throughTheGap } from"),
])
sub('src/core/scripted/mapReader.ts',[("fromGateFrame(way, 0, TOWN_GATE.comes.line - 0.15)","fromGateFrame(way, 0, -TOWN_GATE.comes.past - 0.4)")])
pick('src/core/journey/journey.test.ts',["ours"])
