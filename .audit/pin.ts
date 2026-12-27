// node .audit/pin.ts OUT   the level of the compact park, as level-pins.test.ts reads it, a line a field
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
const root = process.argv[3] ?? join(import.meta.dirname, '..')
const { doorNight } = await import(join(root, 'tools/night-lead.ts'))
const lines: string[] = []
const walk = (at: string, v: unknown): void => {
  if (v !== null && typeof v === 'object') { for (const [k, x] of Object.entries(v)) walk(`${at}.${k}`, x) } else lines.push(`${at}=${JSON.stringify(v)}`)
}
const night = doorNight('compact', 1)
walk('', JSON.parse(JSON.stringify(night.level ?? night.act?.level ?? night)))
writeFileSync(process.argv[2]!, lines.join('\n'))
