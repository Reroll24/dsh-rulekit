import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))

const build = await rolldown({
  cwd: root,
  input: join(root, 'src/client/index.tsx'),
  platform: 'browser',
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
  tsconfig: join(root, 'tsconfig.client.json'),
})

let output
try {
  const result = await build.generate({
    format: 'cjs',
    exports: 'named',
  })
  output = result.output.find((item) => item.type === 'chunk')
} finally {
  await build.close()
}

if (!output || output.type !== 'chunk') throw new Error('client bundle did not emit a chunk')

const wrapped = [
  `window.__ModuleLoader__.load({id:${JSON.stringify(manifest.name)},factory:require=>{`,
  'var module={exports:{}};var exports=module.exports;',
  output.code,
  'return module.exports;}});',
  '',
].join('\n')

const outFile = join(root, 'lib/client.js')
await mkdir(dirname(outFile), { recursive: true })
await writeFile(outFile, wrapped, 'utf8')
console.log(`built lib/client.js (${Buffer.byteLength(wrapped)} bytes)`)
