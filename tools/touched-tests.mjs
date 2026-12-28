// node tools/touched-tests.mjs . BASE HEAD   the test files a change asks for: those of the files it touched, those that import one of them, and those of whatever imports one of them.
// The contracts (src/contract) are types, which the type check asks; whoever imports only those is left out.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
const [repo, base, head] = process.argv.slice(2), git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(Boolean)
// `OWN=1`: only what this branch's own commits since BASE touched, and not what came in with a merge.
const touched = new Set((process.env.OWN ? git('log', '--first-parent', '--no-merges', '--name-only', '--format=', `${base}..${head}`) : git('diff', '--name-only', `${base}...${head}`)).filter((f) => /^(src|tools)\/.*\.ts$/.test(f) && !f.startsWith('src/contract/')))
const all = git('ls-files', 'src', 'tools').filter((f) => f.endsWith('.ts') && existsSync(join(repo, f)))
const imports = new Map(all.map((f) => [f, [...readFileSync(join(repo, f), 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)[^'"]*from\s+['"](\.[^'"]+)['"]/gm)].map((m) => normalize(join(dirname(f), m[1])))]))
const by = (of) => all.filter((f) => imports.get(f).some((i) => of.has(i)))
const isTest = (f) => f.endsWith('.test.ts'), beside = (f) => f.replace(/\.ts$/, '.test.ts')
const first = by(touched), out = new Set([...touched].filter(isTest))
for (const f of [...touched, ...first]) { if (isTest(f)) out.add(f); else if (existsSync(join(repo, beside(f)))) out.add(beside(f)) }
out.add('src/game/app/plainAddress.test.ts')
out.add('src/core/keep/old.test.ts')
// The pictures' own rules (size, foot, clips) reach every asset through a file pattern, which no import shows: three assets broke them unseen (2026-12-27).
if ([...touched].some((f) => f.startsWith('src/assets/') || f === 'src/contract/asset-names.ts')) out.add('src/assets/looks/brochure/brochure.test.ts')
console.error(`${touched.size} files touched, ${first.length} import one of them, ${out.size} test files`)
console.log([...out].sort().join('\n'))
