/** What a year in a pocket and on a desk did to the sheet (hands/a.ts): fibres, folds, a thumbed edge, a cup's ring. None of it costs a letter. */
import { scatter } from '../../sheet.ts'
import type { Ctx } from './ink.ts'

export interface Folds {
  readonly across: readonly number[]
  readonly down: readonly number[]
}

export function wear(ctx: Ctx, width: number, height: number, folds: Folds, cup: { readonly x: number; readonly y: number; readonly r: number }): void {
  const next = scatter(1993)
  ctx.save()
  // The paper's own tooth: short fibres, darker and lighter.
  for (const [n, ink, mode] of [[5200, 'rgba(96,70,30,.10)', 'multiply'], [3600, 'rgba(255,252,240,.20)', 'source-over']] as const) {
    ctx.globalCompositeOperation = mode
    ctx.strokeStyle = ink
    ctx.lineWidth = 0.32
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const [x, y, a, l] = [next() * width, next() * height, next() * Math.PI, 0.8 + next() * 2.6]
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
    }
    ctx.stroke()
  }
  // Yellowed toward its edges.
  ctx.globalCompositeOperation = 'multiply'
  const aged = ctx.createRadialGradient(width / 2, height / 2, height * 0.45, width / 2, height / 2, width * 0.62)
  aged.addColorStop(0, 'rgba(255,255,255,0)')
  aged.addColorStop(1, 'rgba(226,190,128,.55)')
  ctx.fillStyle = aged
  ctx.fillRect(0, 0, width, height)
  // The cup: a ring gone round twice, broken where it was lifted.
  ctx.lineCap = 'round'
  for (let turn = 0; turn < 3; turn++)
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2
      const strength = 0.10 + 0.13 * Math.max(0, Math.sin(a * 1.5 + turn)) * next()
      ctx.beginPath()
      ctx.arc(cup.x + turn * 0.7, cup.y - turn * 0.5, cup.r + (turn - 1) * 1.1 + (next() - 0.5) * 0.5, a, a + 0.09)
      ctx.strokeStyle = `rgba(122,74,28,${strength.toFixed(3)})`
      ctx.lineWidth = 0.8 + next() * 1.3
      ctx.stroke()
    }
  for (const [dx, dy, r] of [[-1.35, 0.9, 1.6], [-1.5, 1.05, 0.9], [1.3, -0.95, 1.2]] as const) {
    ctx.beginPath()
    ctx.arc(cup.x + dx * cup.r, cup.y + dy * cup.r, r, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(122,74,28,.2)'
    ctx.fill()
  }
  // The folds: ink rubbed pale along each, a hair of dirt beside it, worn through where two cross.
  for (const [at, upright] of [...folds.across.map((x) => [x, true] as const), ...folds.down.map((y) => [y, false] as const)]) {
    const long = upright ? height : width
    for (let d = 0; d < long; d += 3) {
      const worn = 0.14 + next() * 0.26
      const [x, y] = upright ? [at + (next() - 0.5) * 0.35, d] : [d, at + (next() - 0.5) * 0.35]
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = `rgba(250,241,214,${worn.toFixed(3)})`
      ctx.fillRect(x - (upright ? 0.4 : 0), y - (upright ? 0 : 0.4), upright ? 0.8 : 3.1, upright ? 3.1 : 0.8)
      ctx.globalCompositeOperation = 'multiply'
      ctx.fillStyle = 'rgba(110,84,44,.16)'
      ctx.fillRect(x + (upright ? 0.5 : 0), y + (upright ? 0 : 0.5), upright ? 0.5 : 3.1, upright ? 3.1 : 0.5)
    }
  }
  ctx.globalCompositeOperation = 'source-over'
  for (const x of folds.across)
    for (const y of folds.down)
      for (let i = 0; i < 9; i++) {
        ctx.beginPath()
        ctx.arc(x + (next() - 0.5) * 4, y + (next() - 0.5) * 4, 0.4 + next() * 0.9, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(250,241,214,.5)'
        ctx.fill()
      }
  ctx.restore()
}
