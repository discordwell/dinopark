import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

// src/core and src/level must run in Node with the same result for the same seed and inputs.
const src = dirname(fileURLToPath(import.meta.url))
const pureDirs = ['core', 'level'].map((dir) => join(src, dir))
const browserDirs = ['game', 'gfx', 'assets'].map((dir) => join(src, dir))
const bannedGlobals = [
  'window',
  'document',
  'Math.random',
  'Date',
  'performance',
  'requestAnimationFrame',
  'setTimeout',
  'setInterval',
]

// A house has a window, and so has a figure of speech: the browser's is reached into, asked for, or handed on whole.
const bannedGlobalPatterns = bannedGlobals.map(
  (name) => [name, name === 'window' ? /(?<![.\w'"`’-])window(?:\??\.[a-zA-Z_]\w*|\[| as )|typeof window\b/ : new RegExp(`\\b${name.replace('.', '\\.')}\\b`)] as const,
)
const importPattern = /\b(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g

function importViolation(file: string, specifier: string): string | undefined {
  if (specifier === 'three' || specifier.startsWith('three/')) return `imports ${specifier}`
  if (!specifier.startsWith('.')) return undefined
  const target = resolve(dirname(file), specifier)
  const browserDir = browserDirs.find((dir) => target === dir || target.startsWith(dir + sep))
  return browserDir && `imports ${specifier} from src/${relative(src, browserDir)}`
}

function violations(file: string): string[] {
  const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
  const found: string[] = []
  code.split('\n').forEach((line, i) => {
    const where = `${relative(src, file)}:${i + 1}`
    for (const [, specifier] of line.matchAll(importPattern)) {
      const problem = specifier && importViolation(file, specifier)
      if (problem) found.push(`${where} ${problem}`)
    }
    for (const [name, pattern] of bannedGlobalPatterns) {
      if (pattern.test(line)) found.push(`${where} uses ${name}`)
    }
  })
  return found
}

it('keeps src/core and src/level free of three, browser modules, the DOM, clocks and Math.random', () => {
  const files = pureDirs
    .filter((dir) => existsSync(dir))
    .flatMap((dir) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).map((name) => join(dir, name)))
    .filter((file) => file.endsWith('.ts'))
  expect(files.length).toBeGreaterThan(0)
  expect(files.flatMap(violations)).toEqual([])
})

// R189 (4): ECMAScript leaves the last bit of these to the engine, and a Mac's Node answered Math.sin one bit away from
// a PC's, which moved five pinned levels. The rules take them from src/core/geom/exactMath.ts, made of exact steps; a
// whole power is a product or exact.powInt. Tests may use Math's: they are not the rules.
const unspecifiedMath = /\bMath\.(?:sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|asinh|acosh|atanh|exp|expm1|log|log1p|log2|log10|pow|cbrt|hypot)\b|\*\*/

it('keeps src/core and src/level off the Math functions whose last bit the engine picks', () => {
  const found = pureDirs
    .filter((dir) => existsSync(dir))
    .flatMap((dir) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).map((name) => join(dir, name)))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    .flatMap((file) =>
      readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
        .replace(/\/\/.*$/gm, '')
        .split('\n')
        .flatMap((line, i) => (unspecifiedMath.test(line) ? [`${relative(src, file)}:${i + 1} ${line.trim()}`] : [])),
    )
  expect(found).toEqual([])
})
