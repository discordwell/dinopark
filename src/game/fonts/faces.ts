/** The typefaces of the page by day and of the printed maps: open licences (OFL, beside them), Latin letters only (notes/design/round-12/paper-map.md). */
const url = (file: string): string => new URL(`./${file}.woff2`, import.meta.url).href
export const FONT = { url }
