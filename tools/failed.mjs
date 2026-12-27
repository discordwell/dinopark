// What a run of the tests left failing, a line each: node tools/failed.mjs <vitest's json report>
import { readFileSync } from 'node:fs'

const r = JSON.parse(readFileSync(process.argv[2], 'utf8'))
console.log(`${r.numPassedTests} passed, ${r.numFailedTests} failed`)
for (const f of r.testResults) {
  const name = f.name.replace(/^.*?\/(src|tools)\//, '$1/')
  if (f.status === 'failed' && !f.assertionResults.length) console.log(`FILE ${name}: ${(f.message ?? '').slice(0, 300)}`)
  for (const t of f.assertionResults) if (t.status === 'failed') console.log(`${name} | ${t.fullName.slice(0, 120)} | ${(t.failureMessages[0] ?? '').replace(/\s+/g, ' ').slice(0, 260)}`)
}
