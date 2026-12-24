def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/data/journey.ts',[
("  gateIn: 10,\n","  gateIn: 10,\n  /** Past that edge the ground and the road go on so far, seen from the gates and never come to: no fence stands so near a gate's road, and trees stand along it. */\n  beyond: { metres: 24, noFence: 16, trees: { every: 3.4, out: [4.6, 12] } },\n"),
])
sub('src/core/journey/roadLand.ts',[
("  const roads = surfaces(lies).map((s): LandWay => ({ id: s.id, kind: 'drive', half: L.half, at: s.at.map((p) => point(p)) }))\n",
"""  const roads = [
    ...surfaces(lies),
    // On past its gates.
    ...lies.ends.map((e, i) => ({ id: `road:past:${i}`, at: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => add(e.at, scale(forward(e.yaw), 1 - ((L.gateIn + L.beyond.metres + 1) * k) / 8))) })),
  ].map((s): LandWay => ({ id: s.id, kind: 'drive', half: L.half, at: s.at.map((p) => point(p)) }))
"""),
("  // ---- its lamps, most of them dead\n","""  // Past its edge, along the road that goes on there.
  lies.ends.forEach((e, i) => {
    const r = rng.fork(`beyond:${i}`), out = scale(forward(e.yaw), -1), { trees, metres } = L.beyond
    for (let s = 5, k = 0; s < L.gateIn + metres - 2; s += trees.every, k++) for (const hand of [1, -1] as const) {
      const p = add(add(e.at, scale(out, s + r.next() * 2)), scale(side(out), hand * (trees.out[0] + (trees.out[1] - trees.out[0]) * r.next())))
      const make = drawn(LAND_CHARACTERS[characterAt(e.at)].over, r.next()), t = standOf(make.kind, r.next(), r.next() * Math.PI * 2), off = Math.abs((p.x - e.at.x) * out.z - (p.z - e.at.z) * out.x) - L.half
      if (off > reachOf(t) + 0.6 && clear(p, reachOf(t)) && roomFor(p, reachOf(t), 0.8)) put({ id: `past:${i}:${k}:${hand}`, at: p, ...t })
    }
  })

  // ---- its lamps, most of them dead
"""),
("    bounds: ROAD_GROUND, sheet: ROAD_GROUND,","    bounds: { min: { x: min.x - L.beyond.metres, z: min.z - L.beyond.metres }, max: { x: max.x + L.beyond.metres, z: max.z + L.beyond.metres } }, sheet: ROAD_GROUND,"),
])
sub('src/core/view/firstPersonView.ts',[
("      if (cell === null || park.terrain[cell] === 'water') continue\n      out.push(entity(`${c.id}:${k}`, SITE_EDGE.asset,","      // A road goes on past its gates, and no fence stands across it.\n      if (cell === null || park.terrain[cell] === 'water' || level.road?.ends.some((e) => distance(e.at, mid) < ROAD_LIES.beyond.noFence) === true) continue\n      out.push(entity(`${c.id}:${k}`, SITE_EDGE.asset,"),
])
sub('src/core/journey/gates.ts',[
("    if (Math.abs(across) <= TOWN_GATE.gap.half && out <= -TOWN_GATE.comes.past && out > -8) return e.to\n","    // Between its piers or round them: no wall stands beside a road's gate.\n    if (Math.abs(across) <= ROAD_LIES.beyond.noFence && out <= -TOWN_GATE.comes.past && out > -ROAD_LIES.gateIn) return e.to\n"),
("import { LEG_GATE } from '../data/journey.ts'","import { LEG_GATE, ROAD_LIES } from '../data/journey.ts'"),
])
sub('src/core/breach/gateLeave.ts',[
("  const half = to > -TOWN_GATE.gap.deep ? Math.max(0, Math.min(TOWN_GATE.gap.half - 0.5, gapHalf(parted))) : free.road.half\n  const was = gateFrame(way, before.at), aside","  const was = gateFrame(way, before.at)\n  // Whoever came round the gate's side is not put on the road: he comes to it by himself.\n  const half = to > -TOWN_GATE.gap.deep ? Math.max(0, Math.min(TOWN_GATE.gap.half - 0.5, gapHalf(parted))) : Math.max(free.road.half, Math.abs(was.across))\n  const aside"),
])
