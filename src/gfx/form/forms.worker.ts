/** Simpler forms of what stands far off, and wide cuts laid by fields, off the page's own thread. */
import { make, type FormAnswer, type FormAsk } from './make.ts'

const thread = self as unknown as { onmessage: ((e: MessageEvent<FormAsk>) => void) | null; postMessage(answer: FormAnswer, hands: Transferable[]): void }
thread.onmessage = ({ data }) => {
  const { id, lists: { position, normal, paint, uv }, fields } = make(data)
  thread.postMessage({ id, lists: { position, normal, paint, uv }, fields }, [position.buffer, normal.buffer, paint.buffer, uv.buffer])
}
