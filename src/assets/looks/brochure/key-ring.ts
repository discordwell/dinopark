// Pixel centres throughout. Share the folded paper's ink, thick downstroke,
// ivory face and dropped lower edge. No browser font metrics on the plate.
export function keyRing(c: CanvasRenderingContext2D, x: number, y: number, key: 'E' | 'M', share: number) {
  const dark = '#0a191f',
    chalk = '#fff5d5'
  c.save()
  c.translate(Math.round(x), Math.round(y))
  for (let v = -14; v <= 14; v++)
    for (let u = -14; u <= 14; u++) {
      const r = Math.hypot(u, v)
      if (r < 9.8 || r > 14.5) continue
      const turn = (Math.atan2(u, -v) / (2 * Math.PI) + 1) % 1
      c.fillStyle = r < 11 || r > 13.5 ? dark : turn < share ? '#ffbe44' : '#697f81'
      c.fillRect(u, v, 1, 1)
    }
  c.fillStyle = dark
  c.fillRect(-8, -8, 17, 17)
  c.fillStyle = '#ab8658'
  c.fillRect(-7, -7, 15, 14)
  c.fillStyle = chalk
  c.fillRect(-7, -7, 15, 12)
  c.fillStyle = dark
  c.fillRect(-4, -5, 2, 8)
  if (key === 'E') {
    for (const i of [-5, -2, 1]) c.fillRect(-2, i, i === -2 ? 5 : 6, 2)
  } else {
    c.fillRect(3, -5, 2, 8)
    c.fillRect(-2, -4, 2, 3)
    c.fillRect(1, -4, 2, 3)
    c.fillRect(-1, -2, 3, 2)
  }
  c.restore()
}
