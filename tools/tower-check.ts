// Usage: node tools/tower-check.ts [seeds=20]
// Round twenty-three (step 1), a part of `pnpm check:first-half`: the investors' round (TOWER.round) played on the
// follower's parks, seeds 1 to N, by a player who follows the builder's screen's advisor (fbView's screenAdvice: the
// core's advice with the investors' tower, a new pen or a pen moved). From the letter to the round's end: each build
// beat takes the advisor's click, or runs the day when it names none. Fails when fewer parks than LEAST_OF_20 make a
// tower by the round's end, and when the letter's note (letterNote) asks for a tower on a park where none can be made at
// the letter, or keeps it from one where one can.
import { TOWER } from '../src/core/data/frontBack.ts'
import { followerMove, playFollower } from '../src/core/testing/fbPlay.ts'
import { flowAct, flowRunDay, type Flow } from '../src/core/view/fbFlow.ts'
import { letterNote, screenAdvice, towerWay } from '../src/core/view/fbView.ts'

const seeds = Number(process.argv[2] ?? 20)
/**
 * The parks of seeds 1 to 20 that must make a tower, at the rules as they stand: 15 at TOWER.view [3, 5] (seeds 1, 3, 8,
 * 15 and 19 cannot, asks/core.md 17:58Z). The coordinator, 19:32Z: the check guards what is built now and tightens to
 * 20 in the commit that brings core's TOWER.view [5, 7]. Fewer seeds: every park. Core eighteen (R171): TOWER.view is
 * [5, 7], and every one of the twenty must make a tower.
 */
const LEAST_OF_20 = 20
const least = seeds === 20 ? LEAST_OF_20 : seeds

interface Row {
  readonly seed: number
  readonly atLetter: string
  readonly noted: boolean
  readonly towerDay: number | null
  readonly how: string
}

/** One move of a player who follows the screen's advisor: the core follower's, but at a build beat the screen's click. */
function screenMove(f: Flow): Flow | null {
  if (f.beat.kind !== 'build') return followerMove(f)
  const click = screenAdvice(f.park).click
  return (click && flowAct(f, click)) ?? flowRunDay(f)
}

const rows: Row[] = []
for (let seed = 1; seed <= seeds; seed++) {
  let f = playFollower(seed, (x) => x.park.round === TOWER.round && x.beat.kind === 'build')
  const way = towerWay(f.park)
  const noted = letterNote(f.park, 'investors') !== null
  let towerDay: number | null = null
  const hows = new Set<string>()
  for (let i = 0; i < 200_000 && f.park.round === TOWER.round && f.beat.kind !== 'end'; i++) {
    if (f.beat.kind === 'build') {
      const a = screenAdvice(f.park)
      if (a.need.kind === 'animal' && a.need.scene) hows.add(a.click?.type === 'move' ? 'move' : 'pen')
      if (a.need.kind === 'tower') hows.add('upgrade')
    }
    if (towerDay === null && f.park.pens.some((p) => p.tower)) towerDay = f.park.day
    const n = screenMove(f)
    if (!n) break
    f = n
  }
  rows.push({ seed, atLetter: way ? `${way.kind}${'paid' in way && !way.paid ? ' (cash short)' : ''}` : 'none', noted, towerDay, how: [...hows].join('+') })
}

let failed = 0
console.log('seed | way at the letter | letter asks | tower made | the advisor named for it')
for (const r of rows) {
  const bad: string[] = []
  if (r.noted !== (r.atLetter !== 'none')) bad.push(r.noted ? 'the letter asks for a tower none can make' : 'the letter keeps quiet where one can be made')
  if (bad.length) failed++
  console.log(`${r.seed} | ${r.atLetter} | ${r.noted ? 'yes' : 'no'} | ${r.towerDay === null ? 'never' : `day ${r.towerDay}`} | ${r.how || '-'}${r.towerDay === null ? '  no tower by the round’s end' : ''}${bad.length ? `  FAIL: ${bad.join('; ')}` : ''}`)
}
const made = rows.filter((r) => r.towerDay !== null).length
console.log(`${made} of ${rows.length} parks: a follower of the screen's advisor makes a tower in the investors' round (at least ${least} wanted; none on ${rows.filter((r) => r.towerDay === null).map((r) => r.seed).join(', ') || 'no seed'})`)
if (made < least) {
  console.log(`tower check: ${made} towers, fewer than ${least}`)
  failed++
}
if (failed) {
  console.log(`tower check: ${failed} failed`)
  process.exit(1)
}
console.log('tower check: all passed')
