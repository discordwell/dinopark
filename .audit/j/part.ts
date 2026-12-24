// The wanted part on the road of a kept night: node .audit/j/part.ts FILE
import { readFileSync } from 'node:fs'
const j = JSON.parse(readFileSync(process.argv[2]!, 'utf8'))
console.log(JSON.stringify((j.level ?? j.act?.level ?? j.game?.level).road.jeeps))
