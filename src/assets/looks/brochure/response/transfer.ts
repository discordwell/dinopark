// A pair of full-size, already composed pictures. Keep each picture still for the
// crossing. Neither the drawing buffer nor the contents of the UI need copying.
export const transferSeconds = 2
export const coolGrade = 'hue-rotate(18deg) saturate(.83) brightness(.98)'

export function ramp(t: number, start: number, end: number) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)))
  return u * u * (3 - 2 * u)
}

export function transferPose(progress: number, back = false) {
  const t = transferSeconds * (back ? 1 - progress : progress)
  const out = ramp(t, 0.3, 0.8)
  const across = ramp(t, 0.8, 1.4)
  const into = ramp(t, 1.4, 2)
  const wide = out - into
  const fuzz = ramp(t, 0, 0.085) - ramp(t, 0.27, 0.63)
  return {
    size: 1 - 0.54 * wide,
    centre: across,
    y: 0,
    defocus: ramp(t, 0.6, 0.99) - ramp(t, 1.22, 1.66),
    glass: ramp(t, 0.3, 0.52) - ramp(t, 1.73, 2),
    fuzz,
    roll: Math.round(41 * t) * 119,
  }
}

type Pose = ReturnType<typeof transferPose>

// Screen centres are 1.18 screens apart. Scale around each centre, then
// displace in viewport units. Keep the left and right sources in reading order.
export function transferPair(left: HTMLElement, right: HTMLElement) {
  const root = document.createElement('div')
  root.style.cssText =
    'position:absolute;inset:0;overflow:hidden;background:#050c15;pointer-events:none;isolation:isolate'
  root.setAttribute('aria-hidden', 'true')
  const frames = [left, right].map((picture, i) => {
    const outer = document.createElement('div')
    const pane = document.createElement('div')
    const noise = document.createElement('div')
    const halo = i ? '#42d3f580' : '#cded6980'
    const wash = document.createElement('div')
    wash.style.cssText = 'position:absolute;inset:0;z-index:2147483646;background:' + (i ? '#23ccef' : '#ffcb46')
    outer.style.cssText = `position:absolute;inset:0;background:#0c1920;
      box-shadow:0 0 0 7px #010a13,0 0 0 11px #334652,0 0 0 32px #192832,0 0 0 35px #48616a,0 0 0 43px #030a11,0 0 150px 28px ${halo}`
    pane.style.cssText = 'position:absolute;inset:0;overflow:hidden;isolation:isolate'
    noise.style.cssText = `position:absolute;inset:0;z-index:2147483647;pointer-events:none;
      background:repeating-linear-gradient(0deg,#01122888 0 1px,transparent 2px 4px),
      linear-gradient(0deg,transparent 18%,#d1fff941 19%,#0c233350 21%,transparent 22% 69%,#efffffb0 70%,transparent 72%)`
    pane.append(picture, wash, noise)
    outer.append(pane)
    root.append(outer)
    return { outer, pane, noise, wash }
  })
  function paint(p: Pose, brightness = 1) {
    frames.forEach(({ outer, pane, noise, wash }, i) => {
      const x = (i - p.centre) * 118 * p.size
      const fizz = i ? 0 : p.fuzz
      outer.style.transform = `translate(${x}%,${p.y}%) scale(${p.size})`
      outer.style.borderRadius = pane.style.borderRadius = 24 * p.glass + 'px'
      outer.style.filter = p.defocus > 0 ? `blur(${p.defocus * 51}px) brightness(${1 - p.defocus * 0.24})` : 'none'
      if (brightness !== 1)
        outer.style.filter = outer.style.filter.replace('none', '') + ' brightness(' + brightness + ')'
      pane.style.filter = fizz > 0 ? `blur(${fizz * 2.4}px) saturate(${1 - 0.54 * fizz})` : 'none'
      wash.style.opacity = String(p.defocus * 0.41)
      noise.style.boxShadow = `inset 0 0 65px 12px #021724`
      noise.style.opacity = String(Math.max(p.glass * 0.47, fizz))
      noise.style.backgroundPosition = `0 ${p.roll}px`
    })
  }
  return { root, paint, seek: (progress: number, back = false) => paint(transferPose(progress, back)) }
}

// Apply once to the parent of the entire picture. Overscan hides the edge
// throughout the kick and rings down with the displacement.
export function pictureShake(seconds: number) {
  if (seconds < 0 || seconds >= 0.6) return 'none'
  const a = (1 - seconds / 0.6) ** 2
  return `translate(${a * 1.25 * Math.sin(seconds * 82)}%,${a * 1.6 * Math.sin(seconds * 66)}%) scale(${1 + 0.035 * a})`
}
