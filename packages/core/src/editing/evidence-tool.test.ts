import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { AttachmentStore } from '../attachments/store'
import {
  normalizeToolReturn,
  type ToolDefinition,
  type ToolRunContext,
} from '../harness/tools/definition'
import type { SessionHandle as Agent } from '../harness/session-handle'
import { VideoAnalysisService } from './analysis/service'
import type { EditRunService } from './edit-run'
import { createPrecisionTools } from './precision-tools'

const haveFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0

it.skipIf(!haveFfmpeg)(
  'delivers 12 source checkpoints or seven draft checkpoints as timestamped sheets and records the individual times',
  async () => {
    const root = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-evidence-')),
    )
    try {
      const asset = {
        id: 'take',
        path: 'take.mkv',
        displayName: 'take',
        kind: 'video',
        duration: 12,
        width: 160,
        height: 90,
      }
      const path = join(root, asset.path)
      // Every second has a distinct luminance, so decoded cells identify the source frame.
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        "nullsrc=s=160x90:r=1:d=12,geq=lum='16+N*18':cb=128:cr=128",
        '-c:v',
        'ffv1',
        path,
      ])
      const analysis = new VideoAnalysisService({ stateRoot: root })
      const attachments = new AttachmentStore(root)
      const recordReviewFrames = vi.fn()
      const recordSourceEvidence = vi
        .fn()
        .mockResolvedValue([{ id: 'receipt' }])
      const runs = {
        source: async () => ({
          projectPath: root,
          runId: 'run',
          project: { assets: [asset] },
        }),
        reviewedPath: async () => ({
          projectPath: root,
          relativePath: asset.path,
          runId: 'run',
          generation: 3,
          duration: 12,
          path,
          ffmpegPath: 'ffmpeg',
        }),
        recordSourceEvidence,
        recordReviewFrames,
      } as unknown as EditRunService
      const tool: ToolDefinition = createPrecisionTools({
        analysis,
        attachments,
        runs,
        start: vi.fn(),
        reviewPlan: vi.fn(),
        recipient: () => ({ scope: 'route', label: 'vision' }),
      }).find((item) => item.name === 'video_read_evidence')!
      const context: ToolRunContext = {
        agent: { id: 'session' } as Agent,
        callId: 'c',
        name: tool.name,
        arguments: {},
        signal: new AbortController().signal,
        deferContext: vi.fn(),
        concludeTurn: vi.fn(),
      }
      async function read(from: 'source' | 'draft', times: number[]) {
        const args = tool.parse({
          from,
          ...(from === 'source' ? { assetId: asset.id } : {}),
          times,
        })
        const { content } = normalizeToolReturn(
          await tool.execute(args, context),
        )
        const meta = content[0]
        if (meta?.type !== 'text') throw new Error('missing frame metadata')
        const info = JSON.parse(meta.text)
        expect(info.framesInOrder).toEqual(times)
        const images = content.filter((block) => block.type === 'image')
        for (const image of images) expect(image.recipientScope).toBe('route')
        return { info, images }
      }
      const times = [11, 0, 3, 4, 9, 7, 8, 6, 5, 1, 10, 2]
      const source = await read('source', times)
      expect(source.info.sourceEvidence).toEqual([{ id: 'receipt' }])
      expect(source.images).toHaveLength(2)
      expect(recordSourceEvidence).toHaveBeenCalledWith(
        'session',
        'route',
        'run',
        'take',
        times.map((time) => ({ kind: 'frame', start: time, end: time })),
        context.signal,
      )
      const draftTimes = times.slice(0, 7)
      const draft = await read('draft', draftTimes)
      expect(draft.images).toHaveLength(2)
      expect(recordReviewFrames).toHaveBeenCalledWith(
        'session',
        'route',
        draftTimes,
        3,
      )
      for (const [result, requested] of [
        [source, times],
        [draft, draftTimes],
      ] as const) {
        expect(result.info.sheets).toEqual(
          [requested.slice(0, 6), requested.slice(6)].map((page) => ({
            rows: 3,
            columns: 2,
            times: page,
          })),
        )
        for (const [page, image] of result.images.entries()) {
          const { width, height, attachmentId } = image.attachment
          const cellWidth = width! / 2
          const cellHeight = height! / 3
          const pixels = execFileSync(
            'ffmpeg',
            [
              '-v',
              'error',
              '-i',
              'pipe:0',
              '-frames:v',
              '1',
              '-pix_fmt',
              'gray',
              '-f',
              'rawvideo',
              'pipe:1',
            ],
            {
              input: attachments.readBytes(attachments.get(attachmentId)!),
              maxBuffer: 8_000_000,
            },
          )
          for (let cell = 0; cell < 6; cell++) {
            const time = requested[page * 6 + cell]
            const left = (cell % 2) * cellWidth
            const top = Math.floor(cell / 2) * cellHeight
            const center =
              (top + cellHeight / 2) * width! + left + cellWidth / 2
            expect(
              Math.abs(pixels[center]! - ((time ?? 0) * 18 * 255) / 219),
            ).toBeLessThan(4)
            const label = Array.from({ length: 32 }, (_, y) =>
              pixels.subarray(
                (top + y) * width! + left,
                (top + y) * width! + left + 175,
              ),
            )
            expect(label.some((row) => row.some((pixel) => pixel > 180))).toBe(
              time !== undefined,
            )
          }
        }
      }
      const individual = await read('draft', times.slice(0, 6))
      expect(individual.images).toHaveLength(6)
      expect(individual.info.sheets).toBeUndefined()
      expect(() =>
        tool.parse({ from: 'draft', times: [...times, 0] }),
      ).toThrow()
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  },
  30_000,
)
