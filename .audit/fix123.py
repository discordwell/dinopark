root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'


def edit(f, *pairs):
    s = open(root + f, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:100])
        s = s.replace(a, b)
    open(root + f, 'w', encoding='utf-8').write(s)


# 438, 405: the names over the gates and at the forks, from afar
edit('src/game/horror/skyNames.ts',
     ("Nor are they smaller to the eye than from `as` metres, till `most` times as large as they are: farther off they were a row of the picture high and nobody saw them.\n */\nconst UP = 0.047, FAR = { as: 95, most: 3.4 } as const\n",
      "Nor is a dot of them ever smaller to the eye than a dot of the\n * picture, and from there on they turn their face to it.\n *\n * 438, 405 (playtest far-9: the letters of far signs \"flicker and garble\"): until 2026-12-27 they shrank on till 95 m, where a dot of theirs was half a dot of the picture high, and stood aslant besides: whole strokes fell between\n * two lines of it, others with each step. One board, and one coarse picture.\n */\nconst UP = 0.047\n/** The angle a dot of the picture takes in its middle, radians. */\nconst PIXEL = (2 * Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)) / NIGHT_PRINT.rows\n/**\n * How many times as large as they are the letters stand, `away` metres off, a dot of them `dot` metres: as large as they are till that is one of the picture's own, and so large to the eye from there on. And how far they have turned\n * to it by then, `facing` theirs and `to` the way to the eye: from behind too they are read from behind.\n */\nexport function fromAfar(away: number, dot: number, facing: number, to: number): { readonly scale: number; readonly turn: number } {\n  const want = (away * PIXEL) / dot, share = Math.max(0, Math.min(1, (want - 0.7) / 0.5)), off = Math.atan2(Math.sin(to - facing), Math.cos(to - facing)), side = Math.abs(off) > Math.PI / 2 ? off - Math.sign(off) * Math.PI : off\n  return { scale: Math.max(1, want), turn: facing + side * share * share * (3 - 2 * share) }\n}\n"),
     ("readonly lit: Float32Array; readonly width: number } {", "readonly lit: Float32Array; readonly width: number; readonly dot: number } {"),
     ("lit: new Float32Array(lit), width }", "lit: new Float32Array(lit), width, dot }"),
     ("const { position, lit } = lettered(", "const { position, lit, dot } = lettered("),
     ("return { mesh, at, far, material,", "return { mesh, at, facing, dot, far, material,"),
     ("for (const { mesh, at, far, foot, size, from, turn } of each) {", "for (const { mesh, at, facing, dot, far, foot, size, from, turn } of each) {"),
     ("        mesh.scale.setScalar(k * size * (turn ? Math.max(1, Math.min(TURN.most, away / TURN.as)) : size === 1 && from === N.from ? Math.max(1, Math.min(FAR.most, away / FAR.as)) : 1))\n",
      "        const as = fromAfar(away, dot * size, facing, Math.atan2(-dx, -dz))\n        mesh.scale.setScalar(k * size * as.scale)\n        mesh.rotation.y = as.turn\n"))
edit('src/core/data/journey.ts',
     ("seen: 95, as: 31, most: 1.7 },", "seen: 95 },"),
     ("  shutSeconds: 2.6,\n", "  shutSeconds: 2.6,\n  /** 386 (playtest far-8, who stood behind it and thought it had come out on the wrong side): so long after that it goes dark and the next leg begins, wherever he stands. */\n  waits: 3,\n"))
edit('src/core/journey/gates.ts',
     ("He stands there as long as he likes; as he goes on along the road it grows dark, and the next leg begins once\n * it is laid (legs.ts).", "As he goes on along the road it grows dark, or a few seconds after they have shut if he stands (LEG_GATE.waits),\n * and the next leg begins once it is laid (legs.ts)."),
     ("  const goes = gone.goes === undefined && b.tick - gone.at >= (gone.after === undefined ? LEG_GATE.shutSeconds : LEG_GATE.hitSeconds + 0.5) * TICK_HZ && goesAway(", "  const shut = (gone.after === undefined ? LEG_GATE.shutSeconds : LEG_GATE.hitSeconds + 0.5) * TICK_HZ\n  const goes = gone.goes === undefined && b.tick - gone.at >= shut && (b.tick - gone.at >= shut + LEG_GATE.waits * TICK_HZ || goesAway("),
     ("before, player, input, GATE_LEAVE.free.away)\n  const his", "before, player, input, GATE_LEAVE.free.away))\n  const his"))

# 441: the boards before the stops
edit('src/core/data/trolley.ts',
     ("  pace: {\n", "  /**\n   * 441 (three players ran into its stop at full speed: \"the striped board shows only 3 s before\"): boards on the tunnel's wall before either end, as before a station: three stripes, two, one, so far before the stop. From\n   * full speed it stands in twelve metres with the brake on.\n   */\n  counts: [66, 44, 22],\n  pace: {\n"))
