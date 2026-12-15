import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { ToolError } from '../../harness/tools/definition'
import { resolveAccess } from './access'
import { findExecutable } from '../analysis/paths'
import { portableDigest } from '../project-layout'
import { onlineMedia } from './freesound'
import type { Ref } from './contracts'
import type { Scope } from './discover'
const run = promisify(execFile)
// Mix against the compositor's bounded baseline, never attach an external path
// to the user's project or relax the project media resolver.
export async function trialMix(
  ctx: Scope,
  ref: Ref,
  dir: string,
  baseline: string,
) {
  const ffmpeg = findExecutable('ffmpeg'),
    probe = findExecutable('ffprobe')
  if (!ffmpeg || !probe)
    throw new ToolError('缺少音频工具。', 'preview_unavailable')
  const online = ref.scope === 'online'
  let file: string
  if (online) {
    const media = await onlineMedia(ref, ctx.signal)
    file = join(dir, 'preview.mp3')
    await writeFile(file, media.bytes)
  } else {
    const item = ctx.library.get(ref.id)
    if (
      item.kind !== 'audio' ||
      !['ready', 'project_only'].includes(
        await resolveAccess(ctx.library, ctx.snap.project.projectId, item),
      )
    )
      throw new ToolError('该原件不可用。', 'rights_blocked')
    file = await ctx.library.originalPath(item.id)
    if ((await portableDigest(file)) !== item.id)
      throw new ToolError('原件已变化。', 'missing_dependency')
  }
  const path = join(dir, 'mix.mp4')
  try {
    const opts = { signal: ctx.signal, timeout: 30000 }
    const { stdout } = await run(
      probe,
      [
        '-v',
        'error',
        '-select_streams',
        'a:0',
        '-show_entries',
        'stream=index',
        '-of',
        'csv=p=0',
        baseline,
      ],
      opts,
    )
    const mix = stdout.trim()
      ? '[1:a]volume=0.25[fx];[0:a][fx]amix=inputs=2:duration=first:normalize=0,alimiter=level=false[out]'
      : '[1:a]volume=0.25,apad[out]'
    await run(
      ffmpeg,
      [
        '-v',
        'error',
        '-nostdin',
        '-xerror',
        '-i',
        baseline,
        '-protocol_whitelist',
        'file',
        ...(online ? ['-f', 'mp3'] : []),
        '-i',
        file,
        '-filter_complex',
        mix,
        '-map',
        '0:v',
        '-map',
        '[out]',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-shortest',
        path,
      ],
      opts,
    )
    const sha256 = await portableDigest(path)
    if (!sha256) throw new ToolError('无法校验混音。', 'preview_unavailable')
    return { path, sha256 }
  } finally {
    if (online) await rm(file, { force: true })
  }
}
