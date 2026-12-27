import re, subprocess
root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'
files = subprocess.run(['git', 'diff', '--name-only', 'origin/main', '--', 'src/core', 'src/level'], cwd=root, capture_output=True, text=True).stdout.split()
rx = re.compile(r'\bMath\.(sin|cos|atan2|hypot|exp|pow)\b')
for f in files:
    if f.endswith('.test.ts'):
        continue
    s = open(root + f, encoding='utf-8').read()
    n = len(rx.findall(s))
    if n == 0:
        continue
    print(f, n, sorted(set(rx.findall(s))), 'exact import' if 'exactMath' in s else 'NO import')
    if f.endswith('unaskedView.ts'):
        s = rx.sub(lambda m: 'exact.' + ('hypot2' if m[1] == 'hypot' else m[1]), s)
        s = s.replace("import { groundAt } from '../ground/world.ts'\n", "import * as exact from '../geom/exactMath.ts'\nimport { groundAt } from '../ground/world.ts'\n", 1)
        open(root + f, 'w', encoding='utf-8').write(s)
g = root + 'src/contract/asset-names.ts'
s = open(g, encoding='utf-8').read()
a = "{ name: 'keeper.bay', size: [8.2, 5, 5.4], pivot"
assert s.count(a) == 1
open(g, 'w', encoding='utf-8').write(s.replace(a, "{ name: 'keeper.bay', size: [8.2, 5, 5.4], drawn: [8.2, 5, 5.62], pivot"))
