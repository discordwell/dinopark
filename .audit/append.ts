// puts a text file at the end of another: node .audit/append.ts FROM TO
import { appendFileSync, readFileSync } from 'node:fs'
appendFileSync(process.argv[3]!, readFileSync(process.argv[2]!, 'utf8'))
