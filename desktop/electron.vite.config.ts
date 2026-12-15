import { recipePlugin } from './recipe-plugin'
import { scene3dBundlePlugin } from './src/main/scene3d-bundle-plugin'
import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import vue from '@vitejs/plugin-vue'
import { rendererCspPlugin } from './src/shared/vite-csp-plugin'

const repoRoot = resolve(__dirname, '..')
// SEC-05: the production CSP in the build, the dev policy (HMR) in the dev
// server; EMPEROR_CSP_REPORT_ONLY=1 only reports violations.
const csp = rendererCspPlugin({
  reportOnly: process.env.EMPEROR_CSP_REPORT_ONLY === '1',
  reportFile:
    process.env.EMPEROR_CSP_REPORT_FILE ??
    resolve(__dirname, 'out-e2e', 'csp-reports.jsonl'),
})

export default defineConfig({
  main: {
    plugins: [recipePlugin(__dirname), scene3dBundlePlugin(__dirname)],
    build: {
      outDir: 'out/main',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.endsWith('/editing/reuse/catalog.json'))
              return 'reuse-catalog'
            if (id.includes('/node_modules/zod/')) return 'validation'
            // Keep shared project schemas and the mutation context below the
            // director layer. Motion authoring imports both at runtime.
            if (
              id.endsWith('/packages/core/src/editing/production/schema.ts') ||
              id.endsWith('/packages/core/src/editing/mcp-operation.ts') ||
              id.endsWith('/packages/core/src/llm/error.ts')
            )
              return 'motion'
            if (
              id.includes('/packages/core/src/editing/production/') ||
              id.includes('/packages/core/src/editing/review/')
            )
              return 'director'
            // Heavy parser/watch libraries stay in cacheable vendor chunks so
            // the main entry is not one multi-megabyte file.
            if (id.includes('/node_modules/yaml/')) return 'yaml'
            if (
              id.includes('/node_modules/parse5/') ||
              id.includes('/node_modules/entities/')
            )
              return 'html'
            if (id.includes('/node_modules/acorn/')) return 'acorn'
            if (
              id.includes('/node_modules/chokidar/') ||
              id.includes('/node_modules/readdirp/')
            )
              return 'watch'
            if (id.includes('/node_modules/eventsource-parser/')) return 'sse'
            if (id.includes('/node_modules/@earendil-works/')) return 'pi-ai'
            if (
              id.includes('/packages/core/src/editing/motion-') ||
              id.includes('/packages/core/src/editing/errors.ts')
            )
              return 'motion'
          },
        },
      },
    },
  },
  preload: {
    build: {
      outDir: 'out/preload',
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/preload/index.ts'),
          recovery: resolve(__dirname, 'src/preload/recovery.ts'),
        },
        output: {
          format: 'cjs',
          entryFileNames: '[name].cjs',
          chunkFileNames: '[name]-[hash].cjs',
        },
      },
    },
  },
  renderer: {
    root: 'src/renderer',
    base: './',
    plugins: [recipePlugin(__dirname), vue(), csp],
    resolve: {
      alias: { '@renderer': resolve(__dirname, 'src/renderer/src') },
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      // Allow importing the shared repo-root assets/ directory from the renderer.
      fs: { allow: [repoRoot] },
    },
    build: {
      outDir: 'out/renderer',
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/renderer/index.html') },
        output: {
          // Project command validation is only needed when a write must be
          // replayed. Keep its schemas with that lazy path during bundling.
          manualChunks(id) {
            if (id.endsWith('/editing/motionStyleCatalog.ts'))
              return 'motion-style-catalog'
            if (
              id.includes('/node_modules/zod/') ||
              id.endsWith('/renderer/src/csp-zod.ts') ||
              id.endsWith('/editing/production/schema.ts') ||
              /\/editing\/(motion-schema|motion-constants|motion-event-clock|motion-part-animation|motion-3d-schema|canvas-size|reference-plan|narration-binding(?:s|-schema)|audio-gain(?:-schema)?|caption-highlight|camera-schema|shot-direction|types)\.ts$/.test(
                id,
              )
            )
              return 'edit-validation'
          },
          onlyExplicitManualChunks: true,
        },
      },
    },
  },
})
