import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
test('only a named local digest can be approved or revoked, and inspect never executes it', async () => {
  const root = await mkdtemp(join(tmpdir(), 'flow-registry-'))
  try {
    const entry = join(root, 'a.cutroom-flow.json')
    const call = (...args) =>
      JSON.parse(
        execFileSync(
          process.execPath,
          [
            fileURLToPath(new URL('./production-flow.mjs', import.meta.url)),
            ...args,
          ],
          {
            encoding: 'utf8',
            stdio: 'pipe',
            env: {
              ...process.env,
              CUTROOM_TRUSTED_FLOWS: join(root, 'local.json'),
            },
          },
        ),
      )
    const file = join(root, 'script.cjs'),
      body = 'throw Error("never")'
    await writeFile(file, body)
    await writeFile(
      entry,
      JSON.stringify({
        name: 'review',
        format: 'cutroom.flow/v1',
        files: [
          {
            path: 'script.cjs',
            sha256: createHash('sha256').update(body).digest('hex'),
          },
        ],
        outputs: [
          {
            width: 100,
            height: 100,
            fps: 24,
            steps: [{ label: 'script', tool: 'node', args: ['script.cjs'] }],
          },
        ],
      }),
    )
    const { digest, approved } = call('inspect', entry)
    assert.equal(approved, false)
    assert.throws(() => call('allow', entry, '--digest', 'f'.repeat(64)))
    call('allow', entry, '--digest', digest)
    assert.equal(call('inspect', entry).approved, true)
    await writeFile(file, 'changed')
    assert.throws(() => call('inspect', entry))
    assert.equal(call('revoke', '--digest', digest).approved, false)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('prints usage without requiring a project or registry', () => {
  const path = fileURLToPath(new URL('./production-flow.mjs', import.meta.url))
  const output = execFileSync(process.execPath, [path, '--help'], {
    encoding: 'utf8',
    env: { CUTROOM_TRUSTED_FLOWS: 'not-a-registry' },
  })
  for (const term of [
    'inspect',
    'allow',
    'revoke',
    '--digest',
    'CUTROOM_TRUSTED_FLOWS',
  ])
    assert.ok(output.includes(term))
})
