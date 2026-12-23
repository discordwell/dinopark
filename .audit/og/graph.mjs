import { existsSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
const root = process.cwd()
const strip = (c) => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
export function graph(entry, from = new Map()) {
  const todo = [[resolve(root, entry), null]]
  while (todo.length) {
    const [file, by] = todo.pop()
    if (from.has(file)) continue
    from.set(file, by)
    const code = strip(readFileSync(file, 'utf8'))
    for (const m of code.matchAll(/^\s*(?:import|export)\s(?!type\b)([^;'"]*?)from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm)) {
      const names = m[1]
      if (names !== undefined && /^\{/.test(names.trim()) && names.trim().slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean).every((s) => s.startsWith('type '))) continue
      const spec = m[2] ?? m[3]
      if (!spec.startsWith('.')) continue
      const to = resolve(dirname(file), spec)
      if (existsSync(to)) todo.push([to, file])
    }
  }
  return from
}
const g = new Map()
for (const e of process.argv.slice(3)) graph(e, g)
const re = new RegExp(process.argv[2])
const rel = (f) => f && relative(root, f)
console.log(g.size, 'modules')
for (const f of [...g.keys()].map(rel).filter((f) => re.test(f)).sort()) { let c = [f], b = g.get(resolve(root, f)); while (b && c.length < 5) { c.push(rel(b)); b = g.get(b) } console.log(c.join('  <-  ')) }
