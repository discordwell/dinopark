// The night's spoken lines as JSON, for tools/voice/make.py: node tools/voice/lines.ts > lines.json
import { LINES } from '../../src/core/data/speech.ts'

process.stdout.write(JSON.stringify(Object.entries(LINES).map(([id, l]) => ({ id, by: l.by, text: l.text })), null, 1) + '\n')