edit('src/core/view/trolleyView.ts',
     ("{ straight: 0, bend: 1, stop: 2, sacks: 3 }", "{ straight: 0, bend: 1, stop: 2, sacks: 3, counts: 4 }"),
     ("dir : back(dir), PIECE.stop) }\n  return out\n", "dir : back(dir), PIECE.stop) }\n  // On the wall he goes by closest, each with its face to whoever comes on.\n  for (const [name, end, way] of [['door', ends[0], -1], ['ladder', ends[1], 1]] as const) T.counts.forEach((before, i) => {\n    const m = end - way * before\n    if ((m - ends[way > 0 ? 0 : 1]) * way < 12 || (c !== null && Math.abs(m - c.metres) < c.radius + 1)) return\n    const { at, dir } = alongTunnel(h, m)\n    lay(`counts:${name}:${i}`, at, way > 0 ? dir : back(dir), PIECE.counts + (T.counts.length - 1 - i) + (way > 0 ? 0 : T.counts.length))\n  })\n  return out\n"))
edit('src/assets/looks/brochure/assets/keeper.rails.ts',
     ("import { Cut, define, instance } from '../kit.ts'\n", "import { Cut, define, instance, tile } from '../kit.ts'\nimport { SECTION } from '../keeper.ts'\n"),
     ("3 the sacks that lie across them.\n", "3 the sacks that lie across them.\n// 441: 4 to 6 a board on the wall before a stop, one stripe, two, three, its face to -X, about the tunnel's middle; 7 to 9 the same on the other wall.\nfunction counts(m: Cut, stripes: number, s: number) {\n  const z = s * (SECTION.wall - 0.02)\n  m.surface = tile.leaflet\n  m.box('#2a2f33', 0, 2.02, z - s * 0.02, 0.09, 0.62, 0.05)\n  m.box('#2a2f33', 0, 2.2, z - s * 0.13, 0.04, 0.05, 0.24)\n  m.box('#2a2f33', 0.012, 2.02, z - s * 0.3, 0.02, 0.62, 0.36)\n  m.surface = tile.lip\n  m.box('#f2ead0', -0.006, 2.02, z - s * 0.3, 0.012, 0.58, 0.32)\n  m.surface = tile.leaflet\n  for (let i = 0; i < stripes; i++) { const y = 2.02 + (i - (stripes - 1) / 2) * 0.17; m.quad('#1b1e20', [-0.014, y - 0.075, z - s * 0.14], [-0.014, y - 0.01, z - s * 0.14], [-0.014, y + 0.075, z - s * 0.46], [-0.014, y + 0.01, z - s * 0.46]); m.quad('#1b1e20', [-0.014, y + 0.01, z - s * 0.46], [-0.014, y + 0.075, z - s * 0.46], [-0.014, y - 0.01, z - s * 0.14], [-0.014, y - 0.075, z - s * 0.14]) }\n}\n"),
     ("  ;[hand.rails, hand.bend, hand.stop, hand.sacks][Math.max(0, variant) % 4]!(m)\n", "  if (variant > 3 && variant < 10) counts(m, ((variant - 4) % 3) + 1, variant < 7 ? -1 : 1)\n  else [hand.rails, hand.bend, hand.stop, hand.sacks][Math.max(0, variant) % 4]!(m)\n"))
edit('src/contract/asset-names.ts',
     ("{ name: 'keeper.rails', size: [4, 0.9, 1.6], pivot", "{ name: 'keeper.rails', size: [4, 0.9, 1.6], drawn: [4, 2.4, 3], pivot"),
     ("2 the stop at their end, 3 feed sacks across them.' }", "2 the stop at their end, 3 feed sacks across them; 4 to 9 the boards on the wall before a stop.' }"))

# 439: the heads of the tower's flights
edit('src/assets/looks/brochure/roadside/a-stables.ts',
     ("    m.box(bottom ? oak : sky, s * 2.373, y + 2.651, 0, 1.44, .338, 3.334)\n",
      "    m.box(bottom ? oak : sky, s * 2.373, y + 2.651, 0, 1.44, .338, 3.334)\n    // 439 (playtest far-9: eight seconds along the landing's rail in the dark for the way down): the edge of the landing where a flight goes down is painted, as wet as the lip of a drop, and so are the two posts it goes down between.\n    m.surface = tile.lip\n    m.box('#efe6c8', s * 1.66, y + 2.826, z, .13, .02, 1.5)\n    for (const t of sides) m.box('#efe6c8', s * 1.62, y + 3.42, z + t * .8, .1, 1.16, .1)\n    m.surface = bottom ? held : tile.wicket\n"))
