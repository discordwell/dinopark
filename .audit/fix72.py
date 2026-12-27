root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'


def edit(f, *pairs):
    s = open(root + f, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:80])
        s = s.replace(a, b)
    open(root + f, 'w', encoding='utf-8').write(s)


k = 'src/core/breach/knocker.ts'
s = open(root + k, encoding='utf-8').read()
i = s.index('\n/** One tick: the man in it says that he is there')
s = s[:i].rstrip('\n') + '\n'
s = s.replace("import { hasSpoken } from './menHeard.ts'\n", '')
open(root + k, 'w', encoding='utf-8').write(s)
edit('src/core/breach/menHeard.ts',
     ("/** One of them has been heard of: he is not again,", "/** The man at the other end of the pipe (knocker.ts) says that he is there, once his knocks have come back; he is heard of by that. */\nexport function pipeAnswers(b: BreachState, events: GameEvent[]): BreachState {\n  const k = b.rooms?.knocked\n  if (k === undefined || k.by === null || b.tick - k.at !== Math.round(KNOCKER.says * TICK_HZ) || !b.withYou.some((m) => (m as number) === k.by)) return b\n  events.push({ kind: 'manHeard', by: k.by })\n  return hasSpoken(b, k.by)\n}\n\n/** One of them has been heard of: he is not again,"),
     ("export const hasSpoken = ", "const hasSpoken = "),
     ("import { TICK_HZ } from '../data/scale.ts'\n", "import { TICK_HZ } from '../data/scale.ts'\nimport { KNOCKER } from '../data/unasked.ts'\n"))
edit('src/core/acts/breach.ts',
     ("import { knocks, stepKnocker } from '../breach/knocker.ts'\n", "import { knocks } from '../breach/knocker.ts'\n"),
     ("import { stepMenHeard } from '../breach/menHeard.ts'\n", "import { pipeAnswers, stepMenHeard } from '../breach/menHeard.ts'\n"),
     ("b = stepKnocker(b, events)", "b = pipeAnswers(b, events)"))
edit('src/assets/looks/brochure/checkpoint.test.ts',
     ("['gate.containment', 0, 'closed', 0, 976, 1, 0]", "// 331: GATE stands on its bare walls, 300 triangles.\n    ['gate.containment', 0, 'closed', 0, 1276, 1, 0]"),
     ("['gate.containment', 0, 'open', 0, 976, 1, 2]", "['gate.containment', 0, 'open', 0, 1276, 1, 2]"))
f = 'src/assets/looks/brochure/rooms.test.ts'
s = open(root + f, encoding='utf-8').read()
assert s.count("['keeper.bay', [0], 3300, 8, 2]") == 1
s = s.replace("    ['keeper.bay', [0], 3300, 8, 2]", "    // R389: with the winch of its sling on this side of the glass.\n    ['keeper.bay', [0], 3420, 8, 2]").replace("['keeper.bay', [3], 3300, 8, 2]", "['keeper.bay', [3], 3420, 8, 2]").replace("['keeper.bay', [1, 4], 3300, 8, 1]", "['keeper.bay', [1, 4], 3420, 8, 1]")
open(root + f, 'w', encoding='utf-8').write(s)
