import { Group, InstancedMesh } from 'three'
import { shadowPass } from '../../assets/looks/brochure/index.ts'
import { createCrowd } from '../../game/builder/crowd.ts'

// A bounded CPU sample only. No renderer, scene tick, RAF or GPU wait.
export function measure(outfits: number, scale: number) {
  const root = new Group(), people = Array.from({ length: 122 }, (_, i) => ({
    x: i - 61, z: i % 2 ? 1 : -1, facing: i % 2 ? 1.57 : -1.57, variant: i % outfits,
  }))
  const crowd = createCrowd(root, 'person.guest', outfits, people.length)
  crowd.draw(people, 0, scale)
  const shadow = shadowPass([root])
  let triangles = 0, calls = 0
  root.traverse(o => {
    if (o instanceof InstancedMesh) {
      triangles += o.count * o.geometry.getAttribute('position').count / 3
      calls++
    }
  })
  const times: number[] = []
  for (let i = 0; i < 41; i++) {
    const start = performance.now()
    for (let j = 0; j < 10; j++) {
      crowd.draw(people, (i * 10 + j) / 60, scale)
      shadow.update()
    }
    if (i >= 10) times.push((performance.now() - start) / 10)
  }
  times.sort((a, b) => a - b)
  const stencil = shadow.mesh.geometry.getAttribute('position').count / 3
  shadow.dispose()
  crowd.dispose()
  return { outfits, scale, triangles, calls, stencil, medianMs: times[15], p90Ms: times[27] }
}
