import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import type { AssetDef } from '../contract/assets.ts'
import { canvasTexture, disposeTree } from './kit/materials.ts'

const SIZE = 0.8

/** A stand-in asset so the asset pipeline has something to show. */
export const demoCrate: AssetDef = {
  name: 'demo.crate',
  size: [SIZE, SIZE, SIZE],
  make() {
    const planks = new MeshStandardMaterial({ map: plankTexture(false), roughness: 0.85 })
    const front = new MeshStandardMaterial({ map: plankTexture(true), roughness: 0.85 })
    const rimMaterial = new MeshStandardMaterial({ color: 0x5b3a1e, roughness: 0.9 })

    const body = new Group()
    // BoxGeometry face order is +X, -X, +Y, -Y, +Z, -Z, so the stencilled face is the front.
    const box = new Mesh(new BoxGeometry(0.76, 0.76, 0.76), [planks, planks, planks, planks, front, planks])
    box.position.y = SIZE / 2
    body.add(box)
    for (const y of [0.05, SIZE - 0.05]) {
      const rim = new Mesh(new BoxGeometry(SIZE, 0.1, SIZE), rimMaterial)
      rim.position.y = y
      body.add(rim)
    }
    const root = new Group()
    root.add(body)

    return {
      root,
      clips: ['idle'],
      clipLength: (clip) => clip === 'idle' ? 2 : 0,
      setPose(clip, t) {
        // idle: a hop every second and a sway every two seconds, at rest when t is a whole number of seconds.
        const s = clip === 'idle' ? t : 0
        body.position.y = 0.06 * Math.sin(Math.PI * s) ** 2
        body.rotation.y = 0.35 * Math.sin(Math.PI * s)
      },
      dispose: () => disposeTree(root),
    }
  },
}

function plankTexture(stencil: boolean) {
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#b07d48'
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = 'rgba(90, 55, 25, 0.35)'
    ctx.lineWidth = 2
    for (let y = 6; y < 256; y += 11) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(85, y + 4, 170, y - 4, 256, y + (y % 3))
      ctx.stroke()
    }
    ctx.fillStyle = '#5b3a1e'
    for (let y = 0; y <= 256; y += 64) ctx.fillRect(0, y - 3, 256, 6)
    if (stencil) {
      ctx.fillStyle = '#b3261e'
      ctx.font = 'bold 40px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('DINOPARK', 128, 128)
    }
  })
}
