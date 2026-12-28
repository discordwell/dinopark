/** How many times life size what stands alone in a garden is drawn, for a view `half` metres half-high: beside guests and animals that grow with the view a statue at life size was a speck. */
export const afar = (half: number): number => Math.min(1.75, Math.max(1, 1 + (half - 60) / 150))
