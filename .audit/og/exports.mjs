// exports.mjs FILE...: exports of each file that nothing else names; T: tests alone do
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const all = execSync('git ls-files src tools', { encoding: 'utf8' }).split('\n').filter((f) => /\.(ts|mjs)$/.test(f)).filter((f) => { try { readFileSync(f); return true } catch { return false } })
const text = new Map(all.map((f) => [f, readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')]))
for (const f of process.argv.slice(2)) {
  const own = text.get(f)
  for (const [, name] of own.matchAll(/^export (?:async )?(?:const|function|interface|type|class) (\w+)/gm)) {
    const re = new RegExp(`\\b${name}\\b`)
    const users = all.filter((g) => g !== f && re.test(text.get(g)))
    const inside = [...own.matchAll(new RegExp(`\\b${name}\\b`, 'g'))].length > 1
    if (!users.length) console.log(f, name, inside ? 'used inside' : 'DEAD')
    else if (users.every((u) => /\.test\.ts$/.test(u))) console.log(f, name, inside ? 'inside+T' : 'T', users.join(' '))
  }
}
