import { motionHostId, motionResponse } from './motion-host'
import { app, protocol, net } from 'electron'
import { stat } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import {
  appAssetRequestAccess,
  resolveAssetPath,
  resolveAttachmentRawPath,
  resolveMediaRawPath,
  withContentSecurityPolicy,
} from './protocol'
import { rendererContentSecurityPolicy } from '../shared/content-security-policy'
import {
  WORKSPACE_MEDIA_HOST,
  workspaceMediaResponse,
  streamMediaFile,
} from './workspace-media'
import { developmentRendererUrl } from './renderer-url'
import { type DesktopRuntime } from './desktop-runtime'

// SEC-05: the app://bundle header; index.html carries the same meta.
const RENDERER_CSP = rendererContentSecurityPolicy()
export function registerAppScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'app',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        // Range requests for the Files pane's videos (BUG-05: workspace-media).
        stream: true,
      },
    },
  ])
}
let appProtocolRegistered = false

export function registerAppProtocol(
  runtime: DesktopRuntime,
  rendererRoot: string,
): void {
  if (appProtocolRegistered) return
  appProtocolRegistered = true
  const devUrl = developmentRendererUrl({
    isPackaged: app.isPackaged,
    env: process.env,
  })
  const devOrigin = devUrl ? new URL(devUrl).origin : null
  protocol.handle('app', async (request) => {
    const url = new URL(request.url)
    const motion = motionHostId(url)
    if (motion) return motionResponse(motion, url, devOrigin)
    const access = appAssetRequestAccess(
      url.host,
      request.headers.get('Origin'),
      devOrigin,
    )
    if (!access.allowed)
      return new Response('asset origin forbidden', { status: 403 })
    if (url.host === 'attachments') {
      const attachmentPath = resolveAttachmentRawPath(request.url, {
        stateRoot: runtime.config.stateRoot,
        legacyRuntimeRoot: runtime.legacyRuntimeRoot,
      })
      if (!attachmentPath)
        return new Response('attachment not found', { status: 404 })
      return net.fetch(pathToFileURL(attachmentPath).toString())
    }
    if (url.host === WORKSPACE_MEDIA_HOST)
      return workspaceMediaResponse(
        request,
        (token) => runtime.coreApi?.files.mediaGrant(token) ?? null,
        access.allowOrigin,
      )
    if (url.host === 'media') {
      const mediaPath = resolveMediaRawPath(request.url, {
        stateRoot: runtime.config.stateRoot,
        legacyRuntimeRoot: runtime.legacyRuntimeRoot,
      })
      if (!mediaPath) return new Response('media not found', { status: 404 })
      return net.fetch(pathToFileURL(mediaPath).toString())
    }
    if (url.host === 'bundle') {
      const absPath = resolveAssetPath(url.pathname, rendererRoot)
      // A file fetch drops the video element's Range header. Chromium then
      // reports a zero-length seekable range even after playback has started.
      if (/^\/shot-library\/CAM\d{2}\.mp4$/.test(url.pathname)) {
        const info = await stat(absPath).catch(() => null)
        const response = info?.isFile()
          ? streamMediaFile(request, {
              absPath,
              size: info.size,
              mimeType: 'video/mp4',
            })
          : new Response('preview not found', { status: 404 })
        return withContentSecurityPolicy(response, RENDERER_CSP)
      }
      return withContentSecurityPolicy(
        await net.fetch(pathToFileURL(absPath).toString()),
        RENDERER_CSP,
      )
    }
    return new Response('asset not found', { status: 404 })
  })
}
