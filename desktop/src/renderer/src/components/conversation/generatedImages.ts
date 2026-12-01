import type { VideoAsset, VideoProject } from '@emperor/core/editing'
import type { ToolChatData } from '../../conversation/types'
import type { ChatSendPayload } from '../../types'
import {
  argsOf,
  metaOf,
  partialJsonObject,
  resultText,
} from './tools/toolModel'

type Fields = Record<string, unknown>
export type ImageProject = Pick<VideoProject, 'projectId' | 'assets' | 'canvas'>
function object(value: unknown): Fields {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Fields)
    : {}
}
function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string')
    : []
}

export function isImageGenerationCall(call: ToolChatData): boolean {
  if (call.name === 'video_generate_image') return true
  if (call.name !== 'video_cover') return false
  const action = argsOf(call).action
  return (
    action === 'generate' ||
    action === 'retry' ||
    (!action && !!metaOf(call)?.coverSetId)
  )
}

interface Receipt {
  ids: string[]
  failedRatios: string[]
  coverSetId?: string
}

const receipts = new WeakMap<ToolChatData, Receipt>()
function receiptOf(call: ToolChatData): Receipt {
  const cached = receipts.get(call)
  if (cached) return cached
  const meta = metaOf(call)
  const receipt: Receipt = {
    ids: strings(meta?.generatedAssetIds),
    failedRatios: strings(meta?.failedRatios),
    coverSetId:
      typeof meta?.coverSetId === 'string' ? meta.coverSetId : undefined,
  }
  if (
    call.result &&
    !call.result.isError &&
    !Array.isArray(meta?.generatedAssetIds)
  ) {
    // Old image calls returned just JSON; some large cover results were spilled.
    const result = partialJsonObject(resultText(call)) ?? {}
    if (typeof result.assetId === 'string') receipt.ids.push(result.assetId)
    if (Array.isArray(result.variants)) {
      if (typeof result.id === 'string') receipt.coverSetId ??= result.id
      for (const item of result.variants.map(object)) {
        if (!belongsToLegacyAttempt(call, item.version, item.createdAt))
          continue
        if (typeof item.assetId === 'string') receipt.ids.push(item.assetId)
        if (item.status === 'failed' && typeof item.ratio === 'string')
          receipt.failedRatios.push(item.ratio)
      }
    }
  }
  receipts.set(call, receipt)
  return receipt
}

function belongsToLegacyAttempt(
  call: ToolChatData,
  version: unknown,
  createdAt: unknown,
) {
  if (argsOf(call).action !== 'retry')
    return version === undefined || version === 1
  const time = typeof createdAt === 'string' ? Date.parse(createdAt) : NaN
  return (
    typeof version === 'number' &&
    version > 1 &&
    time >= call.time &&
    time <= (call.result?.time ?? -Infinity)
  )
}

export interface ReplyImage {
  id: string
  callId: string
  path: string
  name: string
  width: number
  height: number
}
interface ImageIssue {
  callId: string
  message: string
  retry?: ChatSendPayload
}
function imageRatio(ratio: unknown): number | undefined {
  if (typeof ratio !== 'string' || !/^\d+:\d+$/.test(ratio)) return
  const [w, h] = ratio.split(':').map(Number)
  return w && h ? w / h : undefined
}

function issueFor(
  call: ToolChatData,
  receipt: Receipt,
  matched: VideoAsset[],
): ImageIssue | undefined {
  const interrupted =
    call.status === 'interrupted' ||
    ['ABORTED', 'ABORTED_BEFORE_DISPATCH'].includes(
      call.result?.error?.code ?? '',
    )
  const failed = call.result?.isError || receipt.failedRatios.length
  if (!interrupted && !failed) return
  const cover = call.name === 'video_cover'
  const ratios = receipt.failedRatios
  const label = cover
    ? ratios.length
      ? ratios.join('、') + ' 封面'
      : '封面'
    : '图片'
  const args = argsOf(call)
  const setId = receipt.coverSetId ?? matched[0]?.generation?.cover?.setId
  const retryArgs =
    cover && setId
      ? {
          action: 'retry',
          setId,
          ...(ratios.length ? { ratios } : {}),
          ...(args.instruction ? { instruction: args.instruction } : {}),
          ...(args.baseVariantId ? { baseVariantId: args.baseVariantId } : {}),
        }
      : args
  const displayContent = '重新生成' + label + '。'
  const denied = call.result?.error?.code === 'approval_rejected'
  return {
    callId: call.callId,
    message: denied
      ? '已取消图片生成。'
      : label + (interrupted ? '生成已中断。' : '生成失败。'),
    ...(Object.keys(retryArgs).length
      ? {
          retry: {
            displayContent,
            content:
              displayContent +
              '\n请沿用这次调用的参数：' +
              call.name +
              '(' +
              JSON.stringify(retryArgs) +
              ')',
          },
        }
      : {}),
  }
}

