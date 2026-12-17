import { define, Cut, instance, paper, tile } from '../kit.ts'

export default define('ground.park', (press) => {
  const m = new Cut(press)
  m.surface = tile.lawn
  m.quad(paper, [-320, 0, 320], [320, 0, 320], [320, 0, -320], [-320, 0, -320])
  return instance(m.finish(false))
})
