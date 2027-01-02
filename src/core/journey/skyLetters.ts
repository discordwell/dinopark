/**
 * The names that stand in tall letters over the gates (R340, R386), as far as the rules have to know them: from how far one sees them, how high over the eye, and what they say from where he stands. The picture (game/horror/skyNames.ts), the stile
 * out of a pen they draw him from (breach/stiles.ts) and the check of what is read (tools/play/saysTrue.ts) all ask here: until 2027-01-02 the picture showed a name from 400 m and lifted it over every bank, and the stile was laid for one in
 * clear sight within 180.
 */
import type { SceneryView } from '../../contract/view.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import * as exact from '../geom/exactMath.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'

/** The letters' foot over the ground and how high they are, metres; seen from so far, and whole from so near. */
// R381 (playtest day-3, 252: a minute on a bald hill by the turning, the map's arrow on the cliffs' entrance, and its letters dim and far off at last): from 400 m, where they were seen from 230.
export const LETTERS = { foot: 8.5, high: 2.3, from: 400, whole: 60 } as const
/** And from afar no lower on the sky than this, radians over the eye's level: the banks by the road, a few metres off, hid them from its fork on (at 300 m they stood a degree and a half up). From under 180 m they stand where they stand. */
const UP = 0.047
/** From afar no lower on the sky than the ground before them, by so many radians: a bank by the road took the lower half of a name away. Looked for at so many metres from him, and never higher than so. */
const CLEARS = { by: 0.014, at: [4, 7, 11, 16, 23, 32, 44, 60, 80], most: 0.17, from: LETTERS.whole, whole: 105 } as const

/** How high over the eye's level the foot of a name over a gate is seen, metres at its own distance: as it stands, and from afar over the ground before it. `at`: the ground under it. */
export function footOver(eye: Spot, at: Spot, height: (x: number, z: number) => number): number {
  const [dx, dz] = [at.x - eye.x, at.z - eye.z], away = exact.hypot2(dx, dz) || 1, stands = at.y + LETTERS.foot - eye.y
  const s = Math.min(1, Math.max(0, (away - CLEARS.from) / (CLEARS.whole - CLEARS.from))), bank = s === 0 ? 0 : Math.max(0, ...CLEARS.at.filter((d) => d < away - 15).map((d) => (height(eye.x + (dx * d) / away, eye.z + (dz * d) / away) - eye.y) / d + CLEARS.by))
  return Math.max(stands, Math.min(away, LETTERS.from) * UP, away * Math.min(CLEARS.most, bank) * s * s * (3 - 2 * s))
}

/** Whether the eye at `p` is behind a name that looks `facing`: it sees its second face. */
export const behindName = (p: Vec2, { at, facing }: { readonly at: Vec2; readonly facing: number }): boolean => (p.x - at.x) * exact.sin(facing) + (p.z - at.z) * exact.cos(facing) < 0
/** The ground past a gate that is come to by it alone: as broad as its gap and the step beside that, and so deep. */
const PAST = { half: TOWN_GATE.gap.half + 1.5, deep: 30 } as const
/**
 * What a name says to whoever stands at `p`: what lies ahead of him through the gate. That is the same from all the ground of a leg, and the other way round only for who has gone through. Told apart by the gate's endless line, the letters over the
 * landing's gate said THE LANDING to one who stood in it, on a ninth of its ground, and THE ROAD ten steps aside (2027-01-02).
 */
export function nameSays(name: Pick<NonNullable<SceneryView['gateNames']>[number], 'text' | 'behind' | 'at' | 'facing'>, p: Vec2): string {
  if (name.behind === undefined || !behindName(p, name)) return name.text
  const [dx, dz] = [p.x - name.at.x, p.z - name.at.z], [s, c] = [exact.sin(name.facing), exact.cos(name.facing)]
  return Math.abs(dx * c - dz * s) <= PAST.half && -(dx * s + dz * c) <= PAST.deep ? name.behind : name.text
}
