/**
 * Look round nineteen (05 rule 3; the owner, 2026-12-19: "yes you can take a hit yourself."): the frame is bloodied while
 * you are hurt. Look round twenty-nine (R181 (1); the owner: "Red rim should look like blood when you're hurt. It should be
 * like Call of Duty, sort of little blood, like bloodshot eyes, all around the screen."): the blood is the artist's
 * (art/blood, `createBlood`: vessels and drips in from all four edges, the middle clear), drawn in the print's own pixels
 * on one canvas in place of the old rim, on both nights. This file says what frame of it shows: from the hit, held while
 * you are hurt, drawn back over `bloodMend` as you mend. Astra's hurt hands (art/stun) carry the rest; the breath and the
 * heart are the sound lane's.
 */
import type { FirstPersonView } from '../../contract/view.ts'
import { bloodMend } from '../../assets/looks/brochure/index.ts'
import { HURT_EDGE } from '../../core/data/look.ts'

/**
 * The blood this frame: `seconds` since the hit that hurt you (absolute, uncapped), at `opacity` (faint through a man's
 * scene), and `mend` seconds into its withdrawal once you are mended (absent while hurt).
 */
export interface RimFrame {
  readonly seconds: number
  readonly opacity: number
  readonly mend?: number
}

/**
 * Look round twenty-three (stranger Q's finding 12): a hurt is never heard without the blood. It stands while the rules
 * keep you hurt; a hurt heard this frame with no hurt kept (mended at once in a lit station, or a man's save on its heels)
 * still raises it; and once the rules have mended you it stays HURT_EDGE.leastSeconds from the hurt and while `held` (a man's
 * scene for you, until he is down; faint, HURT_EDGE.inScene, from its first frame), then withdraws over the
 * kit's `bloodMend` (art/blood: "Draw one second of withdrawal with the exhale, then hide"); a fresh hit cancels it.
 */
export function createRim(): (view: Pick<FirstPersonView, 'hurt' | 'sounds'>, frameSeconds: number, held: boolean) => RimFrame | null {
  let age: number | null = null
  let leaving: number | null = null
  let faint = false
  // Look round twenty-six (actors' round fifteen: "The hurt-player red border frames every man's scene, so the scene's own
  // colours compete with it"): through his scene the blood stands faint. Look round thirty-one (actors' round twenty-one,
  // exposed's save, .audit/r21/blood-exposed-0.png in their tree: "veins at full on every edge" from the hit's frame read as
  // "I am being hurt", the reverse of R140's sentence): faint from the scene's first frame, not after HURT_EDGE.leastSeconds.
  const whole = (held: boolean) => (held ? HURT_EDGE.inScene : 1)
  return (view, frameSeconds, held) => {
    if (view.hurt) {
      age = view.hurt.seconds
      leaving = null
      faint = held
      return { seconds: age, opacity: whole(held) }
    }
    if (view.sounds.some((s) => s.sound === 'player.hurt')) {
      age = 0
      leaving = null
      faint = held
      return { seconds: 0, opacity: whole(held) }
    }
    if (age === null) return null
    age += frameSeconds
    if (leaving === null && (held || age < HURT_EDGE.leastSeconds)) {
      faint = whole(held) < 1
      return { seconds: age, opacity: whole(held) }
    }
    // Withdrawing: a rescued player already mended keeps the scene's faintness through it (art/blood's packet).
    leaving = leaving === null ? 0 : leaving + frameSeconds
    if (leaving >= bloodMend) {
      age = null
      leaving = null
      return null
    }
    return { seconds: age, opacity: faint ? HURT_EDGE.inScene : 1, mend: leaving }
  }
}
