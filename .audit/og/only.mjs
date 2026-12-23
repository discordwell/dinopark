// only.mjs HTML...: src files reached from those pages' scripts and from nothing else (page, other html, tools, tests of other things)
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
const root = process.cwd()
const all = execSync('git ls-files src tools', { encoding: 'utf8' }).split('\n').filter((f) => /\.(ts|mjs|js)$/.test(f) && existsSync(f))
const strip = (c) => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const deps = new Map(all.map((f) => [f, [...strip(readFileSync(f, 'utf8')).matchAll(/(?:from\s+|import\s*\(?\s*|new URL\(\s*)['"](\.[^'"]+)['"]/g)].map((m) => relative(root, resolve(dirname(f), m[1]))).filter((t) => existsSync(t))]))
const reach = (from) => { const s = new Set(), t = [...from]; while (t.length) { const f = t.pop(); if (s.has(f) || !deps.has(f)) continue; s.add(f); t.push(...deps.get(f)) } return s }
const htmls = execSync('git ls-files "*.html"', { encoding: 'utf8' }).split('\n').filter(Boolean).filter((h) => existsSync(h))
const of = (h) => [...readFileSync(h, 'utf8').matchAll(/src="([^"]+\.ts)"/g)].map((m) => relative(root, resolve(dirname(h), m[1].replace(/^\//, root + '/'))))
const mine = process.argv.slice(2)
const a = reach(mine.flatMap(of))
const gone = new Set(mine.flatMap(of).map((f) => dirname(f)))
const rest = reach([...htmls.filter((h) => !mine.includes(h)).flatMap(of), 'src/game/main.ts', ...all.filter((f) => f.startsWith('tools/')), ...all.filter((f) => /\.test\.ts$/.test(f) && !gone.has(dirname(f))), ...all.filter((f) => /shots\.ts$/.test(f) && !gone.has(dirname(f)))])
for (const f of a) if (!rest.has(f)) console.log(f)
