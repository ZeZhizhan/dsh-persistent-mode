import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = (file) => readFileSync(new URL(file, root), 'utf8').replaceAll('\r\n', '\n')
const { name } = JSON.parse(read('package.json'))
const source = read('src/ui.js')
const pattern = /^export default /gm
if (source.match(pattern)?.length !== 1) throw new Error('Expected one default export in src/ui.js')
const output = [
  '// Generated from src/ui.js by npm run build. Commit this file for direct installation.',
  `window.__ModuleLoader__.load({id:${JSON.stringify(name)},factory(require){`,
  read('src/prices.js').replace(/^export /gm, ''),
  source.replace(pattern, 'return ').trimEnd(),
  '}})',
  '',
].join('\n')
if (process.argv.includes('--check')) {
  if (read('client.js') !== output) throw new Error('client.js is stale. Run npm run build.')
} else {
  writeFileSync(new URL('client.js', root), output)
}
