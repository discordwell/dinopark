p = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/tools/play/ups.ts'
s = open(p, encoding='utf-8').read()


def put(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90])
    s = s.replace(a, b)


put("for (const seed of args.filter((a) => !a.startsWith('--'))) {\n  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)\n",
    "/** An island ways.ts has kept, or the one a player's kept game holds (a file with the browser's own `dinopark.game`). */\nconst isleOf = (seed: string): Isle => (seed.endsWith('.json') ? openIsle((JSON.parse(JSON.parse(readFileSync(seed, 'utf8'))['dinopark.game']) as { stands: { isle: string } }).stands.isle)!.run.isle : deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle)\nfor (const seed of args.filter((a) => !a.startsWith('--'))) {\n  const isle = isleOf(seed), j = startJourney(isle)\n")
put("import { startJourney }", "import { openIsle } from '../../src/core/keep/isleKeep.ts'\nimport { startJourney }")
put("<seed>... [--near]", "<seed|kept game>... [--near]")
open(p, 'w', encoding='utf-8').write(s)
