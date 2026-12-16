import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { mkdirSync, existsSync, readFileSync, mkdtempSync } from 'node:fs'
import { resolve, join } from 'node:path'
mkdirSync(resolve('dist/reuse-qa'), { recursive: true })
const root = mkdtempSync(resolve('dist/reuse-qa/internal-'))
const outfile = join(root, 'pilot.mjs')
await build({
  entryPoints: ['scripts/motion-library/verify-language.ts'],
  platform: 'node',
  format: 'esm',
  bundle: true,
  outfile,
  external: ['electron'],
  banner: {
    js: "import {createRequire as makeRequire} from 'node:module';const require=makeRequire(import.meta.url)",
  },
  define: { 'process.env.CR_INTERNAL_PILOT': '"1"' },
  plugins: [
    {
      name: 'desktop-assets',
      setup(b) {
        b.onResolve(
          { filter: /^(virtual:cutroom-scene3d|gsap.*\?raw)$/ },
          ({ path }) => ({ path, namespace: 'src' }),
        )
        b.onLoad({ filter: /.*/, namespace: 'src' }, ({ path }) => ({
          loader: 'text',
          contents: readFileSync(
            path.startsWith('virtual')
              ? 'desktop/out/main/assets/scene3d-runtime.js'
              : 'desktop/node_modules/gsap/dist/gsap.min.js',
            'utf8',
          ),
        }))
      },
    },
  ],
})
const output = execFileSync(
  'desktop/node_modules/.bin/electron',
  [
    '--user-data-dir=' + root,
    outfile,
    '-ApplePersistenceIgnoreState',
    'YES',
    ...process.argv.slice(2),
  ],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 600000 },
)
console.log(output)
const results = output.split('\n')[0]
if (
  !results ||
  !existsSync(
    join(
      results,
      process.argv.includes('--port-matrix')
        ? 'ordinary.json'
        : process.argv.includes('--captions')
          ? 'captions.json'
          : process.argv.includes('--archive')
            ? 'verified.json'
            : 'precision.json',
    ),
  )
)
  throw Error('Missing completed pilot')
