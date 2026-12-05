import { open, readdir, realpath, stat } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { imageDimensions } from '../attachments/image-dimensions'
import { findExecutable } from '../editing/analysis/paths'
import { runMedia } from '../editing/analysis/media-process'
import { portableDigest } from '../editing/project-layout'
import type { VideoAsset } from '../editing/types'
import { isPathWithin } from '../util/paths'
import { fitGeneratedCanvas } from './image-gen/service'

interface ArchivedImage {
  path: string
  mtime: number
}

async function listArchivedImages(archive: string): Promise<ArchivedImage[]> {
  let folders
  try {
    folders = await readdir(archive, { withFileTypes: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
  const list: ArchivedImage[] = []
  for (const folder of folders) {
    if (!folder.isDirectory()) continue
    const dir = join(archive, folder.name)
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !/\.(png|webp|jpe?g)$/i.test(entry.name)) continue
      const path = join(dir, entry.name),
        info = await stat(path)
      if (info.size > 0 && info.size <= 32 * 1024 * 1024)
        list.push({ path, mtime: info.mtimeMs })
    }
  }
  return list
}

async function dimensions(path: string) {
  const file = await open(path, 'r')
  try {
    const bytes = Buffer.alloc(65536)
    const { bytesRead } = await file.read(bytes, 0, bytes.length, 0)
    return imageDimensions(bytes.subarray(0, bytesRead))
  } finally {
    await file.close()
  }
}

function pixels(ffmpeg: string, path: string, filters: string[]) {
  const demuxer = (
    {
      '.png': 'png_pipe',
      '.webp': 'webp_pipe',
      '.jpg': 'jpeg_pipe',
      '.jpeg': 'jpeg_pipe',
    } as Record<string, string>
  )[extname(path).toLowerCase()]
  return runMedia(
    ffmpeg,
    [
      '-nostdin',
      '-v',
      'error',
      '-protocol_whitelist',
      'file,pipe',
      '-noautorotate',
      '-f',
      demuxer!,
      '-i',
      path,
      '-frames:v',
      '1',
      '-vf',
      filters.join(','),
      '-pix_fmt',
      'rgba',
      '-c:v',
      'rawvideo',
      '-f',
      'hash',
      '-hash',
      'sha256',
      '-',
    ],
    { timeoutMs: 30000 },
  ).then((result) => result.toString().trim())
}

/** Older Codex image receipts point to a normalized project PNG rather than the provider file.
 * Time and dimensions only shortlist local generator outputs. Reproducing every pixel after
 * the same lossless padding makes the link; ambiguous encodings are left for manual review. */
export class LegacyImageOriginals {
  private cache?: Promise<ArchivedImage[]>
  constructor(private readonly archive: string) {}
  async resolve(root: string, asset: VideoAsset) {
    const g = asset.generation
    const size = g?.originalSize
    if (
      asset.kind !== 'image' ||
      g?.source !== 'codex_cli' ||
      !g.chatCall ||
      !size?.width ||
      !size.height ||
      !asset.width ||
      !asset.height
    )
      throw new Error('缺少可核实的生成图片原件记录。')
    const edited = await realpath(resolve(root, asset.path))
    if (!isPathWithin(edited, root) || extname(edited).toLowerCase() !== '.png')
      throw new Error('无法核实工程图片。')
    const fit = g.cover
      ? { width: size.width, height: size.height, filters: ['format=rgba'] }
      : fitGeneratedCanvas(
          { width: size.width, height: size.height },
          g.aspectRatio,
          g.transparentBackground,
        )
    if (
      fit.width !== asset.width ||
      fit.height !== asset.height ||
      fit.width < size.width ||
      fit.height < size.height
    )
      throw new Error('工程图片经过有损尺寸变换，无法还原原件身份。')
    const at = Date.parse(g.createdAt)
    const candidates = (
      await (this.cache ??= listArchivedImages(this.archive))
    ).filter((i) => Math.abs(i.mtime - at) <= 30 * 60 * 1000)
    const ffmpeg = findExecutable('ffmpeg')
    if (!ffmpeg) throw new Error('需要 FFmpeg 对照旧生成图片与原始像素。')
    const target = await pixels(ffmpeg, edited, ['format=rgba'])
    let match: { path: string; hash: string } | undefined
    for (const c of candidates) {
      let s
      try {
        s = await dimensions(c.path)
      } catch {
        continue
      }
      if (s?.width !== size.width || s.height !== size.height) continue
      const canonical = await realpath(c.path)
      if (!isPathWithin(canonical, await realpath(this.archive))) continue
      const digest = await portableDigest(canonical)
      if (!digest) continue
      let rendered
      try {
        rendered = await pixels(ffmpeg, canonical, fit.filters)
      } catch {
        continue
      }
      if (rendered !== target || (await portableDigest(canonical)) !== digest)
        continue
      if (match && match.hash !== digest)
        throw new Error('多个不同原文件具有相同画面，无法唯一认定。')
      match = { path: canonical, hash: digest }
    }
    if (!match) throw new Error('生成档案中没有找到可逐像素核实的 AI 原图。')
    return match
  }
}
