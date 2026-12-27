/**
 * 656 (playtest far-11, 2026-12-27; wounded, a raptor round him, the revolver just fired: "my Q came through only the second time"): the keys for his hands, Q for the other gun and R to look
 * into the one he has, are down for one tick when they are tapped, and that tick was lost whenever his hands were at something: a trigger's pull, the 0.6 s after every shot, an open
 * cylinder, a change of guns, a lever, a dressing. Such a press is kept (`HandsState.owed`) and put to the hands again at every tick till they carry it out. The last one pressed counts.
 * A shot is not kept so: it goes at once or is forgotten (465, REVOLVER.kept).
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import { jeepHolds } from '../journey/jeep.ts'

/** The tick's input with what he still has to be given in it. Before anything else that reads the hands' keys. */
export function keepsPress(b: BreachState, given: FirstPersonInput): readonly [BreachState, FirstPersonInput] {
  const h = b.hands, night = b.mapNight
  if (h === undefined || night === undefined || !b.armed) return [b, given]
  const { owed: was, ...rest } = h, other = night.holstered
  // Pressed as his hands go by themselves from an empty gun to a loaded one, he has what he asks for.
  const comes = h.swap === undefined || other === undefined ? undefined : other.gun === h.swap.to ? { from: b.rounds, to: other.rounds } : { from: other.rounds, to: b.rounds }
  const changes = given.swap === true && !(comes !== undefined && comes.from === 0 && comes.to > 0)
  const owed: 'swap' | 'open' | undefined = other !== undefined && (changes || was === 'swap') ? 'swap' : h.open === 0 && h.snaps === undefined && (given.open === true || was === 'open') ? 'open' : undefined
  const now = owed === was ? b : { ...b, hands: owed === undefined ? rest : { ...rest, owed } }
  if (owed === undefined) return [now, given]
  const asks: FirstPersonInput = owed === 'swap' ? { ...given, swap: true } : { ...given, open: true }
  // At the wheel of a jeep that goes he has the map before him for the road: it is not put down for what has to wait till he stops.
  return [now, jeepHolds(now, asks) ? given : asks]
}
