/** Names on the island's map that stand in nobody's way (day-7, D388: "The town road" lay over the card "Heather begins here"). No page in it. */
export interface Box { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }

/** Pixels a name goes down, or up where that is less, to lie over none of these and `gap` clear of them; none where it lies free. */
export function clearOf(label: Box, others: readonly Box[], gap = 4): number {
  const beside = others.filter((o) => o.left - gap < label.right && o.right + gap > label.left)
  const free = (by: number): boolean => beside.every((o) => label.bottom + by <= o.top - gap + 1e-6 || label.top + by >= o.bottom + gap - 1e-6)
  if (beside.every((o) => label.bottom <= o.top || label.top >= o.bottom)) return 0
  return beside.flatMap((o) => [o.bottom + gap - label.top, o.top - gap - label.bottom]).filter(free).sort((a, b) => Math.abs(a) - Math.abs(b) || b - a)[0] ?? 0
}
/** The same for several names at once: how far each goes, so that it lies over none of `fixed` and over none of the names before it. */
export function setApart(names: readonly Box[], fixed: readonly Box[]): number[] {
  const stand = [...fixed]
  return names.map((n) => { const by = clearOf(n, stand); stand.push({ ...n, top: n.top + by, bottom: n.bottom + by }); return by })
}
