/** The typefaces the printed maps are set in: open licences (OFL, beside them), Latin letters only (docs/design/round-12/paper-map.md). */
const url = (file: string): string => new URL(`./${file}.woff2`, import.meta.url).href
export const FONT = { url }
