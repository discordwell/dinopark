import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
const root = process.cwd()
const all = execSync('git ls-files src tools', { encoding: 'utf8' }).split('\n').filter((f) => /\.(ts|mjs|js)$/.test(f))
const strip = (c) => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const deps = new Map(all.map((f) => [f, [...strip(readFileSync(f, 'utf8')).matchAll(/(?:from\s+|import\s*\(?\s*|new URL\(\s*)['"](\.[^'"]+)['"]/g)].map((m) => relative(root, resolve(dirname(f), m[1]))).filter((t) => existsSync(t))]))
const html = execSync('git ls-files "*.html"', { encoding: 'utf8' }).split('\n').filter(Boolean).flatMap((h) => [...readFileSync(h, 'utf8').matchAll(/src="([^"]+\.ts)"/g)].map((m) => relative(root, resolve(dirname(h), m[1].replace(/^\//, root + '/')))))
const reach = (from) => { const s = new Set(), t = [...from]; while (t.length) { const f = t.pop(); if (s.has(f) || !deps.has(f)) continue; s.add(f); t.push(...deps.get(f)) } return s }
const page = reach(['src/game/main.ts'])
const pages = reach(html)
const tests = all.filter((f) => /\.test\.ts$/.test(f)), tools = all.filter((f) => f.startsWith('tools/') && !/\.test\.ts$/.test(f))
const byTools = reach(tools), byTests = reach(tests)
const src = all.filter((f) => f.startsWith('src/') && !/\.test\.ts$/.test(f))
console.log('src files', src.length, 'page reaches', page.size)
console.log('not reached by the page nor any html page:'); for (const f of src.filter((f) => !page.has(f) && !pages.has(f))) console.log(' ', f, byTools.has(f) ? 'tools' : '', byTests.has(f) ? 'tests' : '')
