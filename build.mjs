import { build } from 'esbuild'
import { resolve } from 'node:path'
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { layout } from './layout.mjs'

if (process.argv.includes('--compile')) {
  const local = resolve('.tools/toolchain/bin/blood')
  const blood = process.env.BLOOD_BIN || (existsSync(local) ? local : 'blood')
  if (existsSync('.tools/wasm-ld')) process.env.BLOOD_WASM_LD ??= resolve('.tools/wasm-ld')
  for (const command of ['check', 'lint'])
    execFileSync(blood, [command], { cwd: 'arena', stdio: 'inherit' })
  execFileSync(
    blood,
    ['build', '--emit', 'cdylib', '--target', 'wasm32', 'arena.step', '-o', '../assets/arena.wasm'],
    { cwd: 'arena', stdio: 'inherit' },
  )
}
const read = (f) => readFileSync(f, 'utf8')
const result = await build({
  entryPoints: ['src/game.js'],
  bundle: true,
  write: false,
  target: 'es2020',
  minify: true,
  loader: {
    '.glb': 'binary',
    '.wasm': 'binary',
    '.webp': 'dataurl',
    '.png': 'dataurl',
    '.woff2': 'dataurl',
  },
  define: { STATE_OFFSETS: JSON.stringify(layout) },
  legalComments: 'inline',
})
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html = read('src/menu.html')
  .replace('/*STYLE*/', () => read('src/style.css'))
  .replace('/*GAME*/', () => js)
const notices = readdirSync('licenses')
  .sort()
  .map((file) => read('licenses/' + file))
  .join('\n')
writeFileSync('index.html', html + '\n<!-- Bundled software and font notices\n' + notices + '\n-->\n')
