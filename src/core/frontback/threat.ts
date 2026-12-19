/**
 * R148, the threat meter. The owner, 2026-12-19: "The game will lie to you and give you a threat meter but in
 * reality the threat is basically minimal!" One number from 0 to 1, read from the park as it stands: how dangerous
 * its animals look, on average, for how well they are watched. Its rule as a player could guess it: hunters and big
 * animals push it up, fences, keepers and stations bring it down. It decides nothing: no rule of the day, the
 * breakouts and their bills included, and nothing that decides the cut reads it (threat.test.ts holds both).
 */
import { FB_SPECIES, THREAT } from '../data/frontBack.ts'
import { buildingsOf, cheb, penEnds, type FbPark } from './park.ts'
import { readPark } from './rules.ts'

/** How dangerous one pen looks: its animal's marks, its fence, and whether keepers and a station watch it. */
export function penThreat(park: FbPark, penId: number, kept: boolean): number {
  const pen = park.pens.find((p) => p.id === penId)!
  const tags = FB_SPECIES[pen.species].tags
  let look = THREAT.animal
  for (const t of tags) look += THREAT.marks[t as keyof typeof THREAT.marks] ?? 0
  const { front } = penEnds(pen)
  const watched = buildingsOf(park, 'station').some((s) => front >= 0 && cheb(s.corner, front) <= THREAT.stationCells)
  return look * THREAT.fence[pen.fence] * (kept ? THREAT.kept : 1) * (watched ? THREAT.station : 1)
}

/**
 * The meter: the pens' mean look (penThreat) over THREAT.most, the most an unwatched tyrannosaur behind wire
 * looks, so 1 is a park of nothing else; 0 with no pens. Shown from the first pen.
 */
export function threatOf(park: FbPark): number {
  if (!park.pens.length) return 0
  const r = readPark(park)
  const sum = r.pens.reduce((n, p) => n + penThreat(park, p.pen.id, p.kept), 0)
  return Math.min(1, sum / park.pens.length / THREAT.most)
}
