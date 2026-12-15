import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  cliSearchPath,
  resolveCliExecutable,
} from '../../bridge/cli-executable'
import type { ReviewWindow } from './review-acp'

// Codex CLI accepts still images. Pass the entire ordered sequence, never
// represent a PCM sidecar or a level meter as listening.
export async function reviewCodex(input: ReviewWindow) {
  const executable = resolveCliExecutable('codex')
  if (!executable || input.sound) throw Error('Unavailable Codex review input')
  input.signal.throwIfAborted()
  const cwd = await mkdtemp(join(tmpdir(), 'cutroom-codex-'))
  try {
    const output = join(cwd, 'response.txt')
    const args = [
      'exec',
      '--ephemeral',
      '--ignore-user-config',
      '--skip-git-repo-check',
      '-s',
      'read-only',
      '-m',
      input.model,
      '-c',
      'features.memories=false',
      '--json',
      '-o',
      output,
    ]
    for (const [i, frame] of input.frames.entries()) {
      const path = join(cwd, i + '.jpg')
      await writeFile(path, frame, { signal: input.signal, mode: 0o600 })
      args.push('-i', path)
    }
    const stdout = await new Promise<string>((resolve, reject) => {
      const child = execFile(
        executable,
        [...args, '-'],
        {
          cwd,
          env: { ...process.env, PATH: cliSearchPath() },
          signal: input.signal,
          timeout: 270000,
          killSignal: 'SIGKILL',
          maxBuffer: 2000000,
          encoding: 'utf8',
        },
        (err, out) =>
          err ? reject(Error('Codex review failed')) : resolve(out),
      )
      child.stdin?.on('error', () => child.kill('SIGKILL'))
      child.stdin?.end(input.text)
    })
    const events = stdout
      .trim()
      .split('\n')
      .map((s) => JSON.parse(s))
    if (
      !events.some((e) => e.type === 'turn.completed') ||
      events.some(
        (e) =>
          e.type === 'error' ||
          (e.item && !['agent_message', 'reasoning'].includes(e.item.type)),
      )
    )
      throw Error('Unexpected Codex review activity')
    return (await readFile(output, 'utf8')).trim()
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}
