import { folkHand } from '../folk/index.ts'
import { FOLK_BEATS, FOLK_CLIPS, FOLK_FIGURES } from '../folk/seam.ts'
import { define } from '../kit.ts'
import { staff } from '../staff.ts'

const poses = Object.fromEntries(FOLK_CLIPS.map((clip) => [clip, { beat: FOLK_BEATS[clip], at: folkHand.poses[clip] }]))
/** People with something of their own to do (core/data/folk.ts), always the same ones. */
export default define('person.folk', (press, variant) => staff(press, { ...folkHand.kits[FOLK_FIGURES[Math.max(0, variant) % FOLK_FIGURES.length]!], evening: 'neither', poses }))
