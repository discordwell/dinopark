/** Each sign of the bar has its own row: under "Buildings" the animals had stood first, and whoever looked for guards with an escape due found a tunnel in his hand (three newcomers, 2027-01-02). */
import { expect, it } from 'vitest'
import { isWeaker, strengthOf } from '../../core/testing/cssStrength.ts'
import { BAR_CSS } from './style.ts'

interface Rule { readonly sel: string; readonly value: string; readonly hard: boolean; readonly at: number }
/** What the bar's style says of how a thing is laid out, rule by rule. */
const DISPLAYS: readonly Rule[] = [...BAR_CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, sels, body], at) => {
  const m = /(?:^|;)\s*display:\s*([\w-]+)\s*(!important)?/.exec(body!)
  if (!m) return []
  const out: string[] = []
  let deep = 0, from = 0
  const s = sels!.trim()
  for (let i = 0; i <= s.length; i++) if (i === s.length || (s[i] === ',' && !deep)) { out.push(s.slice(from, i).trim()); from = i + 1 } else deep += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0
  return out.map((sel) => ({ sel, value: m[1]!, hard: m[2] !== undefined, at }))
})
const wins = (a: Rule, b: Rule): boolean => (a.hard !== b.hard ? a.hard : isWeaker(strengthOf(b.sel), strengthOf(a.sel)) || (!isWeaker(strengthOf(a.sel), strengthOf(b.sel)) && a.at > b.at))

it('a selector is as strong as the browser takes it', () => {
  expect(strengthOf('.with-bar[data-page=animals] .fb-pal [data-sort=house]')).toEqual([0, 4, 0])
  expect(strengthOf('.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))')).toEqual([0, 5, 0])
  expect(strengthOf('.b-win .foot button.on>svg:not([hidden])::after')).toEqual([0, 4, 3])
  expect(strengthOf('#app :where(.a .b) p')).toEqual([1, 0, 1])
})
it('under each sign the tiles of the other are not there, whatever gives a tile its size', () => {
  const sizes = DISPLAYS.filter((r) => r.value !== 'none' && /(^|[ (,])\.dp-tile(?!s)[^ >]*$/.test(r.sel)), hides = DISPLAYS.filter((r) => r.value === 'none' && /\[data-page=\w+\].*\[data-sort=\w+\]$/.test(r.sel))
  expect(hides.map((r) => /data-page=(\w+).*data-sort=(\w+)/.exec(r.sel)!.slice(1, 3).join(' has no '))).toEqual(['animals has no house', 'houses has no pen'])
  expect(sizes.length).toBeGreaterThan(0)
  for (const hide of hides) for (const size of sizes) expect(wins(hide, size), `${hide.sel} against ${size.sel}`).toBe(true)
})
