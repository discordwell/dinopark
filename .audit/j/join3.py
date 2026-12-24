def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/scripted/driverBot.ts',[
("""  // Through a leg's gate: on along the road, away from it.
  const gone = act.journey?.through
  if (gone !== undefined) {
    const gate = act.level.road?.ends.find((e) => e.to === gone.to) ?? act.level.way!.town.gate
    return { input: { ...IDLE_INPUT, moveZ: 1, yawDelta: wrapAngle(gate.yaw + Math.PI - act.breach.player.yaw) }, mind: given }
  }
""","""  const on = walksOn(act)
  if (on !== null) return { input: on, mind: given }
"""),
])
sub('src/core/scripted/sneakBot.ts',[
("  const { breach: b, level } = act\n  const thought = nextBreachStep(act, skill, 'escape', 'firstTimer', mind.bot)\n","  const on = walksOn(act)\n  if (on !== null) return { input: on, mind }\n  const { breach: b, level } = act\n  const thought = nextBreachStep(act, skill, 'escape', 'firstTimer', mind.bot)\n"),
])
sub('src/core/scripted/breachBot.ts',[
("  return unstuck(act, mind.still, thinks(act, skill, atStrongpoint, profile, mind))\n","  const on = walksOn(act)\n  return on !== null ? { input: on, mind } : unstuck(act, mind.still, thinks(act, skill, atStrongpoint, profile, mind))\n"),
])
import re
for p in ['src/core/scripted/driverBot.ts','src/core/scripted/sneakBot.ts','src/core/scripted/breachBot.ts']:
    s=open(p).read(); i=[m.end() for m in re.finditer(r"^(import .*|\} from .*)\n",s,flags=re.M)][-1]
    s=s[:i]+"import { walksOn } from './walksOn.ts'\n"+s[i:]; open(p,'w').write(s)