export function generatedImageReply(
  calls: readonly ToolChatData[],
  project: ImageProject,
  sessionId: string,
  missing: readonly string[] = [],
) {
  const images: ReplyImage[] = []
  const seen = new Set<string>()
  const issues: ImageIssue[] = []
  let waiting = false
  let waitingRatio = 0
  for (const call of calls) {
    const meta = metaOf(call)
    if (meta?.projectId && meta.projectId !== project.projectId) continue
    const receipt = receiptOf(call)
    const ids = new Set(receipt.ids)
    const args = argsOf(call)
    const brief = object(args.brief)
    const matched = project.assets.filter((asset) => {
      if (asset.kind !== 'image') return false
      const generation = asset.generation
      if (Array.isArray(meta?.generatedAssetIds)) return ids.has(asset.id)
      if (generation?.chatCall) {
        return (
          generation.chatCall.sessionId === sessionId &&
          generation.chatCall.callId === call.callId
        )
      }
      if (ids.has(asset.id)) return true
      return (
        !!receipt.coverSetId &&
        generation?.cover?.setId === receipt.coverSetId &&
        !Array.isArray(meta?.generatedAssetIds) &&
        belongsToLegacyAttempt(
          call,
          generation.cover.version,
          generation.createdAt,
        )
      )
    })
    for (const asset of matched) {
      if (seen.has(asset.id)) continue
      seen.add(asset.id)
      if (missing.includes(asset.id)) {
        issues.push({
          callId: call.callId,
          message: '这张图片的原文件已缺失。',
        })
        continue
      }
      const width = asset.width ?? asset.generation?.outputSize?.width ?? 1
      const height = asset.height ?? asset.generation?.outputSize?.height ?? 1
      images.push({
        id: asset.id,
        callId: call.callId,
        path: asset.path,
        width,
        height,
        name:
          typeof brief.title === 'string' && asset.generation
            ? brief.title + ' · ' + asset.generation.aspectRatio
            : asset.displayName,
      })
    }
    if (receipt.ids.some((id) => !seen.has(id))) {
      issues.push({
        callId: call.callId,
        message: '工程中暂未找到这次生成的原图。',
      })
    }
    const requested =
      call.name === 'video_generate_image'
        ? 1
        : args.action === 'generate'
          ? strings(brief.ratios).length || 4
          : args.baseVariantId
            ? 1
            : strings(args.ratios).length || Infinity
    if (call.status === 'running' && matched.length < requested) {
      waiting = true
      waitingRatio ||=
        imageRatio(
          args.aspectRatio ??
            strings(brief.ratios)[0] ??
            strings(args.ratios)[0],
        ) ??
        (call.name === 'video_cover'
          ? 16 / 9
          : (imageRatio(project.canvas.aspectRatio) ?? 16 / 9))
    }
    const issue = issueFor(call, receipt, matched)
    if (issue) issues.push(issue)
  }
  if (calls.length > 1 && images.length > 1) {
    // Generated originals are appended on import. Keep an already visible image
    // in place even if another call in the same reply was dispatched earlier.
    const imported = new Map(
      project.assets.map((asset, index) => [asset.id, index]),
    )
    images.sort(
      (left, right) => imported.get(left.id)! - imported.get(right.id)!,
    )
  }
  return { images, waiting, waitingRatio, issues }
}
