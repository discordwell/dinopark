import re
def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
def imp(p, line):
    s=open(p).read(); i=[m.end() for m in re.finditer(r"^(import .*|\} from .*)\n",s,flags=re.M)][-1]
    open(p,'w').write(s[:i]+line+"\n"+s[i:])
sub('src/core/data/mapNight.ts',[("(playtest far-3). */ past: 2.3,","(playtest far-3). */ past: 1.6, /** Its steel plates in the road, and the lintel over them, so far before and behind the line: there his boots ring and no rain falls on him. */ under: 1,")])
sub('src/contract/way.ts',[("  | { readonly kind: 'gateSlams'; readonly at: Vec2 }\n","  | { readonly kind: 'gateSlams'; readonly at: Vec2 }\n  /** He steps onto the steel in an open gate's road, going out by it. */\n  | { readonly kind: 'gateUnder'; readonly at: Vec2 }\n")])
sub('src/core/breach/gateLeave.ts',[("/** Whether he goes on along the road, away from the gate","""/** The gates one can go out by from here, that stand open or are parting: the one of this ground, and those at a road's far ends. */
function openGates(level: BreachLevel, b: Pick<BreachState, 'tick' | 'mapNight'>): readonly Pick<WayLevel, 'town'>[] {
  const ends = (level.road?.ends ?? []).filter((e) => e.to !== null && e.to !== 'town').map((e) => ({ town: { cell: level.door, at: e.at, gate: { at: e.at, yaw: e.yaw } } }))
  return level.way !== undefined && gateParted(b) > 0 && (level.road === undefined || level.road.ends.some((e) => e.to === 'town')) ? [...ends, level.way] : ends
}
/** Whether he stands on an open gate's steel, its lintel over him: from five metres off neither its piers nor its name is in the frame, and one went through without knowing it. */
export function underGate(level: BreachLevel, b: Pick<BreachState, 'tick' | 'mapNight' | 'hands' | 'player'>, at: Vec2 = b.player.at): Vec2 | null {
  if (b.hands === undefined || b.player.underground !== null) return null
  const way = openGates(level, b).find((w) => { const { across, out } = gateFrame(w, at); return Math.abs(across) <= TOWN_GATE.gap.half && Math.abs(out) <= TOWN_GATE.comes.under })
  return way === undefined ? null : way.town.gate.at
}

/** Whether he goes on along the road, away from the gate""")])
sub('src/core/acts/breach.ts',[
("  // Sound's ask of 2026-12-19T03:40Z: a step that went nowhere is heard.\n","  const over = player.jeep === undefined ? underGate(level, b, player.at) : null\n  if (over !== null && underGate(level, b, before.at) === null) events.push({ kind: 'gateUnder', at: over })\n  // Sound's ask of 2026-12-19T03:40Z: a step that went nowhere is heard.\n"),
("import { passGate, stepLeave, throughTheGap }","import { passGate, stepLeave, throughTheGap, underGate }"),
])
sub('src/core/view/sounds.ts',[("    case 'gateSlams':\n","    case 'gateUnder':\n      return [cue('gate.under', null)]\n    case 'gateSlams':\n")])
sub('src/contract/view.ts',[("'gate.roll' | 'gate.slam'","'gate.roll' | 'gate.under' | 'gate.slam'")])
sub('src/core/data/heardWords.ts',[("  'gate.slam': 'two steel leaves slamming together',\n","  'gate.slam': 'two steel leaves slamming together',\n  'gate.under': 'your boots on hollow steel, and rain drumming on iron over your head',\n")])
sub('src/core/data/sound.ts',[("  slam: { level: 0.75, thudHz: [62, 30],","  /** Two boots on the plates in its road, a long hollow ring under them, and the rain on the lintel over him till he is out from under it. */\n  under: { level: 0.95, boots: [0, 0.31, 0.64], thudHz: [96, 44], ringHz: 131, ring: [[1, 1.1], [2.31, 0.7], [3.9, 0.35]], rain: { seconds: 1.15, hz: 1700, gain: 0.55 } },\n  slam: { level: 0.75, thudHz: [62, 30],")])
sub('src/game/sound/protoVoices.ts',[
("'gate.roll' | 'gate.slam' | 'gate.hit'","'gate.roll' | 'gate.under' | 'gate.slam' | 'gate.hit'"),
("  'gate.slam': (s) => townSlam(into(s, G.slam.level)),\n","  'gate.under': (s) => underLintel(into(s, G.under.level)),\n  'gate.slam': (s) => townSlam(into(s, G.slam.level)),\n"),
("export type ProtoCue =","""function underLintel(s: Strike): void {
  const v = G.under
  v.boots.forEach((at, i) => {
    const t = s.t + at, k = 1 - i * 0.18
    const d = envelope(s.ctx)
    strike(d.gain, t, 0.8 * k, 0.003, 0.16)
    const o = osc(s, 'sine', v.thudHz[0], t, 0.24)
    o.frequency.exponentialRampToValueAtTime(v.thudHz[1], t + 0.15)
    o.connect(d).connect(s.out)
    for (const [times, share] of v.ring) {
      const e = envelope(s.ctx)
      strike(e.gain, t, 0.34 * share * k, 0.004, 1.3 / Math.sqrt(times))
      osc(s, 'triangle', v.ringHz * times * (1 + 0.012 * i), t, 1.5).connect(e).connect(s.out)
    }
  })
  const r = envelope(s.ctx)
  swell(r.gain, s.t, v.rain.gain, 0.06, v.rain.seconds, 0.22)
  noise(s, s.t, v.rain.seconds + 0.3).connect(filter(s.ctx, 'bandpass', v.rain.hz, 0.6)).connect(r).connect(s.out)
}

export type ProtoCue ="""),
])
sub('src/core/view/firstPersonView.ts',[
("    rain: !belowRoom(level, b) && !underRoof(level, b),\n","    rain: !belowRoom(level, b) && !underRoof(level, b) && underGate(level, b) === null,\n"),
("...(!belowRoom(level, b) && underRoof(level, b) ? {","...(!belowRoom(level, b) && (underRoof(level, b) || underGate(level, b) !== null) ? {"),
])
