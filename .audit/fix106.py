p = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/tools/play/ups.ts'
s = open(p, encoding='utf-8').read()


def put(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90])
    s = s.replace(a, b)


put("  const { level } = act, g = worldOf(level), [foot, head]", "  const level = args.includes('--control') ? withPosts(act) : act.level, g = worldOf(level), [foot, head]")
put("function walked(act:", "/** `--control`: a wall across the mouth of every way up, which every walk must meet: that the tool sees what holds him. */\nfunction withPosts({ level }: BreachAct): BreachAct['level'] {\n  const walls = (level.land?.ways ?? []).filter(goesUp).map((w) => { const [f, h] = [w.at[1]!, w.at[2]!], l = Math.hypot(h[0] - f[0], h[1] - f[1]), u = { x: (h[0] - f[0]) / l, z: (h[1] - f[1]) / l }, c = { x: f[0] + u.x * 0.2, z: f[1] + u.z * 0.2 }; return { id: `control:${w.id}`, shape: { kind: 'wall' as const, a: { x: c.x - u.z * 4, z: c.z + u.x * 4 }, b: { x: c.x + u.z * 4, z: c.z - u.x * 4 }, thickness: 0.2 }, blocksMove: true, blocksSight: false } })\n  return { ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...walls] } }\n}\nfunction walked(act:")
put("[--near] [--which]     --which:", "[--near] [--which] [--control]     --which:")
open(p, 'w', encoding='utf-8').write(s)
