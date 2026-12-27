p = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/tools/play/ups.ts'
s = open(p, encoding='utf-8').read()


def put(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90])
    s = s.replace(a, b)


put(" * feet. A direction counts where he can stand on the low ground there, METRES off, and sees the steps. He goes straight for the first steps, and up from there.\n",
    " * feet. A direction counts where he can stand on the low ground there and sees the steps he goes for. He goes straight for them, and up from there. `--near`: sixteen directions, from one to three metres off, at the first steps, the\n * third and the fifth that he sees; that is how one goes for them with something behind him.\n")
put("<seed>... [--which]     --which:", "<seed>... [--near] [--which]     --which:")
put("which = args.includes('--which'), METRES = 2.2\n", "which = args.includes('--which'), near = args.includes('--near'), OFF = near ? [1, 1.6, 2.2, 3] : [2.2], AT = near ? [0.45, 1.1, 1.8] : [0.45], DIRS = near ? 16 : 8\n")
put("first = on(0.45)\n", "steep = (head[2] - foot[2]) / long\n")
put("  for (let k = 0; k < 8; k++) {\n    const a = (k * Math.PI) / 4, from =", "  for (const m of AT) for (const METRES of OFF) for (let k = 0; k < DIRS; k++) {\n    const first = on(m), a = (k * 2 * Math.PI) / DIRS, from =")
put("{ x: first.x, y: foot[2] + 0.35, z: first.z })) continue", "{ x: first.x, y: foot[2] + steep * m + 0.3, z: first.z })) continue")
put("const to = on_ ? on(Math.min(long, 2.4)) : first", "const to = on_ ? on(Math.min(long, m + 2)) : first")
put("from ${k * 45} degrees off its way up, at", "from ${(k * 360) / DIRS} degrees off its way up, ${METRES} m, for the steps ${m} m up, at")
open(p, 'w', encoding='utf-8').write(s)
