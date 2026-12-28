import { Cut, define, instance } from '../kit.ts'
import { cornerOf } from '../hubs/index.ts'
import type { Third } from '../hubs/seam.ts'

// R448: what stands beside a hall's terminal, by the kind of its zone (../hubs/seam.ts): a hundred for the kind, ten for the plan of it, one for what is wrong with it tonight (core/data/hubs.ts hubVariant). `idle`: the clock's seconds.
const read = (variant: number) => ({ corner: cornerOf(Math.floor(variant / 100)), plan: (Math.floor(variant / 10) % 10) as Third, wrong: (variant % 10) as Third })

export default define('keeper.beside', (press, variant) => {
  const { corner, plan, wrong } = read(variant), m = new Cut(press)
  corner.still(m, plan, wrong)
  const root = m.finish(false), moves = corner.moves(press, plan, wrong)
  if (moves !== null) root.add(moves.root)
  return instance(root, { idle: 60 }, (_clip, t) => moves?.pose(t))
}, (_clip, t, variant) => { const { corner, plan, wrong } = read(variant); return corner.lamps(plan, wrong, t).map((l) => [...l]) })
