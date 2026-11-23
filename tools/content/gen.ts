import { readFileSync, writeFileSync } from 'node:fs'
import { expand, readLexicon, serialize } from './generate'

const args = process.argv.slice(2)
const flag = args.indexOf('--out')
const out = flag >= 0 ? args.splice(flag, 2)[1] : undefined
const [script] = args
if (!script) {
  console.error('Uso: pnpm content:gen <script.json> [--out ruta.json]')
  process.exit(1)
}
try {
  const json = serialize(expand(JSON.parse(readFileSync(script, 'utf8')), readLexicon()))
  if (out) writeFileSync(out, json)
  else process.stdout.write(json)
} catch (error) {
  console.error(`${script}: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
}
