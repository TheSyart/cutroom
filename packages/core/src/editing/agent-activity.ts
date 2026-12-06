import type { ProjectOperationCommit } from './mcp-operation'

export type VideoAgentActivityTargetKind =
  | 'sources'
  | 'outline'
  | 'root'
  | 'cover'
  | 'chapter'
  | 'scene'
  | 'motion'
  | 'object'
  | 'part'
  | 'asset'
  | 'track'
  | 'annotation'
  | 'subtitle'
  | 'camera'
  | 'clip'

export type VideoAgentVisualEffect =
  | 'thinking'
  | 'scan_frames'
  | 'listen_audio'
  | 'edit_cut'
  | 'draw_motion'
  | 'write_caption'
  | 'search_asset'
  | 'export_render'

export interface VideoAgentActivityDescriptor {
  actionLabel: string
  targetKind: VideoAgentActivityTargetKind
  visualEffect: VideoAgentVisualEffect
  sceneId?: string
  objectId?: string
  partId?: string
  targetId?: string
  time?: number
  diffKind?: 'added' | 'updated'
}

export interface VideoAgentActivityEvent {
  event: 'video_agent_activity'
  session_id: string
  toolName: string
  callId?: string
  projectId?: string | null
  turn?: number | null
  turnId?: string
  source?: string
  origin?: 'in_app' | 'external_mcp'
  status?: 'succeeded' | 'failed' | 'cancelled'
  revisionBefore?: number | null
  revisionAfter?: number | null
  mutated?: boolean
  commits?: ProjectOperationCommit[]
  agentLabel: string
  actionLabel: string
  targetKind: VideoAgentActivityTargetKind
  visualEffect?: VideoAgentVisualEffect
  sceneId?: string
  objectId?: string
  partId?: string
  targetId?: string
  time?: number
  phase: 'start' | 'done'
  diffKind?: 'added' | 'updated'
  isError?: boolean
  timestamp: number
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/**
 * Pure mapper converting a Cutroom editing tool invocation into a spatial
 * Film Structure Tree activity descriptor. Returns null for non-editing tools.
 */
export function describeVideoToolActivity(
  toolName: string,
  rawArgs: unknown,
): VideoAgentActivityDescriptor | null {
  const args = asRecord(rawArgs)

  switch (toolName) {
    case 'video_tree_read':
      return {
        actionLabel: '读取成片结构树',
        targetKind: 'root',
        visualEffect: 'thinking',
      }
    case 'video_handoff_read':
      return {
        actionLabel:
          str(args?.view) === 'notes'
            ? '读取导演交接备忘录'
            : '读取跨端交接上下文',
        targetKind: 'outline',
        visualEffect: 'thinking',
      }
    case 'video_handoff_note':
      return {
        actionLabel: '写入导演交接备忘录',
        targetKind: 'outline',
        visualEffect: 'thinking',
        diffKind: 'updated',
      }
    case 'video_export':
      return {
        actionLabel:
          str(args?.action) === 'start' ? '渲染导出成片' : '检查导出交付记录',
        targetKind: 'root',
        visualEffect: 'export_render',
      }
    case 'video_export_settings':
      return {
        actionLabel:
          str(args?.action) === 'get' ? '读取导出交付偏好' : '更新导出交付偏好',
        targetKind: 'root',
        visualEffect: 'export_render',
      }
    case 'video_project_read':
      if (
        Array.isArray(args?.clipIds) &&
        args.clipIds.length === 1 &&
        typeof args.clipIds[0] === 'string'
      )
        return {
          actionLabel: '读取画面片段',
          targetKind: 'clip',
          visualEffect: 'scan_frames',
          targetId: args.clipIds[0],
        }
      return {
        actionLabel: '检查工程状态',
        targetKind: 'root',
        visualEffect: 'thinking',
      }
    case 'video_import_assets':
    case 'video_reconnect_assets':
      return {
        actionLabel: '引入本地素材',
        targetKind: 'sources',
        visualEffect: 'search_asset',
        diffKind: 'updated',
      }
    case 'video_transcribe':
      return {
        actionLabel: '转写原片口播',
        targetKind: 'root',
        visualEffect: 'listen_audio',
      }
    case 'video_speech_audit':
      return {
        actionLabel: '核查口播停顿与字幕',
        targetKind: 'root',
        visualEffect: 'listen_audio',
      }
    case 'video_inspect_frames':
      return {
        actionLabel: '抽帧检查画面',
        targetKind: 'root',
        visualEffect: 'scan_frames',
        time: num(args?.time),
      }
    case 'video_cover':
      return {
        actionLabel:
          str(args?.action) === 'get' ? '查看封面方案' : '生成/更新封面',
        targetKind: 'cover',
        visualEffect: 'draw_motion',
        diffKind: str(args?.action) === 'get' ? undefined : 'updated',
      }
    case 'video_resource_search':
      return {
        actionLabel: '搜索资源库',
        targetKind: 'sources',
        visualEffect: 'search_asset',
      }
    case 'video_resource_read':
      return {
        actionLabel: '读取资源来源',
        targetKind: 'sources',
        visualEffect: 'search_asset',
      }
    case 'video_resource_use':
      return {
        actionLabel: '引用资源库原件',
        targetKind: 'sources',
        visualEffect: 'search_asset',
        diffKind: 'added',
      }
    case 'video_resource_collect':
      return {
        actionLabel: '收藏生成原件',
        targetKind: 'sources',
        visualEffect: 'search_asset',
      }
    case 'video_resource_remove':
      return {
        actionLabel: '移除素材引用',
        targetKind: 'sources',
        visualEffect: 'search_asset',
        diffKind: 'updated',
      }
    case 'video_resource_generate':
      return {
        actionLabel: '查库并准备素材',
        targetKind: 'sources',
        visualEffect: 'search_asset',
      }
    case 'video_generate_image':
      return {
        actionLabel: '生成配图素材',
        targetKind: 'root',
        visualEffect: 'draw_motion',
        diffKind: 'added',
      }
    case 'video_generate_sound':
      return {
        actionLabel: '生成局部音效',
        targetKind: 'sources',
        visualEffect: 'listen_audio',
        diffKind: 'added',
      }
    case 'video_synthesize_speech':
      return {
        actionLabel: '合成旁白配音',
        targetKind: 'root',
        visualEffect: 'listen_audio',
        diffKind: 'added',
      }
    case 'video_edit_history':
      return {
        actionLabel:
          str(args?.action) === 'redo' ? '重做剪辑变更' : '撤销剪辑变更',
        targetKind: 'root',
        visualEffect: 'edit_cut',
        diffKind: 'updated',
      }
    case 'video_structure_apply': {
      const ops = Array.isArray(args?.ops) ? args.ops : []
      const lastOp = asRecord(ops[ops.length - 1])
      const opType = str(lastOp?.op)
      if (opType === 'set_outline' || opType === 'set_thesis') {
        return {
          actionLabel: '更新全局大纲与思路',
          targetKind: 'outline',
          visualEffect: 'thinking',
          diffKind: 'updated',
        }
      }
      if (opType === 'upsert_scene') {
        const scene = asRecord(lastOp?.scene)
        return {
          actionLabel: `更新场景 ${str(scene?.code) ?? ''}`.trim(),
          targetKind: 'scene',
          visualEffect: 'edit_cut',
          targetId: str(scene?.id),
          diffKind: 'updated',
        }
      }
      if (opType === 'remove_scene') {
        return {
          actionLabel: '移除结构树场景',
          targetKind: 'scene',
          visualEffect: 'edit_cut',
          targetId: str(lastOp?.sceneId),
          diffKind: 'updated',
        }
      }
      if (opType === 'upsert_chapter') {
        const chapter = asRecord(lastOp?.chapter)
        return {
          actionLabel: `规划章节 ${str(chapter?.code) ?? ''}`.trim(),
          targetKind: 'chapter',
          visualEffect: 'thinking',
          targetId: str(chapter?.id),
          diffKind: 'updated',
        }
      }
      if (opType === 'remove_chapter') {
        return {
          actionLabel: '移除结构树章节',
          targetKind: 'chapter',
          visualEffect: 'edit_cut',
          targetId: str(lastOp?.chapterId),
          diffKind: 'updated',
        }
      }
      return {
        actionLabel: '编排成片结构树',
        targetKind: 'root',
        visualEffect: 'thinking',
        diffKind: 'updated',
      }
    }
    case 'video_project_focus': {
      if (str(args?.sceneId)) {
        return {
          actionLabel: '定位场景预览',
          targetKind: 'scene',
          visualEffect: 'scan_frames',
          targetId: str(args?.sceneId),
          time: num(args?.time),
        }
      }
      if (str(args?.subtitleId)) {
        return {
          actionLabel: '定位字幕',
          targetKind: 'subtitle',
          visualEffect: 'write_caption',
          targetId: str(args?.subtitleId),
          time: num(args?.time),
        }
      }
      if (str(args?.cameraId)) {
        return {
          actionLabel: '定位镜头',
          targetKind: 'camera',
          visualEffect: 'scan_frames',
          targetId: str(args?.cameraId),
          time: num(args?.time),
        }
      }
      if (str(args?.clipId)) {
        return {
          actionLabel: '定位片段',
          targetKind: 'clip',
          visualEffect: 'scan_frames',
          targetId: str(args?.clipId),
          time: num(args?.time),
        }
      }
      return {
        actionLabel: '跳转预览位置',
        targetKind: 'root',
        visualEffect: 'scan_frames',
        time: num(args?.time),
      }
    }
    case 'video_edit_preview':
    case 'video_edit_apply': {
      const commands = Array.isArray(args?.commands) ? args.commands : []
      const cmd = asRecord(args?.command ?? commands.at(-1))
      const cmdType = str(cmd?.type)
      const isApply = toolName === 'video_edit_apply'
      if (str(cmd?.sceneId)) {
        return {
          actionLabel: isApply ? '调整动效' : '预演动效调整',
          targetKind: str(cmd?.partId)
            ? 'part'
            : str(cmd?.objectId)
              ? 'object'
              : 'motion',
          visualEffect: 'draw_motion',
          targetId: str(cmd?.partId) ?? str(cmd?.objectId) ?? str(cmd?.sceneId),
          ...(str(cmd?.partId)
            ? { partId: str(cmd?.partId), objectId: str(cmd?.objectId) }
            : {}),
          sceneId: str(cmd?.sceneId),
          ...(isApply ? { diffKind: 'updated' } : {}),
        }
      }
      if (cmdType === 'cutSourceRanges' || cmdType === 'rippleDeleteRange') {
        return {
          actionLabel: isApply ? '精剪口癖与停顿' : '预演删减停顿',
          targetKind: 'clip',
          visualEffect: 'edit_cut',
          time: num(cmd?.start),
          diffKind: isApply ? 'updated' : undefined,
        }
      }
      if (cmdType === 'assembleRoughCut') {
        return {
          actionLabel: isApply ? '组装初剪结构' : '预演初剪方案',
          targetKind: 'root',
          visualEffect: 'edit_cut',
          diffKind: isApply ? 'updated' : undefined,
        }
      }
      if (
        cmdType === 'addSubtitle' ||
        cmdType === 'updateSubtitle' ||
        cmdType === 'deleteSubtitle' ||
        cmdType === 'replaceSubtitles' ||
        cmdType === 'setCaptionStyle'
      ) {
        return {
          actionLabel: isApply ? '更新字幕内容' : '预演字幕调整',
          targetKind: 'subtitle',
          visualEffect: 'write_caption',
          targetId: str(cmd?.subtitleId),
          time: num(cmd?.start),
          diffKind: isApply ? 'updated' : undefined,
        }
      }
      if (
        cmdType === 'addCameraClip' ||
        cmdType === 'updateCameraClip' ||
        cmdType === 'deleteCameraClip'
      ) {
        return {
          actionLabel: isApply ? '调整景别与运镜' : '预演镜头调整',
          targetKind: 'camera',
          visualEffect: 'edit_cut',
          targetId: str(cmd?.cameraId),
          time: num(cmd?.start),
          diffKind: isApply ? 'updated' : undefined,
        }
      }
      if (cmdType === 'applyStructure') {
        return {
          actionLabel: isApply ? '更新成片结构树' : '预演结构调整',
          targetKind: 'root',
          visualEffect: 'thinking',
          diffKind: isApply ? 'updated' : undefined,
        }
      }
      return {
        actionLabel: isApply ? '应用剪辑变更' : '预演剪辑方案',
        targetKind: 'clip',
        visualEffect: 'edit_cut',
        targetId: str(cmd?.clipId),
        time: num(cmd?.timelineStart),
        diffKind: isApply ? 'updated' : undefined,
      }
    }
    case 'video_motion_part_read':
    case 'video_motion_part_set': {
      const partId = str(args?.partId)
      const objectId = str(args?.objectId)
      return {
        actionLabel:
          toolName === 'video_motion_part_set'
            ? '调整动效部件'
            : '读取动效部件',
        targetKind: partId ? 'part' : 'object',
        visualEffect: 'draw_motion',
        targetId: partId ?? objectId,
        sceneId: str(args?.sceneId),
        objectId,
        partId,
        ...(toolName === 'video_motion_part_set'
          ? { diffKind: 'updated' as const }
          : {}),
      }
    }
    case 'video_motion_propose':
    case 'video_motion_begin':
    case 'video_motion_object':
    case 'video_motion_inspect':
    case 'video_motion_finish':
    case 'video_motion_cancel':
    case 'video_motion_read':
    case 'video_motion_set_intensity': {
      const labelByTool: Record<string, string> = {
        video_motion_propose: '规划动效方案',
        video_motion_begin: '创建动效场景',
        video_motion_object: '绘制动效元素',
        video_motion_inspect: '审看动效渲染帧',
        video_motion_finish: '提交动效场景',
        video_motion_cancel: '取消动效草稿',
        video_motion_read: '读取动效场景',
        video_motion_set_intensity: '设置动效强度',
      }
      return {
        actionLabel: labelByTool[toolName] ?? '处理动效',
        targetKind:
          str(args?.objectId) || str(asRecord(args?.object)?.id)
            ? 'object'
            : 'motion',
        visualEffect:
          toolName === 'video_motion_inspect' ? 'scan_frames' : 'draw_motion',
        targetId:
          str(args?.objectId) ??
          str(asRecord(args?.object)?.id) ??
          str(args?.sceneId),
        sceneId: str(args?.sceneId),
        diffKind: toolName === 'video_motion_finish' ? 'added' : 'updated',
      }
    }
    default:
      return null
  }
}
