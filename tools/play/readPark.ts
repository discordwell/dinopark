/** A kept zoo or island read back from its text: a site's squares are typed arrays, which a file has as plain ones. */
const SQUARES: Readonly<Record<string, typeof Uint8Array | typeof Int16Array>> = { kind: Uint8Array, owner: Int16Array, pathParent: Int16Array, laneParent: Int16Array }
export const readPark = <T>(text: string): T => JSON.parse(text, (key, v) => (key in SQUARES && typeof v === 'object' && v !== null ? SQUARES[key]!.from(Object.values(v) as number[]) : v)) as T
