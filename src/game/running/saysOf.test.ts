import { expect, it } from 'vitest'
import { playRunning } from '../../core/running/play.ts'
import { dateNow } from '../bar/reads.ts'
import { saysOf } from './runDay.ts'

it('the title names the month the bar names, in the closing year as well', () => {
  const said = new Map<string, number>()
  playRunning(101, 'follower', { days: 17, leaves: true, answers: 'closed', onTick(run) {
    if (run.tick % 100 !== 7) return
    const { where } = saysOf(run), closes = run.move !== null
    expect(where).toMatch(new RegExp(`^${closes ? 'Closing zoo' : 'Zoo'}, ${dateNow(run.park.day + 1).long}, \\d+ animals?$`))
    said.set(closes ? 'closing' : 'zoo', run.park.day)
  } })
  expect([...said.keys()]).toEqual(['zoo', 'closing'])
})
