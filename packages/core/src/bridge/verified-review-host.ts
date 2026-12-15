import { AsyncLocalStorage } from 'node:async_hooks'
import { execFile } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { readFile, realpath } from 'node:fs/promises'
import type { Socket } from 'node:net'
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { promisify } from 'node:util'
import { resolveCliExecutable, resolveCodexExecutable } from './cli-executable'
import { ProjectMediaGrants } from '../harness/approval/project-media'
import type { ProjectBinding } from './cutroom-mcp-contract'
const run = promisify(execFile)
export const verifiedReviewHost = new AsyncLocalStorage<{
  codex?: boolean
  model: string
  authorize?: (
    project: Pick<ProjectBinding, 'path' | 'projectId' | 'name'>,
  ) => Promise<boolean>
  allowed: (project: ProjectBinding) => Promise<boolean>
}>()

// Resolve the TCP peer from the kernel. An MCP clientInfo name, PID header
// or conversation token alone is not evidence of the calling application.
export async function verifyReviewHost(
  socket: Socket | null | undefined,
  runtimeDir: string | undefined,
  token: unknown,
  signal: AbortSignal,
) {
  if (
    process.platform !== 'darwin' ||
    !socket ||
    !runtimeDir ||
    typeof token !== 'string' ||
    !socket.remotePort ||
    socket.remoteAddress !== '127.0.0.1'
  )
    return
  try {
    const read = async (bin: string, args: string[]) =>
      (
        await run(bin, args, { encoding: 'utf8', signal, timeout: 3000 })
      ).stdout.trim()
    const sockets = await read('/usr/sbin/lsof', [
      '-nP',
      '-a',
      '-iTCP:' + socket.remotePort,
      '-sTCP:ESTABLISHED',
      '-Fpn',
    ])
    let pid: string | undefined, peer: string | undefined
    for (const line of sockets.split('\n')) {
      if (/^p\d+$/.test(line)) pid = line.slice(1)
      if (
        line ===
        'n127.0.0.1:' + socket.remotePort + '->127.0.0.1:' + socket.localPort
      )
        peer = pid
    }
    if (!peer) return
    const parent = await read('/bin/ps', ['-p', peer, '-o', 'ppid='])
    if (!/^\d+$/.test(parent)) return
    const configured = process.env.CUTROOM_HOST_CODEX_MODEL?.trim()
    // On macOS a PATH-launched ACP may report only "agy" in ps. Resolve
    // the first executable text mapping, never an arbitrary loaded file.
    const command = await read('/bin/ps', ['-p', parent, '-o', 'comm='])
    const image =
      command === 'agy' || command === 'codex'
        ? (
            await read('/usr/sbin/lsof', [
              '-nP',
              '-a',
              '-p',
              parent,
              '-d',
              'txt',
              '-Fn',
            ])
          ).match(/^ftxt\nn(\/[^\n]+)$/m)?.[1]
        : command
    const codexExe = configured ? await resolveCodexExecutable() : null
    const codex = !!(
      configured &&
      codexExe &&
      image?.startsWith('/') &&
      (await realpath(image)) === (await realpath(codexExe))
    )
    if (codex) {
      if (
        !/^[a-f0-9]{64}$/.test(token) ||
        !/^[-a-zA-Z0-9._]{1,128}$/.test(configured!)
      )
        return
      // Only a dedicated single-turn Codex exec process can own this connection.
      const args = await read('/bin/ps', ['-p', parent, '-o', 'command='])
      if (!args.startsWith(image + ' exec ') && !args.startsWith('codex exec '))
        return
    } else {
      const executable = resolveCliExecutable('agy')
      if (!executable) return
      if (
        !image?.startsWith('/') ||
        (await realpath(image)) !== (await realpath(executable))
      )
        return
      const files = await read('/usr/sbin/lsof', [
        '-nP',
        '-a',
        '-p',
        parent,
        '-Fn',
      ])
      const prefix =
        'n' +
        join(homedir(), '.gemini', 'antigravity-cli', 'conversations') +
        '/'
      const ids = new Set(
        files
          .split('\n')
          .filter((s) => s.startsWith(prefix))
          .map((s) => s.slice(prefix.length))
          .filter((s) =>
            /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.db$/.test(s),
          ),
      )
      if (ids.size !== 1) return
      const key = await readFile(join(runtimeDir, 'mcp-bridge.json.agy-key'))
      if (
        key.length !== 32 ||
        createHmac('sha256', key)
          .update('agy-cli/' + [...ids][0])
          .digest('hex') !== token
      )
        return
    }
    const model = codex
      ? configured!
      : process.env.CUTROOM_HOST_ACP_MODEL ||
        (await (
          await import('../editing/production/review-acp')
        ).currentAcpModel(signal))
    const recipient = (codex ? 'codex-cli:' : 'antigravity-acp:') + model
    const grants = new ProjectMediaGrants(dirname(runtimeDir))
    const allowed = async (p: Pick<ProjectBinding, 'path' | 'projectId'>) => {
      const scope = {
        projectPath: p.path,
        projectId: p.projectId,
        recipient,
      }
      return (
        (await grants.has(scope, 'video_handoff_note:review-video')) &&
        (await grants.has(scope, 'video_handoff_note:review-audio'))
      )
    }
    return {
      model,
      codex,
      allowed,
      async authorize(p: Pick<ProjectBinding, 'path' | 'projectId' | 'name'>) {
        if (await allowed(p)) return true
        const ask = (
          await import('../editing/review/scene-consent')
        ).sceneConsent.getStore()
        if (
          !ask ||
          !(await ask(
            '是否授权工程「' +
              p.name +
              '」今后向本机 ' +
              (codex ? 'Codex' : 'Antigravity') +
              ' 独立子会话（' +
              model +
              '）发送本工程审片所需的画面与声音？',
          ))
        )
          return false
        const scope = {
          projectPath: p.path,
          projectId: p.projectId,
          recipient,
        }
        for (const kind of ['video', 'audio'])
          await grants.remember(
            scope,
            'video_handoff_note:review-' + kind,
            signal,
          )
        return allowed(p)
      },
    }
  } catch {
    return
  }
}
