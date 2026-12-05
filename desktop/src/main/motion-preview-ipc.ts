import { ipcMain } from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'
import type { CoreApi } from '@emperor/core/api'
import type { MotionPreviewOptions } from '../shared/bridge-contract'
import { type TrustedRendererPolicy } from './trusted-renderer'
import { MOTION_FRAME_CHANNEL } from '../shared/ipc-contract'
import { type DesktopRuntime } from './desktop-runtime'

type MotionPainter = typeof import('./motion-painter')
let painter: MotionPainter | undefined
export async function motionPainter(): Promise<MotionPainter> {
  return (painter ??= await import('./motion-painter'))
}
export const exportMotionFrame: MotionPainter['exportMotionFrame'] = async (
  ...args
) => (await motionPainter()).exportMotionFrame(...args)
export const renderPipAssets: MotionPainter['renderPipAssets'] = async (
  ...args
) => (await motionPainter()).renderPipAssets(...args)

type AssetInput = { path: string; fingerprint: string }
type ResolvedMotionAssets = {
  assets: Record<string, string>
  inputs: AssetInput[]
}
const motionAssetCache = new Map<string, Promise<ResolvedMotionAssets>>()

async function fingerprint(path: string): Promise<string> {
  const stat = await fs.promises.lstat(path, { bigint: true })
  return [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(':')
}

export function closeMotionPainters(): void {
  painter?.closeMotionPainters()
}

export function closeWindowMotion(): void {
  motionAssetCache.clear()
  closeMotionPainters()
}

export function registerMotionPreviewIpc(
  runtime: DesktopRuntime,
  trustedRendererPolicy: TrustedRendererPolicy,
): void {
  async function cachedMotionAssets(
    sessionId: string,
    scene: Parameters<CoreApi['videoProject']['resolveMotionAssets']>[2],
    cacheScope: string | undefined,
    draft: boolean,
  ): Promise<Record<string, string> | undefined> {
    if (!runtime.coreApi || !scene.assets?.length) return
    const api = runtime.coreApi
    const key = JSON.stringify([
      sessionId,
      cacheScope,
      draft,
      scene.id,
      scene.version,
      scene.assets,
    ])
    const hit = motionAssetCache.get(key)
    if (hit) {
      const cached = await hit
      const matches = await Promise.all(
        cached.inputs.map(
          async (input) =>
            (await fingerprint(input.path).catch(() => '')) ===
            input.fingerprint,
        ),
      )
      if (matches.every(Boolean)) return cached.assets
    }
    const pending = (async () => {
      const live = await api.videoProject.inspect(sessionId)
      const project = draft
        ? (await api.videoProject.editRunDraft({ sessionId }))?.project
        : live.project
      if (!project) throw new Error('当前动效草稿已关闭。')
      const ids = new Set(scene.assets?.map((ref) => ref.assetId))
      const inputs = await Promise.all(
        project.assets
          .filter((asset) => ids.has(asset.id))
          .map(async (asset) => {
            const file = path.join(live.projectPath, asset.path)
            return { path: file, fingerprint: await fingerprint(file) }
          }),
      )
      const assets = await api.videoProject.resolveMotionAssets(
        sessionId,
        project,
        scene,
      )
      return { assets: Object.freeze(assets), inputs }
    })()
    motionAssetCache.set(key, pending)
    while (motionAssetCache.size > 24)
      motionAssetCache.delete(motionAssetCache.keys().next().value!)
    try {
      return (await pending).assets
    } catch (error) {
      if (motionAssetCache.get(key) === pending) motionAssetCache.delete(key)
      throw error
    }
  }

  ipcMain.handle(MOTION_FRAME_CHANNEL, async (event, input) => {
    trustedRendererPolicy.authorizeIpc(event)
    if (runtime.shutdownRequested || event.sender.isDestroyed())
      throw new Error('窗口已关闭。')
    const opts: MotionPreviewOptions | undefined = input?.options
    const module = await motionPainter()
    if (runtime.shutdownRequested || event.sender.isDestroyed())
      throw new Error('窗口已关闭。')
    try {
      const rendered = await module.previewMotionFrame(
        input?.scene,
        input?.frame,
        input?.width,
        false,
        {
          canvas: opts?.canvas,
          layerFilter: opts?.layerFilter,
          previewScope: opts?.previewScope,
          cacheScope:
            opts?.sessionId && typeof opts.cacheScope === 'string'
              ? JSON.stringify([opts.sessionId, opts.cacheScope])
              : undefined,
          validatedWorkId:
            typeof opts?.validatedWorkId === 'string'
              ? opts.validatedWorkId
              : undefined,
          prefetch: opts?.prefetch === true,
          refresh: opts?.refresh === true,
        },
        async (scene) => {
          const assets = opts?.sessionId
            ? await cachedMotionAssets(
                opts.sessionId,
                scene,
                opts.cacheScope,
                opts.draft === true,
              )
            : undefined
          if (runtime.shutdownRequested || event.sender.isDestroyed())
            throw new Error('窗口已关闭。')
          return assets
        },
      )
      return `data:${rendered.mime};base64,${rendered.bytes.toString('base64')}`
    } catch (error) {
      if (error instanceof module.MotionRenderInputError)
        return { ok: false, error: error.toSafe() }
      throw error
    }
  })
}
