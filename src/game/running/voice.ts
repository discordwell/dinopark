/**
 * What the assistant says in passing (R328): each line keeps its reason, which is asked again at every frame it is up. When the
 * reason goes the line goes; when what is so has changed the line says what is so now (zoo-3: "Next to try the fence: Clover",
 * and it still said Clover after Clover had its wire).
 */
export interface VoiceScreen {
  react(text: string, seconds: number): void
  /** The words of the reaction now up, or null. */
  reacting(): string | null
}
export interface Voice {
  /** Says it for so many seconds; as a function, for as long as it answers. */
  say(line: string | (() => string | null), seconds: number): void
  frame(seconds: number): void
}

export function createVoice(screen: VoiceScreen): Voice {
  let up: { readonly line: () => string | null; left: number; shown: string } | null = null
  return {
    say(line, seconds) {
      const of = typeof line === 'string' ? () => line : line, text = of()
      if (text === null) return
      up = { line: of, left: seconds, shown: text }
      screen.react(text, seconds)
    },
    frame(seconds) {
      if (!up) return
      up.left -= seconds
      // Somebody else's word has taken its place, or its time is up.
      if (up.left <= 0 || screen.reacting() !== up.shown) { up = null; return }
      const now = up.line()
      if (now === up.shown) return
      screen.react(now ?? '', now === null ? 0 : up.left)
      if (now === null) up = null
      else up.shown = now
    },
  }
}
