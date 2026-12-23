import { build } from 'esbuild'
import fs from 'node:fs'
import { catalog } from '../src/catalog.js'
const data = catalog(fs.readFileSync('PROJECT_PROMPT.md', 'utf8'))
const opts = {
  bundle: true,
  minify: true,
  charset: 'utf8',
  target: 'es2022',
  platform: 'browser',
  legalComments: 'inline',
}
const js = (
  await build({
    ...opts,
    alias: {
      'node:zlib': './tools/unsupported.js',
      'node:fs': './tools/unsupported.js',
      'node:crypto': './tools/unsupported.js',
    },
    entryPoints: ['src/worker.js'],
    write: false,
  })
).outputFiles[0].text
await build({
  ...opts,
  banner: {
    js:
      '/*! sql.js\n' +
      fs.readFileSync('node_modules/sql.js/LICENSE', 'utf8') +
      '\n yaml\n' +
      fs.readFileSync('node_modules/yaml/LICENSE', 'utf8') +
      '\n lz-string\n' +
      fs.readFileSync('node_modules/lz-string/LICENSE', 'utf8') +
      '\n*/',
  },
  entryPoints: ['src/main.js'],
  outfile: 'dist/app.js',
  define: { CATALOG: JSON.stringify(data), WORKER_SOURCE: JSON.stringify(js) },
})
for (const p of ['index.html', 'style.css']) fs.copyFileSync('src/' + p, 'dist/' + p)
for (const [src, dest] of [
  ['pretendard/dist/web/variable/woff2/PretendardVariable', 'sans'],
  ['@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal', 'mono'],
])
  fs.copyFileSync('node_modules/' + src + '.woff2', 'dist/' + dest + '.woff2')
for (const [name, file] of [
  ['pretendard', 'dist/LICENSE.txt'],
  ['@fontsource-variable/jetbrains-mono', 'LICENSE'],
  ['just-bash', 'LICENSE'],
]) {
  fs.copyFileSync('node_modules/' + name + '/' + file, 'dist/' + name.split('/').at(-1) + '-LICENSE.txt')
}
console.log('Built ' + data.list.length + ' labs in dist/')
