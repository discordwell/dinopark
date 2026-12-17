/** Thrown by every stub of the contract. Tests that reach one are expected failures (src/testing/pending.ts). */
export class NotImplemented extends Error {
  readonly what: string
  constructor(what: string) {
    super(`not implemented: ${what}`)
    this.name = 'NotImplemented'
    this.what = what
  }
}

/** The body of a stub: `return todo('rate')`. */
export function todo(what: string): never {
  throw new NotImplemented(what)
}

export const isNotImplemented = (error: unknown): error is NotImplemented =>
  error instanceof NotImplemented || (error instanceof Error && error.name === 'NotImplemented')
