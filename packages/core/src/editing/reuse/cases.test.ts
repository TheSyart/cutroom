import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { storeFile } from '../production/files'
import { findExecutable } from '../analysis/paths'
import { pilotSource } from '../review/objects-source'
import { digest, type Context } from '../review/task-schema'
import { originalProof, reviewStandard } from '../../media/resource-proof'
import { catalogEntries } from './index'
import { hash } from './recipe'
import { collectCase, listCases, casePreview, setCaseListed } from './cases'
import { rank } from './rank'
import { intent } from './contracts'
import { ownerId, usage } from './jobs'
let root: string
beforeEach(() => {
  root = mkdtempSync(join(realpathSync(tmpdir()), 'cases-'))
  vi.stubEnv('CUTROOM_DATA_DIR', root)
})
afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})
const ffmpeg = findExecutable('ffmpeg'),
  probe = findExecutable('ffprobe')
it.skipIf(!ffmpeg || !probe)(
  'archives a reviewed alternative once, strips speech and metadata, hides source pointers outside the owning project and honors removal',
  async () => {
    const bytes = execFileSync(ffmpeg!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=blue:s=160x90:r=30:d=1',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=400:duration=1',
      '-metadata',
      'title=PRIVATE',
      '-c:v',
      'libx264',
      '-c:a',
      'aac',
      '-movflags',
      'frag_keyframe+empty_moov',
      '-f',
      'mp4',
      '-',
    ])
    const media = hash(bytes),
      src = Buffer.from('PRIVATE source'),
      dependency = hash(src)
    await storeFile(root, bytes, media, true)
    await storeFile(root, src, dependency)
    const files = [
        { path: 'private.js', sha256: dependency, bytes: src.length },
      ],
      version = digest([files, []])
    const refs = [
      catalogEntries.find((e) => e.ref.id === 'EV1')!.ref,
      { id: 'PRIVATE', version: dependency, scope: 'project', kind: 'audio' },
    ]
    const ctx = {
      sessionId: 'test',
      projectPath: root,
      project: {
        projectId: 'personal',
        clips: [],
        production: {
          sources: [
            {
              id: 'PRIVATE-s',
              engine: 'custom',
              fps: 30,
              entry: 'private.js',
              head: version,
              versions: [{ id: version, files, bindings: [], note: 'PRIVATE' }],
            },
          ],
          pilots: [
            {
              id: 'PRIVATE-p',
              sourceId: 'PRIVATE-s',
              sha256: media,
              duration: 1,
              start: 0,
              end: 1,
              width: 160,
              height: 90,
              version,
              references: refs,
            },
          ],
        },
      },
    } as unknown as Context
    const { dependency: pin } = await pilotSource(ctx, 'PRIVATE-p')
    const taskId = randomUUID(),
      checkId = randomUUID(),
      reviewer = hash('reviewer')
    const review = (evidence: string) => ({
      sha256: media,
      verdict: 'passed' as const,
      reusable: true,
      evidence,
    })
    const proof = originalProof({
      projectId: 'personal',
      taskId,
      checkId,
      epoch: 1,
      author: hash('director'),
      reviewer,
      standard: reviewStandard,
      dependency: pin,
      self: review('fixture: one stable blue frame'),
      other: review('fixture: an even color hold'),
      receipt: {
        taskId,
        jobId: randomUUID(),
        subjectId: checkId,
        epoch: 1,
        directionVersion: 1,
        reviewer,
        sha256: media,
        source: 'mcp',
        duration: 1,
        kinds: ['video', 'audio'],
        windows: [
          {
            start: 0,
            end: 1,
            confirmedAt: 1,
            tracks: [
              { kind: 'video', first: 0, count: 30, sha256: media },
              { kind: 'audio', first: 0, count: 16000, sha256: media },
            ],
          },
        ],
      },
    })
    const note = {
      title: '模型对比',
      purpose: '强调细节',
      lesson: '先对齐柱高，再揭示成本。',
      medium: '分层二维',
    }
    const library = join(root, 'shelf')
    const collect = () => collectCase(library, ctx, 'PRIVATE-p', proof, note)
    await expect(
      collectCase(
        library,
        ctx,
        'PRIVATE-p',
        { ...proof, seal: hash('bad') },
        note,
      ),
    ).rejects.toThrow()
    await expect(
      collectCase(library, ctx, 'PRIVATE-p', proof, {
        ...note,
        title: '/Users/test/PRIVATE',
      }),
    ).rejects.toThrow()
    expect(listCases(library)).toEqual([])
    const ref = await collect()
    expect(await collect()).toEqual(ref)
    expect(usage(library, ownerId(ctx.project), ref.id)).toMatchObject([
      { collected: 1, applied: 0 },
    ])
    const own = listCases(library, ctx.project),
      another = { ...ctx.project, projectId: 'tutorial' }
    expect(own).toMatchObject([
      {
        caseStudy: {
          pilotId: 'PRIVATE-p',
          sourceId: 'PRIVATE-s',
          currentlyPlaced: false,
        },
      },
    ])
    const cards = listCases(library, another)
    expect(cards).toHaveLength(1)
    expect(JSON.stringify(cards)).not.toContain('PRIVATE')
    expect(
      rank(intent.parse({ goal: '评测 评分柱', kinds: ['case'] }), cards)[0],
    ).toMatchObject({ ref, editable: false, usageMode: 'reference_adapt' })
    const file = await casePreview(library, ref)
    const metadata = JSON.parse(
      execFileSync(
        probe!,
        ['-v', 'error', '-of', 'json', '-show_streams', '-show_format', file],
        { encoding: 'utf8' },
      ).toString(),
    )
    expect(
      metadata.streams.map((x: { codec_type: string }) => x.codec_type),
    ).toEqual(['video'])
    expect(JSON.stringify(metadata)).not.toContain('PRIVATE')
    expect(() => setCaseListed(library, ref, false, another)).toThrow()
    setCaseListed(library, ref, false, ctx.project)
    expect(listCases(library)).toEqual([])
    await expect(collect()).rejects.toThrow()
    await expect(casePreview(library, ref)).rejects.toThrow()
    setCaseListed(library, ref, true, ctx.project)
    writeFileSync(file, 'changed')
    await expect(casePreview(library, ref)).rejects.toThrow()
  },
)
