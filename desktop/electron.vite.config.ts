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
    build: {
      outDir: 'out/main',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/zod/')) return 'validation'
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
    plugins: [vue(), csp],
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
            if (
              id.includes('/node_modules/zod/') ||
              /\/editing\/(motion-schema|camera-schema|motion-intensity|types)\.ts$/.test(id)
            ) return 'edit-validation'
          },
          onlyExplicitManualChunks: true,
        },
      },
    },
  },
})
