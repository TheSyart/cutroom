#!/usr/bin/env node
const { spawnSync } = require('node:child_process')
const {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  renameSync,
  rmSync,
} = require('node:fs')
const { createHash } = require('node:crypto')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { verifyMacHardening } = require('./harden-package.cjs')

async function main() {
  const index = process.argv.indexOf('--app')
  const target = index > 0 ? process.argv[index + 1] : undefined
  const architecture = process.arch === 'arm64' ? 'mac-arm64' : 'mac'
  const bundle = resolve(
    target ?? join(__dirname, '..', 'dist', architecture, 'Cutroom.app'),
  )
  const executable = bundle.endsWith('.app')
    ? join(bundle, 'Contents/MacOS/Cutroom')
    : bundle
  const artifact = require('./verify-motion-package.cjs').verifyMotionPackage(
    resolve(executable, '../../Resources/app.asar'),
  )
  const seal = await verifyMacHardening(resolve(executable, '../../..'))
  const state = mkdtempSync(join(tmpdir(), 'cutroom-package-'))
  const receipt = join(state, 'receipt.json')
  const env = { ...process.env, CUTROOM_DATA_DIR: state }
  const full = env.CUTROOM_VERIFY_MOTION_PORTS === '1'
  const hasPorts = require('node:fs').existsSync(
    join(require('node:os').homedir(), '.cutroom', 'motion-ports'),
  )
  if (full || (hasPorts && env.CUTROOM_VERIFY_PORTRAIT !== '1'))
    env.CUTROOM_VERIFY_MOTION_LIBRARY = '1'
  delete env.ELECTRON_RUN_AS_NODE
  const result = spawnSync(
    executable,
    [
      '--force-color-profile=srgb',
      '--emperor-packaged-smoke',
      '--emperor-smoke-receipt',
      receipt,
    ],
    {
      env,
      timeout: full ? 900000 : 120000,
      encoding: 'utf8',
      maxBuffer: 1024 * 1024,
    },
  )
  if (result.error || result.status !== 0)
    throw new Error(
      'Cutroom smoke failed; logs: ' +
        state +
        '\n' +
        (result.error || result.stderr).toString().slice(-1500),
    )
  const record = JSON.parse(readFileSync(receipt, 'utf8'))
  if (
    !record.home ||
    !record.version ||
    !record.projectId ||
    !(record.operations > 0)
  )
    throw new Error('Incomplete Cutroom smoke receipt in ' + state)
  const bytes = readFileSync(
    resolve(
      executable,
      '../../Resources/runtime-defaults/runtime-manifest.json',
    ),
  )
  const manifest = JSON.parse(bytes)
  const {
    checkSkillInventory,
    validateRuntimeManifest,
  } = require('./before-pack.cjs')
  const runtimeRoot = resolve(executable, '../../Resources/runtime-defaults')
  validateRuntimeManifest(runtimeRoot, record.version)
  const repoRoot = resolve(__dirname, '../..')
  checkSkillInventory(manifest, repoRoot)
  for (const file of manifest.files.filter((f) =>
    f.path.startsWith('skills/'),
  )) {
    if (
      !readFileSync(join(repoRoot, file.path)).equals(
        readFileSync(join(runtimeRoot, file.path)),
      )
    )
      throw new Error('Stale packaged skill: ' + file.path)
  }
  const report = {
    schemaVersion: 3,
    appVersion: record.version,
    platform: process.platform,
    arch: process.arch,
    commit: manifest.buildCommit,
    exitCode: 0,
    runtimeRevision: manifest.runtimeRevision,
    runtimeManifestHash: createHash('sha256').update(bytes).digest('hex'),
    operations: {
      renderer: {
        appVersion: record.version,
        home: record.home,
        coreBridge: record.coreBridge,
        nodeGlobalsAbsent: record.nodeGlobalsAbsent,
      },
      editing: { projectId: record.projectId, registered: record.operations },
    },
    package: seal,
  }
  const { assertPackagedSmokeReceipt } =
    await import('../../scripts/packaged-smoke-contract.mjs')
  assertPackagedSmokeReceipt(report, {
    appVersion: manifest.appVersion,
    platform: process.platform,
    arch: process.arch,
    commit: manifest.buildCommit,
  })
  const output = resolve(__dirname, '..', 'dist', 'packaged-smoke')
  mkdirSync(output, { recursive: true })
  if (env.CUTROOM_VERIFY_MOTION_LIBRARY === '1') {
    const { sheet, checks, installed, galleryCaptures, shots } = record.motion
    if (new Set(shots.map((shot) => shot.id)).size !== artifact.shots)
      throw Error('Incomplete shot playback checks')
    const ids = Object.keys(
      require('../../packages/core/src/editing/reuse/port-lock.json'),
    )
    if ((full || hasPorts) && ids.some((id) => !installed.includes(id)))
      throw Error(
        'Local motion pack missing from runtime ' +
          installed.length +
          '/' +
          ids.length,
      )
    if (
      full &&
      (new Set(checks.map((row) => row.id)).size !== artifact.recipes ||
        checks.some((row) => row.views?.length !== 3 || row.unique < 2) ||
        ids.some(
          (id) => !checks.some((row) => row.id === id && row.mode === 'port'),
        ))
    )
      throw Error('Incomplete motion playback checks')
    const name = full ? 'motion-all' : 'motion-sample'
    writeFileSync(
      join(output, name + '.jpg'),
      Buffer.from(sheet.split(',')[1], 'base64'),
    )
    writeFileSync(
      join(output, name + '.json'),
      JSON.stringify(
        { artifact, installed, checks, shots, galleryCaptures },
        null,
        2,
      ),
    )
    console.log(
      'Motion gallery checks',
      checks.length,
      'camera shots',
      shots.length,
      'local ports',
      installed.length,
    )
  }
  const file = join(output, process.platform + '-' + process.arch + '.json')
  const temporary = file + '.' + process.pid + '.tmp'
  writeFileSync(temporary, JSON.stringify(report, null, 2) + '\n', {
    flag: 'wx',
  })
  renameSync(temporary, file)
  console.log(JSON.stringify({ receipt: file, ...report }, null, 2))
  rmSync(state, { recursive: true, force: true })
}
main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
