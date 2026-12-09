import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { markdown } from '../../tests/electron/motion/recipes'
import {
  maxFlashPairs,
  regionBrightness,
} from '../../tests/electron/motion/recipe-metrics'

const skill = fileURLToPath(
  new URL('../../../skills/motion-director/', import.meta.url),
)

const CRAFT_REFERENCES = [
  'craft-3d-and-logos.md',
  'craft-progressive-ui.md',
  'sandbox-runtime-contract.md',
  'motion-patterns-1080p.md',
  'styles/style-index.md',
  'styles/industrial-hardware.md',
  'styles/editorial-ink-paper.md',
  'styles/live-ui-product.md',
  'styles/data-telemetry.md',
  'styles/kinetic-typography.md',
  'styles/tactile-collage-material.md',
  'styles/mechanical-3d-objects.md',
  'styles/presenter-and-narrative.md',
] as const

it('ships all motion-director craft manuals, 8 native style families, and 16 1080p motion patterns', () => {
  for (const name of CRAFT_REFERENCES) {
    const file = join(skill, 'references', name)
    expect(existsSync(file), file).toBe(true)
    const text = readFileSync(file, 'utf8')
    expect(text.trim().length).toBeGreaterThan(200)
    expect(text).not.toContain('lemo-opuscar')
  }
  const patterns = readFileSync(
    join(skill, 'references', 'motion-patterns-1080p.md'),
    'utf8',
  )
  expect(patterns).toContain('1920')
  expect(patterns).toContain('1080')
})

it('reaches every style family and craft manual from SKILL.md and resolves every local link', () => {
  const queue = [join(skill, 'SKILL.md')]
  const visited = new Set<string>()
  for (let i = 0; i < queue.length; i++) {
    const file = queue[i]
    if (visited.has(file)) continue
    visited.add(file)
    const tokens = markdown.parse(readFileSync(file, 'utf8'), {})
    for (const token of tokens.flatMap((t) => t.children ?? [])) {
      if (token.type !== 'link_open') continue
      const href = token.attrGet('href')!
      if (/^(?:[a-z]+:|\/\/)/i.test(href)) continue
      const [path, fragment] = href.split('#').map(decodeURIComponent)
      const target = path ? resolve(dirname(file), path) : file
      expect(existsSync(target), file + ' → ' + href).toBe(true)
      if (!target.endsWith('.md') || !statSync(target).isFile()) continue
      if (fragment) {
        const source = readFileSync(target, 'utf8')
        const blocks = markdown.parse(source, {})
        const ids = blocks.flatMap((t, index) => {
          if (t.type === 'heading_open')
            return [
              blocks[index + 1].content
                .toLowerCase()
                .replace(/[^\p{L}\p{M}\p{N}\w -]/gu, '')
                .replace(/ /g, '-'),
            ]
          if (t.type === 'html_block' || t.type === 'inline')
            return [
              ...t.content.matchAll(/\b(?:id|name)=["']([^"']+)["']/gi),
            ].map((m) => m[1])
          return []
        })
        expect(ids, file + ' → ' + href).toContain(fragment)
      }
      if (target.startsWith(skill)) queue.push(target)
    }
  }
  for (const name of CRAFT_REFERENCES)
    expect(visited).toContain(join(skill, 'references', name))
})

it('detects three local flash pairs even when overall brightness hides them', () => {
  const dark = Buffer.alloc(16 * 16 * 4)
  const lit = Buffer.from(dark)
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++)
      lit.fill(255, (y * 16 + x) * 4, (y * 16 + x) * 4 + 4)
  const samples = [dark, lit, dark, lit, dark, lit, dark].map((img) =>
    regionBrightness(img, 16, 16),
  )
  expect(
    maxFlashPairs(
      samples.map((f) => f[0]),
      30,
    ),
  ).toBe(0)
  expect(
    maxFlashPairs(
      samples.map((f) => f[1]),
      30,
    ),
  ).toBe(3)
  expect(maxFlashPairs([0, 50, ...Array(30).fill(50), 0], 30)).toBe(0)
})
