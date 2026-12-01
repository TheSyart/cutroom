import { lstat, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute } from 'node:path'
import {
  classifyProtectedPath,
  isLexicallyInside,
} from '../harness/sandbox/protected-state'
import { defineTool, ToolError } from '../harness/tools/definition'
import type { VideoProjectToolDeps } from './project-tool-types'
import { timelineLayout } from './timeline'
import { videoProjectReconnectInputSchema } from './types'

const input = videoProjectReconnectInputSchema.pick({
  assetIds: true,
  selection: true,
})

async function sourceIdentity(path: string, kind: 'file' | 'folder') {
  const stat = await lstat(path, { bigint: true }).catch(() => null)
  return stat && (kind === 'file' ? stat.isFile() : stat.isDirectory())
    ? `${stat.dev}:${stat.ino}`
    : null
}

export function createVideoReconnectTool(
  deps: VideoProjectToolDeps,
  reconnect: NonNullable<
    VideoProjectToolDeps['service']['reconnectLinkedVideos']
  >,
) {
  return defineTool({
    name: 'video_reconnect_assets',
    description:
      'Reconnect existing offline linked video assets by exact content from a user-selected file or folder. Read video_project_read first and pass the offline linked asset IDs plus the actual absolute source path. Does not create new assets, copy footage or move clips. Read back the result before starting an autonomous precision edit.',
    category: 'editing',
    input,
    timeoutMs: 30 * 60_000,
    isConcurrencySafe: () => false,
    execute: async ({ assetIds, selection }, { agent, signal, callId }) => {
      if (!agent)
        throw new ToolError(
          '剪辑工具只能在 Agent 回合内使用。',
          'agent_required',
        )
      const sessionId = agent.session.id
      const before = await deps.service.inspect(sessionId)
      const path = isAbsolute(selection.path)
        ? await realpath(selection.path).catch(() => null)
        : null
      const identity = path && (await sourceIdentity(path, selection.kind))
      if (
        !path ||
        !identity ||
        (await sourceIdentity(selection.path, selection.kind)) !== identity
      )
        throw new ToolError(
          '请选择实际的原片文件或素材文件夹。',
          'invalid_import',
        )

      const scope = deps.protectedStateRoot
        ? { stateRoot: deps.protectedStateRoot, home: homedir() }
        : null
      const allowPath = async (candidate: string) =>
        !scope || !(await classifyProtectedPath(candidate, scope))
      if (!(await allowPath(path)))
        throw new ToolError('该位置受保护，无法重新连接。', 'invalid_import')
      if (!isLexicallyInside(path, before.projectPath)) {
        const outcome = await deps.approval.request({
          agent,
          callId,
          toolName: 'video_reconnect_assets',
          risk: 'escalation',
          reason:
            selection.kind === 'folder'
              ? `允许 Cutroom 在此工程外文件夹匹配已有离线原片：\n${path}`
              : `允许 Cutroom 读取此工程外原片以恢复链接：\n${path}`,
          signal,
        })
        if (outcome !== 'allowed-once')
          throw new ToolError('读取工程外原片未获授权。', 'approval_rejected')
      }
      const write = () =>
        reconnect({
          sessionId,
          expectedRevision: before.project.revision,
          assetIds,
          selection: { kind: selection.kind, path },
          source: 'agent-edit',
          signal,
          allowPath: async (candidate) => {
            if (
              candidate === path &&
              (await sourceIdentity(path, selection.kind)) !== identity
            )
              throw new ToolError(
                '所选文件或文件夹已发生变化，请重新选择。',
                'invalid_import',
              )
            return allowPath(candidate)
          },
        })
      const { result, reconnectedAssetIds } = deps.withLiveProjectImport
        ? await deps.withLiveProjectImport(sessionId, write)
        : await write()
      if (reconnectedAssetIds.length)
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: result.project.revision,
          totalDuration: timelineLayout(result.project).totalDuration,
        })
      const requested = new Set(assetIds)
      return JSON.stringify({
        revision: result.project.revision,
        reconnectedAssetIds,
        remainingOfflineAssetIds: (result.missingAssetIds ?? []).filter((id) =>
          requested.has(id),
        ),
      })
    },
  })
}
