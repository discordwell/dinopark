def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:90])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/breach/gateLeave.ts',[
("const reach = (kind: keyof typeof BITE","export const reach = (kind: keyof typeof BITE"),
("function heldBack(way: Pick","export function heldBack(way: Pick"),
])
sub('src/core/journey/gates.ts',[
("  const actors = animals.actors.map((a) => { const was = b.actors[a.id]!; return out(a.at) < LEG_GATE.back && out(was.at) >= LEG_GATE.back ? { ...a, at: was.at } : a })\n",
 "  const actors = animals.actors.map((a) => (a.mode === 'dead' ? a : { ...a, at: heldBack(way, a.at, a.kind) }))\n  const headline = level.bigOne === undefined ? animals.headline : { ...animals.headline, at: heldBack(way, animals.headline.at, level.bigOne.species) }\n"),
("actors, attention: animals.attention, headline: animals.headline },","actors, attention: animals.attention, headline },"),
("import { after, fromGateFrame, heavy, reach }","import { after, fromGateFrame, heavy, heldBack, reach }"),
])
