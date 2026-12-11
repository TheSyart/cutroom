import { lstat, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute } from 'node:path'
import {
  classifyProtectedPath,
  isLexicallyInside,
} from '../harness/sandbox/protected-state'
import { defineTool, ToolError } from '../harness/tools/definition'
import { isImportableMediaSource, isLinkedVideoSource } from './linked-media'
import type { VideoProjectToolDeps } from './project-tool-types'
import { timelineLayout } from './timeline'
import { videoProjectImportInputSchema } from './types'

const input = videoProjectImportInputSchema.pick({ sourcePaths: true })

async function videoFileIdentity(path: string): Promise<string | null> {
  const info = await lstat(path, { bigint: true }).catch(() => null)
  return info?.isFile() ? `${info.dev}:${info.ino}` : null
}

export function createVideoImportTool(
  deps: VideoProjectToolDeps,
  importAssets: NonNullable<VideoProjectToolDeps['service']['importAssets']>,
) {
  return defineTool({
    name: 'video_import_assets',
    description:
      'Import local media files (video: MP4/MOV/M4V/WebM; audio: WAV/MP3/M4A/AAC/FLAC/OGG; image: PNG/JPG/JPEG/WebP/GIF) the user explicitly names, or reimport a moved original video to reconnect an offline asset. Pass each actual absolute filename in sourcePaths. Use video_project_read to check offline status and clip usage before acting. Imported images can be referenced directly in video_cover and motion scenes. A byte-identical original video reconnects to its existing asset ID and clips.',
    category: 'editing',
    input,
    timeoutMs: 30 * 60_000,
    isConcurrencySafe: () => false,
    execute: async ({ sourcePaths }, context) => {
      const { agent, signal, callId } = context
      if (!agent)
        throw new ToolError(
          '剪辑工具只能在 Agent 回合内使用。',
          'agent_required',
        )
      const sessionId = agent.session.id
      const before = await deps.service.inspect(sessionId)
      const files = await Promise.all(
        sourcePaths.map(async (sourcePath) => {
          if (!isAbsolute(sourcePath) || !isImportableMediaSource(sourcePath))
            throw new ToolError(
              '请提供素材的绝对路径（视频 MP4/MOV/M4V/WebM、音频 WAV/MP3/M4A/AAC/FLAC/OGG 或图片 PNG/JPG/WebP/GIF）。',
              'invalid_import',
            )
          const path = await realpath(sourcePath).catch(() => null)
          if (!path || !isImportableMediaSource(path))
            throw new ToolError('素材不存在或格式不受支持。', 'invalid_import')
          const identity = await videoFileIdentity(path)
          if (!identity)
            throw new ToolError(
              '导入路径必须是普通本地文件。',
              'invalid_import',
            )
          if (
            deps.protectedStateRoot &&
            (await classifyProtectedPath(path, {
              stateRoot: deps.protectedStateRoot,
              home: homedir(),
            }))
          )
            throw new ToolError('该位置受保护，无法导入。', 'invalid_import')
          return [path, identity] as const
        }),
      )
      const approvedFiles = new Map(files)
      const distinct = [...approvedFiles.keys()]
      const outside = distinct.filter(
        (path) => !isLexicallyInside(path, before.projectPath),
      )
      if (outside.length) {
        const outcome = await deps.approval.request({
          agent,
          callId,
          toolName: 'video_import_assets',
          risk: 'escalation',
          reason: `允许 Cutroom 读取并链接这些工程外的原片：\n${outside.map((path) => JSON.stringify(path)).join('\n')}`,
          signal,
        })
        if (outcome !== 'allowed-once')
          throw new ToolError('读取工程外原片未获授权。', 'approval_rejected')
      }
      const write = async () => {
        signal.throwIfAborted()
        // A path redirected while approval was pending no longer names the approved source.
        for (const [path, identity] of approvedFiles) {
          if (
            (await realpath(path).catch(() => null)) !== path ||
            (await videoFileIdentity(path)) !== identity
          )
            throw new ToolError(
              '原片路径已变化，请重新导入。',
              'invalid_import',
            )
        }
        return importAssets({
          sessionId,
          expectedRevision: before.project.revision,
          sourcePaths: distinct,
          source: 'agent-edit',
          signal,
        })
      }
      if (deps.withLiveProjectImport)
        await deps.withLiveProjectImport(sessionId, write)
      else await write()

      const after = await deps.service.inspect(sessionId)
      const prior = new Set(before.project.assets.map((asset) => asset.id))
      const formerlyMissing = new Set(before.missingAssetIds)
      const missing = new Set(after.missingAssetIds)
      const assets = after.project.assets.flatMap((asset) => {
        const isLinkedMatch = Boolean(
          asset.linkedSource && distinct.includes(asset.linkedSource.path),
        )
        const isNewlyImported = !prior.has(asset.id)
        if (!isLinkedMatch && !isNewlyImported) return []
        const isVideo = isLinkedVideoSource(
          asset.linkedSource?.path ?? asset.path,
        )
        return [
          {
            id: asset.id,
            kind: asset.kind,
            displayName: asset.displayName,
            ...(asset.duration !== null ? { duration: asset.duration } : {}),
            ...(asset.width !== null ? { width: asset.width } : {}),
            ...(asset.height !== null ? { height: asset.height } : {}),
            status: !prior.has(asset.id)
              ? isVideo
                ? 'linked'
                : 'imported'
              : formerlyMissing.has(asset.id)
                ? 'reconnected'
                : 'already_linked',
            missing: missing.has(asset.id),
            ...(asset.origin?.kind === 'generated' &&
              asset.origin.receiptId &&
              asset.origin.sha256 === asset.linkedSource?.sha256 && {
                receiptId: asset.origin.receiptId,
              }),
          },
        ]
      })
      if (after.project.revision !== before.project.revision)
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: after.project.revision,
          totalDuration: timelineLayout(after.project).totalDuration,
        })
      return JSON.stringify({ revision: after.project.revision, assets })
    },
  })
}
