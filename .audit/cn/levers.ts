import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
const { park } = playRunning(14, 'follower', { days: 16, leaves: true, coasters: 'good', lines: 'good' }).run
const { level } = withOneNight(atTheDoor(nightOf(park, 14 as never).act))
for (const l of level.own!.lines!) for (const s of l.stations) { const f = s.lever.facing, x = s.lever.at.x + Math.sin(f) * 1.15, z = s.lever.at.z + Math.cos(f) * 1.15; console.log(l.line.name, l.masts.length, 'towers', `cut=${x.toFixed(1)},${z.toFixed(1)},${((Math.atan2(-Math.sin(f), Math.cos(f)) * 180) / Math.PI).toFixed(0)},${s.deck.toFixed(1)}`) }
