def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:90])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/breach/gateLeave.ts',[
("function after(level: GateLevel, b: BreachState): GateLeave['after'] {\n  const gate = level.way.town.gate.at\n","export function after(level: BreachLevel, b: BreachState, gate: Vec2): GateLeave['after'] {\n"),
("  const by = after(level, b)\n","  const by = after(level, b, level.way.town.gate.at)\n"),
])
sub('src/contract/journey.ts',[
("readonly at: Tick; readonly goes?: Tick }","readonly at: Tick; readonly goes?: Tick; /** What was close behind him, which runs into the shut leaves. */ readonly after?: 'headline' | ActorId }"),
])
sub('src/core/data/journey.ts',[
("  shutSeconds: 2.6,\n","  shutSeconds: 2.6,\n  /** What was close behind him is at them so long after he is through. */\n  hitSeconds: 3,\n"),
])
sub('src/core/journey/gates.ts',[
("    ...j, through: { to, at: b.tick },\n","    ...j, through: { to, at: b.tick, ...(by === undefined ? {} : { after: by }) },\n"),
("  events.push({ kind: 'gatePassed', at: b.player.at }, { kind: 'gateCloses', at: gateTo(act.level, to).town.gate.at })\n","  const gate = gateTo(act.level, to).town.gate.at, by = after(act.level, b, gate)\n  events.push({ kind: 'gatePassed', at: b.player.at }, { kind: 'gateCloses', at: gate })\n"),
("  // On: away from the gate by his own feet,","""  if (gone.after !== undefined && b.tick - gone.at === Math.round(LEG_GATE.hitSeconds * TICK_HZ)) {
    const by = gone.after, kind = by === 'headline' ? level.bigOne!.species : actors[by]!.kind
    events.push({ kind: 'gateStruck', at: fromGateFrame(way, 0, 0.4), by, heavy: heavy(b, by), from: fromGateFrame(way, 0, reach(kind)) })
  }
  // On: away from the gate by his own feet,"""),
("import { gateFrame } from '../breach/gateWay.ts'\n","import { gateFrame } from '../breach/gateWay.ts'\nimport { after, fromGateFrame, heavy, reach } from '../breach/gateLeave.ts'\n"),
])
