// The kept night `town-nobody` as the game opens it now, with his men back: node tools/proof/night-who/opened.ts KEPT.json OUT.json
import { readFileSync, writeFileSync } from 'node:fs'
import type { BreachAct } from '../../../src/contract/game.ts'
import { encodeNight, openNight } from '../../../src/core/keep/nightKeep.ts'
import { keepNegativeZero, restoreNegativeZero } from '../../../src/core/save.ts'

const [kept, out] = process.argv.slice(2) as [string, string], was = JSON.parse(readFileSync(kept, 'utf8'), restoreNegativeZero) as BreachAct, now = openNight(encodeNight(was, 0), was)
if (now === null) throw new Error('this build can make nothing of that night')
writeFileSync(out, JSON.stringify(now, keepNegativeZero))
console.log(`with him as it was kept: ${was.breach.withYou.join(' ') || 'nobody'}; as it is opened: ${now.breach.withYou.join(' ') || 'nobody'}`)
