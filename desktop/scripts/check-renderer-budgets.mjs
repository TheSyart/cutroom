#!/usr/bin/env node

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const desktopRoot = resolve(scriptDir, '..')
const args = parseArguments(process.argv.slice(2))
const outDir = resolve(args.outDir ?? join(desktopRoot, 'out'))
const configPath = resolve(
  args.config ?? join(scriptDir, 'renderer-budgets.json'),
)

try {
  const config = readConfig(configPath)
  const { metrics, artifacts } = collectMetrics(outDir)
  const violations = Object.entries(config.limits).flatMap(
    ([metric, limit]) => {
      const actual = metrics[metric]
      return actual > limit ? [`${metric}: ${actual} > ${limit}`] : []
    },
  )
  const deltas = Object.fromEntries(
    Object.entries(metrics).map(([metric, actual]) => [
      metric,
      actual - config.baseline[metric],
    ]),
  )

  process.stdout.write(
    `${JSON.stringify(
      {
        outDir,
        metrics,
        artifacts,
        baseline: config.baseline,
        limits: config.limits,
        deltas,
      },
      null,
      2,
    )}\n`,
  )

  if (violations.length > 0) {
    process.stderr.write(
      `Desktop bundle budget exceeded:\n${violations
        .map((violation) => `- ${violation}`)
        .join('\n')}\n`,
    )
    process.exitCode = 1
  }
} catch (cause) {
  process.stderr.write(
    `Desktop bundle budget check failed: ${messageOf(cause)}\n`,
  )
  process.exitCode = 1
}

function collectMetrics(root) {
  const rendererDir = join(root, 'renderer')
  const assetsDir = join(rendererDir, 'assets')
  const html = readFileSync(join(rendererDir, 'index.html'), 'utf8')
  const initialScripts = referencedAssets(html, 'script', 'src', '.js')
  const globalStyles = referencedAssets(html, 'link', 'href', '.css')
  const assetNames = readdirSync(assetsDir)
  function componentChunk(component) {
    const matches = assetNames.filter(
      (name) => name.startsWith(component + '-') && name.endsWith('.js'),
    )
    if (matches.length !== 1)
      throw new Error(
        `expected one ${component} JavaScript chunk, found ${matches.length}`,
      )
    return 'renderer/assets/' + matches[0]
  }

  if (assetNames.some((name) => /^FilmStructureTree-.+\.js$/.test(name)))
    throw new Error(
      'FilmStructureTree now has a separate chunk; update its EditorPage budget ownership',
    )
  const imageAssets = assetNames.filter((name) =>
    ['.avif', '.gif', '.jpeg', '.jpg', '.png', '.webp'].includes(
      extname(name).toLowerCase(),
    ),
  )

  if (initialScripts.length === 0)
    throw new Error('renderer index.html has no initial JavaScript entry')
  if (globalStyles.length === 0)
    throw new Error('renderer index.html has no global stylesheet')
  if (imageAssets.length === 0)
    throw new Error('renderer assets contain no image assets')

  const artifacts = {}
  const metrics = {}
  function measure(metric, paths, largestOnly = false) {
    let files = [...new Set(paths)].map((path) => ({
      path,
      bytes: fileSize(join(root, path)),
    }))
    if (largestOnly)
      files = [
        files.reduce((largest, file) =>
          file.bytes > largest.bytes ? file : largest,
        ),
      ]
    artifacts[metric] = files
    metrics[metric] = files.reduce((sum, file) => sum + file.bytes, 0)
  }
  measure('mainJsBytes', ['main/index.js'])
  measure(
    'initialJsBytes',
    initialScripts.map((name) => 'renderer/' + name),
  )
  measure('editorPageJsBytes', [componentChunk('EditorPage')])
  measure('editorAgentDockJsBytes', [componentChunk('EditorAgentDock')])
  measure(
    'globalCssBytes',
    globalStyles.map((name) => 'renderer/' + name),
  )
  measure(
    'largestImageBytes',
    imageAssets.map((name) => 'renderer/assets/' + name),
    true,
  )
  return { artifacts, metrics }
}

function referencedAssets(html, tagName, attribute, extension) {
  const tagPattern = new RegExp(`<${tagName}\\b[^>]*>`, 'gi')
  const attributePattern = new RegExp(`\\b${attribute}=["']([^"']+)["']`, 'i')
  return [...html.matchAll(tagPattern)]
    .map((match) => attributePattern.exec(match[0])?.[1] ?? '')
    .filter((path) => path.endsWith(extension))
    .map((path) => path.replace(/^\.\//, ''))
}

function readConfig(path) {
  const parsed = JSON.parse(readFileSync(path, 'utf8'))
  if (parsed?.schemaVersion !== 2)
    throw new Error(`unsupported budget schema in ${path}`)
  const metricNames = [
    'mainJsBytes',
    'initialJsBytes',
    'editorPageJsBytes',
    'editorAgentDockJsBytes',
    'globalCssBytes',
    'largestImageBytes',
  ]
  for (const group of ['baseline', 'limits']) {
    for (const metric of metricNames) {
      if (!Number.isSafeInteger(parsed?.[group]?.[metric]))
        throw new Error(`invalid ${group}.${metric} in ${path}`)
    }
  }
  return parsed
}

function parseArguments(argv) {
  const parsed = {}
  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index]
    if (current === '--out-dir') parsed.outDir = requiredValue(argv, ++index)
    else if (current === '--config')
      parsed.config = requiredValue(argv, ++index)
    else throw new Error(`unknown argument: ${current}`)
  }
  return parsed
}

function requiredValue(argv, index) {
  const value = argv[index]
  if (!value) throw new Error('missing command argument value')
  return value
}

function fileSize(path) {
  return statSync(path).size
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}
