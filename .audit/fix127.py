root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'


def edit(f, *pairs):
    s = open(root + f, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:100])
        s = s.replace(a, b)
    open(root + f, 'w', encoding='utf-8').write(s)


edit('src/game/horror/skyNames.ts',
     ("`to` the way to the eye: from behind too they are read from behind.\n */\nexport function fromAfar(away: number, dot: number, facing: number, to: number): { readonly scale: number; readonly turn: number } {",
      "`to` the way to the eye. A gate's name has two faces: an area\n * reaches farther than its gate's own line, and from there it was read backwards (405); `behind`: he sees the second.\n */\nexport function fromAfar(away: number, dot: number, facing: number, to: number): { readonly scale: number; readonly turn: number; readonly behind: boolean } {"),
     ("turn: facing + side * share * share * (3 - 2 * share) }", "turn: facing + side * share * share * (3 - 2 * share), behind: Math.abs(off) > Math.PI / 2 }"),
     ("        mesh.scale.setScalar(k * size * as.scale)\n", "        mesh.scale.setScalar(k * size * as.scale)\n        if (as.behind && !turn) mesh.scale.x *= -1\n"))
edit('src/game/horror/skyNames.test.ts',
     ("expect(near).toEqual({ scale: 1, turn: 0.4 })", "expect(near).toEqual({ scale: 1, turn: 0.4, behind: false })"),
     ("it('from behind it is read from behind, as a sign is', () => {\n  const { dot } = lettered('THE ROAD'), { turn } = fromAfar(200, dot, 0, Math.PI - 0.3)\n  expect(Math.cos(Math.PI - 0.3 - turn)).toBeLessThan(-0.99)\n",
      "it('from behind he sees its second face, and it does not swing round as he comes by its line', () => {\n  const { dot } = lettered('THE ROAD'), before = fromAfar(200, dot, 0, Math.PI / 2 - 0.01), after = fromAfar(200, dot, 0, Math.PI / 2 + 0.01)\n  expect([before.behind, after.behind]).toEqual([false, true])\n  // The one face to him, then the other: the same plane.\n  expect(Math.abs(Math.sin(before.turn - after.turn))).toBeLessThan(0.05)\n  expect(Math.cos(Math.PI / 2 + 0.01 - after.turn)).toBeLessThan(-0.99)\n"))
edit('tools/look/unasked-frames.ts',
     ("i = { x: Math.sin(g.yaw), z: Math.cos(g.yaw) }, p =", "i = { x: -Math.sin(g.yaw), z: -Math.cos(g.yaw) }, p ="),
     ("  // `lane`: outside the FARth", "  // `tower`: on the landing FAR (0 the lower, 1 the upper) of the mounting tower by the road, his face to the flight that goes down (439).\n  if (when === 'tower') {\n    const s = level.land!.stands.find(isStair)!, [c, d] = [Math.cos(s.yaw), Math.sin(s.yaw)], at_ = (x: number, z: number) => ({ x: s.at.x + x * c + z * d, z: s.at.z - x * d + z * c }), top = Number(far) === 1, w = top ? -1 : 1, y = groundAt(level, s.at) + (top ? 5.64 : 2.82)\n    const on = him(at_(w * 2.65, w * 0.3), at_(0, w * 0.82), 1), out = on.breach.player.at, to = at_(w * 0.6, w * 0.82)\n    return { ...on, breach: { ...on.breach, player: { ...on.breach.player, feet: y, pitch: -0.45, yaw: Math.atan2(-(to.x - out.x), -(to.z - out.z)) } } }\n  }\n  // `lane`: outside the FARth"),
     ("import { railAt, railEnds } from '../../src/core/breach/rails.ts'\n", "import { railAt, railEnds } from '../../src/core/breach/rails.ts'\nimport { isStair } from '../../src/core/land/stair.ts'\n"))
