def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/journey/finds.ts',[
("open = (p: Vec2): boolean => collidersIn(set, { min: { x: p.x - FINDS.room, z: p.z - FINDS.room }, max: { x: p.x + FINDS.room, z: p.z + FINDS.room } },","open = (p: Vec2, room: number): boolean => collidersIn(set, { min: { x: p.x - room, z: p.z - room }, max: { x: p.x + room, z: p.z + room } },"),
("(s.half ?? 0) + FINDS.room * 0.7)\n","(s.half ?? 0) + room * 0.7)\n"),
("    for (const w of best.slice(0, 40)) {\n","    // The emptiest first; where the ground is all ferns, a smaller clearing.\n    for (const { w, room } of FINDS.room.flatMap((room) => best.slice(0, FINDS.tries).map((w) => ({ w, room })))) {\n"),
("&& open(p) &&","&& open(p, room) &&"),
])
sub('src/core/data/journey.ts',[("  aside: [5, 7, 9, 4],\n  room: 3.2,\n","  aside: [5, 7, 9, 4, 11],\n  room: [3.2, 1.9, 1.1],\n  tries: 60,\n"),("with so much open ground round it;","with so much open ground round it, or where there is none so wide so much, looked for at so many places;")])
