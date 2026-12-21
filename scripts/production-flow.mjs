// Local operator utility. It never imports, installs or runs the reviewed code.
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import {
  lstat,
  readFile,
  mkdir,
  open,
  rename,
  unlink,
  realpath,
} from 'node:fs/promises'
import { basename, join, dirname, resolve, isAbsolute } from 'node:path'
import { homedir } from 'node:os'
import { parseArgs } from 'node:util'

const {
  positionals: [action, file],
  values: { digest, help },
} = parseArgs({
  allowPositionals: true,
  options: {
    digest: { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
})
const usage = [
  'node scripts/production-flow.mjs inspect <entry.cutroom-flow.json>',
  'node scripts/production-flow.mjs allow <entry.cutroom-flow.json> --digest <sha256>',
  'node scripts/production-flow.mjs revoke --digest <sha256>',
  'Inspect verifies the file hashes without running any step. Read the code and commands before allowing local execution.',
  'Set CUTROOM_TRUSTED_FLOWS to an absolute JSON registry path for an isolated installation.',
].join('\n')
if (help) {
  console.log(usage)
  process.exit(0)
}
const sha = /^[a-f0-9]{64}$/
const registry =
  process.env.CUTROOM_TRUSTED_FLOWS ||
  join(homedir(), '.cutroom', 'trusted-flows.json')
async function readRegistry() {
  if (!isAbsolute(registry) || !registry.endsWith('.json'))
    throw Error('Use an absolute registry JSON path.')
  let raw
  try {
    raw = await readFile(registry, 'utf8')
  } catch (e) {
    if (e.code === 'ENOENT') return new Set()
    throw e
  }
  const state = JSON.parse(raw)
  if (
    state.version !== 1 ||
    !Array.isArray(state.digests) ||
    !state.digests.every((s) => typeof s === 'string' && sha.test(s))
  )
    throw Error('Invalid registry.')
  return new Set(state.digests)
}
async function review(input) {
  const full = await realpath(input),
    root = dirname(full)
  if (
    !full.endsWith('.cutroom-flow.json') ||
    (await lstat(full)).size > 4194304
  )
    throw Error('Expected a .cutroom-flow.json descriptor.')
  const bytes = await readFile(full)
  const data = JSON.parse(bytes)
  if (
    data.format !== 'cutroom.flow/v1' ||
    !data.files?.length ||
    !data.outputs?.length
  )
    throw Error('Unsupported flow.')
  for (const entry of data.files) {
    if (
      entry.path.split('/').some((part) => !part || part.startsWith('.')) ||
      /[\\:\p{Cc}]/u.test(entry.path)
    )
      throw Error('Invalid path in descriptor')
    const f = resolve(root, entry.path)
    if ((await realpath(f)) !== f || !(await lstat(f)).isFile())
      throw Error('Expected a regular file in this source directory.')
    const h = createHash('sha256')
    for await (const chunk of createReadStream(f)) h.update(chunk)
    if (h.digest('hex') !== entry.sha256)
      throw Error('Content changed: ' + entry.path)
  }
  const hash = createHash('sha256').update(bytes).digest('hex')
  return {
    name: data.name,
    file: basename(full),
    digest: hash,
    files: data.files.length,
    parameters: data.parameters,
    outputs: data.outputs,
  }
}
async function update(hash, add) {
  if (!sha.test(hash) || !isAbsolute(registry))
    throw Error('Expected an exact SHA-256 and an absolute registry path.')
  await mkdir(dirname(registry), { recursive: true, mode: 0o700 })
  const lock = registry + '.lock',
    temp = registry + '.' + randomUUID()
  const fd = await open(lock, 'wx', 0o600)
  try {
    const digests = await readRegistry()
    if (add) digests.add(hash)
    else digests.delete(hash)
    if (digests.size > 4096) throw Error('Too many entries.')
    const out = await open(temp, 'wx', 0o600)
    try {
      await out.writeFile(
        JSON.stringify({ version: 1, digests: [...digests].sort() }, null, 2) +
          '\n',
      )
      await out.sync()
    } finally {
      await out.close()
    }
    await rename(temp, registry)
  } finally {
    await fd.close()
    await unlink(lock)
    await unlink(temp).catch(() => {})
  }
  console.log(JSON.stringify({ digest: hash, approved: add, registry }))
}
if (action === 'revoke' && digest) await update(digest, false)
else if (file && (action === 'inspect' || action === 'allow')) {
  const details = await review(file)
  if (action === 'inspect')
    console.log(
      JSON.stringify(
        { ...details, approved: (await readRegistry()).has(details.digest) },
        null,
        2,
      ),
    )
  else if (digest === details.digest) await update(digest, true)
  else
    throw Error(
      'Review all commands and files, then pass the exact digest from inspect. Local steps can execute code.',
    )
} else throw Error(usage)
