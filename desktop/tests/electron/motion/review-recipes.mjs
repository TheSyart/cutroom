// From the repository root: node desktop/tests/electron/motion/review-recipes.mjs [chapter-name]
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import electron from 'electron'

const local = (relative) => fileURLToPath(new URL(relative, import.meta.url))
const temp = mkdtempSync(join(tmpdir(), 'cutroom-recipes-'))
try {
  const main = join(temp, 'review.cjs')
  await build({
    entryPoints: [local('review-recipes.ts')],
    outfile: main,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    external: ['electron'],
    // The painter's only runtime import from the large core API barrel is the
    // actual motion schema. Keep unrelated provider / host code out of the QA process.
    alias: {
      '@emperor/core/api': local(
        '../../../../packages/core/src/editing/motion-schema.ts',
      ),
    },
    plugins: [
      {
        name: 'vite-raw-source',
        setup(builder) {
          builder.onResolve({ filter: /\?raw$/ }, (args) => ({
            path: createRequire(args.importer).resolve(args.path.slice(0, -4)),
            namespace: 'raw',
          }))
          builder.onLoad({ filter: /.*/, namespace: 'raw' }, (args) => ({
            contents: readFileSync(args.path, 'utf8'),
            loader: 'text',
          }))
        },
      },
    ],
  })
  const env = { ...process.env }
  delete env.ELECTRON_RUN_AS_NODE
  const run = spawnSync(
    electron,
    [main, local('../../../..'), temp, ...process.argv.slice(2)],
    { stdio: 'inherit', env },
  )
  if (run.error) throw run.error
  if (run.status === 0 && !existsSync(join(temp, 'completed')))
    throw new Error(
      'Recipe review stopped before completing the requested chapters',
    )
  process.exitCode = run.status ?? 1
} finally {
  rmSync(temp, { recursive: true, force: true })
}
