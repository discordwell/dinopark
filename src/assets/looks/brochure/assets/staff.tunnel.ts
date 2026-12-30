import { Group } from 'three'
import { define, Cut, instance } from '../kit.ts'
import { runOf, seenThrough, staffway } from '../staffway/index.ts'

export default define('staff.tunnel', (press, variant) => {
  const m = new Cut(press), run = runOf(variant)
  staffway.run(m, run)
  const mesh = m.finish(false)
  if (run.lit !== 'still') return instance(seenThrough(mesh, press))
  const panes = new Cut(press)
  if (!run.far) staffway.glass(panes, run)
  if (!panes.vertexCount || !press.glass) return instance(mesh)
  const glass = panes.finish(false)
  glass.material = press.glass
  return instance(new Group().add(mesh, glass))
})
