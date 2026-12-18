import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'
import type { Plugin } from 'vite'

// Read the original cuts in memory. No checkout or source file changes.
export const control: Plugin = {
  name: 'control-cuts',
  enforce: 'pre',
  load(id) {
    const name = relative(process.cwd(), id)
    if (
      !/^src\/assets\/looks\/brochure\/(habitat|press|lettering|assets\/(animal\.[a-z]+|gate\.pen|platform\.deck|ground\.exhibit))\.ts$/.test(
        name,
      )
    )
      return
    return execFileSync('git', ['show', 'ccb797ba:' + name], { encoding: 'utf8' })
  },
}
