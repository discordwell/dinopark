p='src/core/view/firstPersonView.ts'; s=open(p).read()
a="      // A road goes on past its gates, and no fence stands across it.\n      if (cell === null || park.terrain[cell] === 'water' || level.road?.ends.some((e) => distance(e.at, mid) < ROAD_LIES.beyond.noFence) === true) continue\n"
assert s.count(a)==1
i=s.index(a); j=s.index("\n",s.index("      out.push(entity(`${c.id}:${k}`, SITE_EDGE.asset,",i))+1
print(s[i+len(a):j])
s=s[:i]+"""      if (cell === null || park.terrain[cell] === 'water') continue
      const facing = Math.abs(ux) > 0.5 ? 0 : Math.PI / 2, gates = level.road?.ends.filter((e) => distance(e.at, mid) < ROAD_LIES.beyond.noFence + m / 2) ?? []
      if (gates.length === 0) out.push(entity(`${c.id}:${k}`, SITE_EDGE.asset, v3(mid.x, 0, mid.z), { facing, length: m, scale: 1 }))
      // A road goes on past its gates, and no fence stands across it.
      else for (const t of [-1, 0, 1]) {
        const at = { x: mid.x + (ux * t * m) / 3, z: mid.z + (uz * t * m) / 3 }
        if (gates.every((e) => distance(e.at, at) >= ROAD_LIES.beyond.noFence)) out.push(entity(`${c.id}:${k}:${t}`, SITE_EDGE.asset, v3(at.x, 0, at.z), { facing, length: m / 3, scale: 1 }))
      }
"""+s[j:]
open(p,'w').write(s)
