/**
 * A page whose requestAnimationFrame a tool stubs (so only the tool's own steps move the clock) is never waited on by
 * Playwright's default polling, which checks on animation frames: with frames stubbed it checks once and never again,
 * and a page that was not ready at that first look is waited on for ever. Round twenty-one found it: save-check's
 * stage 5 waited fifty minutes for a builder that had come (round twenty, on a loaded worker), and check:first-half
 * --island hung at its first wait 1 run in 4 (.audit/r21/rafPoll.ts: 'raf' never saw a value set 1.5 s after load,
 * 200 ms polling saw it at 1.6 s). Every waitForFunction in such a tool polls on a timer.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..')

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : name.endsWith('.ts') && !name.endsWith('.test.ts') ? [path] : []
  })
}

/** Each `waitForFunction(...)` call's text, its parentheses matched. */
function waits(code: string): string[] {
  const out: string[] = []
  for (let at = code.indexOf('waitForFunction('); at >= 0; at = code.indexOf('waitForFunction(', at + 1)) {
    let depth = 0
    let end = at + 'waitForFunction'.length
    for (; end < code.length; end++) {
      if (code[end] === '(') depth++
      else if (code[end] === ')' && --depth === 0) break
    }
    out.push(code.slice(at, end + 1))
  }
  return out
}

describe('waits on a page whose frames a tool stubs', () => {
  it('poll on a timer, never on the frames the stub holds', () => {
    const stubbing = [...files(join(root, 'tools')), ...files(join(root, 'src', 'lookspage'))].filter((f) => /requestAnimationFrame\s*=\s*\(\)\s*=>/.test(readFileSync(f, 'utf8')))
    expect(stubbing.length).toBeGreaterThan(0)
    const bad = stubbing.flatMap((f) => waits(readFileSync(f, 'utf8')).filter((w) => !/polling:\s*\d/.test(w)).map((w) => `${relative(root, f)}: ${w.replace(/\s+/g, ' ').slice(0, 120)}`))
    expect(bad, 'give each of these `polling: 200` (or another number of ms): with frames stubbed, a frame-polled wait checks once').toEqual([])
  })
})
