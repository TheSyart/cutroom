#!/usr/bin/env node
/**
 * Builds publish-ready Marketplace plugin bundles for:
 *   - dist/marketplace/antigravity/
 *   - dist/marketplace/claude-code/
 *   - dist/marketplace/codex/
 *
 * Usage:
 *   node scripts/build-marketplace-plugins.mjs [--verify]
 */
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '..')
const COMPILER_DIST = join(
  REPO_ROOT,
  'packages',
  'core',
  'dist',
  'bridge',
  'external-plugin-compiler.js',
)
const OUT_ROOT = join(REPO_ROOT, 'dist', 'marketplace')
const VERIFY = process.argv.includes('--verify')

// A previous dist can silently omit new roles or ship an older review protocol.
if (VERIFY || !existsSync(COMPILER_DIST)) {
  execFileSync('npm', ['run', 'build', '--workspace', '@emperor/core'], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  })
}

const { compileExternalPluginBundle } = await import(
  pathToFileURL(COMPILER_DIST).href
)

const TARGETS = [
  {
    target: 'antigravity',
    dir: 'antigravity',
    required: [
      'plugin.json',
      'mcp_config.json',
      'assets/logo.svg',
      'rules/AGENTS.md',
    ],
  },
  {
    target: 'claude_code',
    dir: 'claude-code',
    required: [
      '.claude-plugin/plugin.json',
      '.claude-plugin/marketplace.json',
      '.mcp.json',
      'assets/logo.svg',
    ],
  },
  {
    target: 'codex',
    dir: 'codex',
    required: ['plugin.json', 'mcp.toml', 'assets/logo.svg'],
  },
]

rmSync(OUT_ROOT, { recursive: true, force: true })
mkdirSync(OUT_ROOT, { recursive: true })

const summary = []
for (const entry of TARGETS) {
  const compiled = compileExternalPluginBundle({
    target: entry.target,
    mode: 'marketplace',
    skillsSourceDir: join(REPO_ROOT, 'skills'),
  })
  const outDir = join(OUT_ROOT, entry.dir)
  for (const file of compiled.files) {
    const full = join(outDir, file.relativePath)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, file.content, 'utf8')
  }
  summary.push({
    target: entry.dir,
    version: compiled.version,
    skillsCount: compiled.skillNames.length,
    filesCount: compiled.files.length,
    skillsSha256: compiled.skillsSha256,
  })
}

if (VERIFY) {
  const forbiddenPatterns = [
    /\/Users\/[^\s"'`]+/,
    /\/home\/[^\s"'`]+/,
    /[A-Z]:\\Users\\[^\s"'`]+/i,
  ]
  for (const entry of TARGETS) {
    const outDir = join(OUT_ROOT, entry.dir)
    for (const req of entry.required) {
      const full = join(outDir, req)
      if (!existsSync(full)) {
        throw new Error(`Missing required file in ${entry.dir}: ${req}`)
      }
      if (req.endsWith('.json')) {
        JSON.parse(readFileSync(full, 'utf8'))
      }
    }
    const skillsRoot = join(outDir, 'skills')
    const skillDirs = readdirSync(skillsRoot).filter((d) =>
      statSync(join(skillsRoot, d)).isDirectory(),
    )
    const expected = Object.keys(
      JSON.parse(
        readFileSync(join(REPO_ROOT, 'skills/display.zh-CN.json'), 'utf8'),
      ),
    )
      .map((name) => 'cutroom-' + name)
      .sort()
    if (JSON.stringify(skillDirs.sort()) !== JSON.stringify(expected)) {
      throw new Error(`Expected ${expected} in ${entry.dir}, got ${skillDirs}`)
    }
    for (const sd of skillDirs) {
      if (!sd.startsWith('cutroom-')) {
        throw new Error(`Skill directory missing cutroom- prefix: ${sd}`)
      }
      if (!existsSync(join(skillsRoot, sd, 'SKILL.md'))) {
        throw new Error(`Missing SKILL.md in ${entry.dir}/skills/${sd}`)
      }
    }
    // Check zero machine-local paths across all generated files
    const walkCheck = (dir) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name)
        const st = statSync(full)
        if (st.isDirectory()) {
          walkCheck(full)
        } else if (st.isFile()) {
          const text = readFileSync(full, 'utf8')
          for (const pat of forbiddenPatterns) {
            if (pat.test(text)) {
              throw new Error(
                `Forbidden machine-local path matched ${pat} in ${full}`,
              )
            }
          }
        }
      }
    }
    walkCheck(outDir)
  }
}

console.log(
  JSON.stringify({ ok: true, verified: VERIFY, bundles: summary }, null, 2),
)
